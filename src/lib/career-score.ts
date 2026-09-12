import { connectToDatabase } from "@/lib/db";
import ResumeAnalysis from "@/models/ResumeAnalysis";
import Skill from "@/models/Skill";
import Roadmap from "@/models/Roadmap";
import GitHubAnalysis from "@/models/GitHubAnalysis";
import Interview from "@/models/Interview";
import JobMatch from "@/models/JobMatch";
import CareerScore, { ICareerScore } from "@/models/CareerScore";
import { Types } from "mongoose";

const WEIGHTS = {
  skills: 0.25,
  projects: 0.2,
  resume: 0.2,
  github: 0.15,
  interview: 0.1,
  jobMatch: 0.1,
};

/**
 * Recomputes the user's Career Readiness Score from whatever data currently
 * exists (resume analysis, skill gap report, roadmap progress, GitHub
 * analysis, interview history, job match) and stores a new CareerScore
 * document so the dashboard can chart progress over time.
 *
 * Missing inputs contribute 0 to their component rather than being skipped,
 * since "haven't done this yet" is itself informative — completing more
 * features raises the score.
 */
export async function recomputeCareerScore(userId: string): Promise<ICareerScore> {
  await connectToDatabase();
  const uid = new Types.ObjectId(userId);

  const [latestResume, latestSkillGap, latestRoadmap, latestGithub, interviews, latestJobMatch] =
    await Promise.all([
      ResumeAnalysis.findOne({ user: uid }).sort({ createdAt: -1 }).lean(),
      Skill.findOne({ user: uid }).sort({ createdAt: -1 }).lean(),
      Roadmap.findOne({ user: uid }).sort({ createdAt: -1 }).lean(),
      GitHubAnalysis.findOne({ user: uid }).sort({ createdAt: -1 }).lean(),
      Interview.find({ user: uid, status: "completed" }).sort({ completedAt: -1 }).limit(10).lean(),
      JobMatch.findOne({ user: uid }).sort({ createdAt: -1 }).lean(),
    ]);

  // Skills: % of skill-gap items that are "strong", falling back to resume's technical skills score.
  let skillsScore = 0;
  if (latestSkillGap && latestSkillGap.items.length > 0) {
    const strong = latestSkillGap.items.filter((i) => i.status === "strong").length;
    skillsScore = Math.round((strong / latestSkillGap.items.length) * 100);
  } else if (latestResume) {
    skillsScore = latestResume.technicalSkillsScore;
  }

  // Projects: % of roadmap phases completed (roadmap is the closest proxy we store for project progress).
  let projectsScore = 0;
  if (latestRoadmap && latestRoadmap.phases.length > 0) {
    const completed = latestRoadmap.phases.filter((p) => p.status === "completed").length;
    projectsScore = Math.round((completed / latestRoadmap.phases.length) * 100);
  } else if (latestResume) {
    projectsScore = latestResume.projectScore;
  }

  const resumeScore = latestResume?.overallScore ?? 0;
  const githubScore = latestGithub?.strengthScore ?? 0;

  // Interview: average of the last up-to-10 completed interviews' overallScore (0-10 -> 0-100).
  const interviewScore =
    interviews.length > 0
      ? Math.round(
          (interviews.reduce((sum, i) => sum + (i.overallScore ?? 0), 0) / interviews.length) * 10
        )
      : 0;

  const jobMatchScore = latestJobMatch?.matchScore ?? 0;

  const breakdown = {
    skills: skillsScore,
    projects: projectsScore,
    resume: resumeScore,
    github: githubScore,
    interview: interviewScore,
    jobMatch: jobMatchScore,
  };

  const overallScore = Math.round(
    breakdown.skills * WEIGHTS.skills +
      breakdown.projects * WEIGHTS.projects +
      breakdown.resume * WEIGHTS.resume +
      breakdown.github * WEIGHTS.github +
      breakdown.interview * WEIGHTS.interview +
      breakdown.jobMatch * WEIGHTS.jobMatch
  );

  const entries = Object.entries(breakdown) as [keyof typeof breakdown, number][];
  const strongest = entries.reduce((a, b) => (b[1] > a[1] ? b : a));
  const weakest = entries.reduce((a, b) => (b[1] < a[1] ? b : a));

  const LABELS: Record<keyof typeof breakdown, string> = {
    skills: "Skills",
    projects: "Projects",
    resume: "Resume",
    github: "GitHub",
    interview: "Interview",
    jobMatch: "Job Match",
  };

  const NEXT_ACTION: Record<keyof typeof breakdown, string> = {
    skills: "Run the Skill Gap Analysis and start closing your top missing skill.",
    projects: "Build the top-recommended project from Project Lab and add it to your roadmap.",
    resume: "Run the Resume Analyzer and apply the suggested improvements.",
    github: "Connect your GitHub and address the top recommended improvement.",
    interview: "Complete a Mock Interview session to establish a baseline score.",
    jobMatch: "Paste a target job description into Job Match to see where you stand.",
  };

  const careerScore = await CareerScore.create({
    user: uid,
    overallScore,
    breakdown,
    strongestArea: LABELS[strongest[0]],
    weakestArea: LABELS[weakest[0]],
    biggestOpportunity: LABELS[weakest[0]],
    recommendedNextAction: NEXT_ACTION[weakest[0]],
  });

  return careerScore;
}
