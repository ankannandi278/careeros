import { connectToDatabase } from "@/lib/db";
import Profile from "@/models/Profile";
import ResumeAnalysis from "@/models/ResumeAnalysis";
import GitHubAnalysis from "@/models/GitHubAnalysis";
import JobMatch from "@/models/JobMatch";
import Interview from "@/models/Interview";
import Skill from "@/models/Skill";
import { requireSession, jsonOk } from "@/lib/api-utils";

export async function GET() {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  await connectToDatabase();
  const userId = auth.session.userId;

  const [profile, latestResume, latestGithub, latestJobMatch, recentInterviews, latestSkillGap] =
    await Promise.all([
      Profile.findOne({ user: userId }).lean(),
      ResumeAnalysis.findOne({ user: userId }).sort({ createdAt: -1 }).lean(),
      GitHubAnalysis.findOne({ user: userId }).sort({ createdAt: -1 }).lean(),
      JobMatch.findOne({ user: userId }).sort({ createdAt: -1 }).lean(),
      Interview.find({ user: userId, status: "completed" }).sort({ completedAt: -1 }).limit(5).lean(),
      Skill.findOne({ user: userId }).sort({ createdAt: -1 }).lean(),
    ]);

  // "Top Priorities" — surface the highest-importance missing skills plus any
  // resume weaknesses flagged "critical"-adjacent, capped at 4 concrete items.
  const priorities: string[] = [];
  if (latestSkillGap) {
    const missingCritical = latestSkillGap.items
      .filter((i) => i.status === "missing" && (i.importance === "critical" || i.importance === "high"))
      .sort((a, b) => a.recommendedLearningOrder - b.recommendedLearningOrder)
      .slice(0, 2);
    for (const item of missingCritical) priorities.push(`Improve ${item.skill}`);
  }
  if (latestResume) {
    const topWeakness = latestResume.weaknesses[0];
    if (topWeakness) priorities.push(topWeakness.suggestedImprovement);
  }
  if (recentInterviews.length === 0) {
    priorities.push("Complete your first Mock Interview to establish a baseline");
  }
  if (priorities.length === 0) {
    priorities.push("Upload your resume to get personalized priorities");
  }

  return jsonOk({
    profile,
    resumeScore: latestResume?.overallScore ?? null,
    atsScore: latestResume?.atsScore ?? null,
    githubStrength: latestGithub?.strengthScore ?? null,
    jobMatchScore: latestJobMatch?.matchScore ?? null,
    lastInterviewScore: recentInterviews[0]?.overallScore ?? null,
    interviewHistory: recentInterviews.map((i) => ({
      date: i.completedAt,
      score: i.overallScore,
      role: i.role,
    })),
    targetRole: profile?.targetJobRole || "Not set",
    priorities: priorities.slice(0, 4),
  });
}
