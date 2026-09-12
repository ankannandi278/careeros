/**
 * Seeds a demo account (demo@careeros.app / demo1234) with realistic sample
 * data across every CareerOS feature, so recruiters/reviewers can explore
 * the full product without uploading real personal data.
 *
 * Run with: npm run seed:demo
 * Requires MONGODB_URI to be set (see .env.example).
 */
import "dotenv/config";
import mongoose from "mongoose";
import User from "../src/models/User";
import Profile from "../src/models/Profile";
import Resume from "../src/models/Resume";
import ResumeAnalysis from "../src/models/ResumeAnalysis";
import JobDescription from "../src/models/JobDescription";
import JobMatch from "../src/models/JobMatch";
import Skill from "../src/models/Skill";
import Roadmap from "../src/models/Roadmap";
import ProjectRecommendation from "../src/models/ProjectRecommendation";
import GitHubAnalysis from "../src/models/GitHubAnalysis";
import Interview from "../src/models/Interview";
import InterviewQuestion from "../src/models/InterviewQuestion";
import CareerScore from "../src/models/CareerScore";
import { hashPassword } from "../src/lib/auth";

const DEMO_EMAIL = "demo@careeros.app";
const DEMO_PASSWORD = "demo1234";

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set. Add it to .env.local first.");

  await mongoose.connect(uri);
  console.log("Connected to MongoDB.");

  // Wipe any previous demo account so this script is safely re-runnable.
  const existing = await User.findOne({ email: DEMO_EMAIL });
  if (existing) {
    const uid = existing._id;
    await Promise.all([
      Profile.deleteMany({ user: uid }),
      Resume.deleteMany({ user: uid }),
      ResumeAnalysis.deleteMany({ user: uid }),
      JobDescription.deleteMany({ user: uid }),
      JobMatch.deleteMany({ user: uid }),
      Skill.deleteMany({ user: uid }),
      Roadmap.deleteMany({ user: uid }),
      ProjectRecommendation.deleteMany({ user: uid }),
      GitHubAnalysis.deleteMany({ user: uid }),
      Interview.deleteMany({ user: uid }),
      InterviewQuestion.deleteMany({ user: uid }),
      CareerScore.deleteMany({ user: uid }),
    ]);
    await User.findByIdAndDelete(uid);
    console.log("Cleared previous demo account.");
  }

  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const user = await User.create({
    name: "Demo Candidate",
    email: DEMO_EMAIL,
    passwordHash,
    isDemo: true,
  });

  await Profile.create({
    user: user._id,
    education: "B.S. Computer Science, State University (2025)",
    targetJobRole: "Data Scientist",
    experienceLevel: "entry",
    skills: ["Python", "JavaScript", "SQL", "Git", "Pandas", "React", "MongoDB"],
    preferredIndustry: "Technology",
    preferredLocation: "Remote",
    githubUsername: "octocat",
    linkedinUrl: "https://linkedin.com/in/demo-candidate",
    portfolioUrl: "https://demo-candidate.dev",
  });

  const resume = await Resume.create({
    user: user._id,
    fileName: "demo_resume.pdf",
    fileType: "pdf",
    extractedText:
      "Demo Candidate — B.S. Computer Science. Built a task-tracking web app using React and MongoDB. " +
      "Worked on a Python data-cleaning script for a class project. Familiar with Git and basic SQL queries.",
  });

  await ResumeAnalysis.create({
    user: user._id,
    resume: resume._id,
    overallScore: 68,
    atsScore: 61,
    technicalSkillsScore: 72,
    projectScore: 65,
    experienceScore: 40,
    educationScore: 85,
    keywordScore: 58,
    extractedSkills: ["Python", "React", "MongoDB", "Git", "SQL"],
    weaknesses: [
      {
        category: "Impact Statements",
        problem: "Bullet points describe tasks, not outcomes.",
        whyItMatters: "Recruiters and ATS systems weight quantified impact heavily over task lists.",
        suggestedImprovement: "Rewrite bullets to lead with the result, then the action.",
        exampleImprovement: '"Built a task-tracking app" → "Built a task-tracking app used by 40+ classmates to coordinate group projects, reducing missed deadlines"',
      },
      {
        category: "Missing Metrics",
        problem: "No measurable achievements anywhere on the resume.",
        whyItMatters: "Unquantified claims are the single most common reason resumes get filtered by ATS keyword+impact scoring.",
        suggestedImprovement: "Add at least one number to every bullet — users, % improvement, time saved, dataset size.",
        exampleImprovement: '"Python data-cleaning script" → "Python script that cleaned a 50k-row dataset, reducing manual cleanup time from 3 hours to 15 minutes"',
      },
    ],
    missingKeywords: ["Machine Learning", "Docker", "AWS", "Statistics"],
    formattingIssues: ["Inconsistent bullet punctuation", "No clear section for Projects"],
  });

  const jobDescription = await JobDescription.create({
    user: user._id,
    rawText: "Entry-level Data Scientist role requiring Python, SQL, Pandas, Machine Learning, and AWS experience...",
    jobTitle: "Data Scientist I",
    requiredSkills: ["Python", "SQL", "Machine Learning", "Pandas"],
    preferredSkills: ["AWS", "Docker", "Statistics"],
    experienceRequirements: "0-2 years",
    tools: ["Jupyter", "Git", "AWS"],
    responsibilities: ["Build predictive models", "Clean and analyze large datasets", "Present findings to stakeholders"],
    keywords: ["machine learning", "python", "data analysis", "statistics"],
  });

  await JobMatch.create({
    user: user._id,
    jobDescription: jobDescription._id,
    matchScore: 62,
    matchedSkills: ["Python", "SQL"],
    missingSkills: ["Machine Learning", "AWS", "Statistics"],
    partiallyMatchedSkills: ["Pandas"],
    summary: "Solid foundation in Python and SQL, but the role's core requirement — Machine Learning — is missing from your profile.",
  });

  await Skill.create({
    user: user._id,
    targetRole: "Data Scientist",
    summary: "Strong fundamentals in programming and data handling; the biggest gap is applied Machine Learning and statistical modeling.",
    items: [
      { skill: "Python", status: "strong", importance: "critical", recommendedLearningOrder: 1, estimatedDifficulty: "beginner", recommendedProject: "N/A — already strong", interviewImportance: "critical" },
      { skill: "SQL", status: "intermediate", importance: "critical", recommendedLearningOrder: 2, estimatedDifficulty: "beginner", recommendedProject: "Build a SQL-backed analytics dashboard", interviewImportance: "high" },
      { skill: "Machine Learning", status: "missing", importance: "critical", recommendedLearningOrder: 3, estimatedDifficulty: "intermediate", recommendedProject: "Customer churn prediction model", interviewImportance: "critical" },
      { skill: "Statistics", status: "missing", importance: "high", recommendedLearningOrder: 4, estimatedDifficulty: "intermediate", recommendedProject: "A/B test analysis notebook", interviewImportance: "high" },
      { skill: "AWS", status: "missing", importance: "medium", recommendedLearningOrder: 5, estimatedDifficulty: "intermediate", recommendedProject: "Deploy a model behind a REST API on AWS", interviewImportance: "medium" },
    ],
  });

  await Roadmap.create({
    user: user._id,
    targetRole: "Data Scientist",
    phases: [
      { phaseNumber: 1, title: "Python + NumPy + Pandas", description: "Deepen data manipulation fundamentals.", skills: ["Python", "NumPy", "Pandas"], status: "completed", priority: "high", projectRecommendation: "Data cleaning pipeline for a public dataset", estimatedTime: "2 weeks", progress: 100 },
      { phaseNumber: 2, title: "SQL + Statistics", description: "Build query fluency and statistical intuition.", skills: ["SQL", "Statistics"], status: "in_progress", priority: "high", projectRecommendation: "SQL analytics dashboard", estimatedTime: "3 weeks", progress: 50 },
      { phaseNumber: 3, title: "Machine Learning", description: "Core supervised/unsupervised learning techniques.", skills: ["scikit-learn", "Machine Learning"], status: "not_started", priority: "high", projectRecommendation: "Customer churn prediction model", estimatedTime: "4 weeks", progress: 0 },
      { phaseNumber: 4, title: "Real-world Projects", description: "Build 2-3 portfolio-quality end-to-end projects.", skills: ["Machine Learning", "Data Visualization"], status: "not_started", priority: "medium", projectRecommendation: "End-to-end churn dashboard with deployment", estimatedTime: "4 weeks", progress: 0 },
      { phaseNumber: 5, title: "Resume + GitHub Optimization", description: "Polish presentation of everything built so far.", skills: ["Technical Writing"], status: "not_started", priority: "medium", projectRecommendation: "N/A", estimatedTime: "1 week", progress: 0 },
      { phaseNumber: 6, title: "Interview Preparation", description: "Practice technical and behavioral interviews.", skills: ["Communication", "Problem Solving"], status: "not_started", priority: "low", projectRecommendation: "N/A", estimatedTime: "2 weeks", progress: 0 },
    ],
  });

  await ProjectRecommendation.insertMany([
    {
      user: user._id,
      title: "AI-Powered Customer Churn Prediction Dashboard",
      problemStatement: "Predict which customers are likely to churn using historical usage data, and visualize risk in a dashboard.",
      difficulty: "intermediate",
      requiredTechnologies: ["Python", "Pandas", "scikit-learn", "MongoDB", "Next.js"],
      features: ["Churn risk scoring", "Feature importance chart", "Exportable customer risk report"],
      skillsDemonstrated: ["Machine Learning", "Data Visualization", "Full-stack integration"],
      resumeImpact: "Directly demonstrates the ML skill missing from your job match.",
      suggestedGithubStructure: ["/data", "/notebooks", "/api", "/frontend", "README.md with model metrics"],
      addedToRoadmap: true,
    },
    {
      user: user._id,
      title: "SQL-Backed Sales Analytics Dashboard",
      problemStatement: "Build a dashboard answering common sales questions via SQL queries against a relational dataset.",
      difficulty: "beginner",
      requiredTechnologies: ["SQL", "Python", "React"],
      features: ["Revenue by region chart", "Top products table", "Query builder UI"],
      skillsDemonstrated: ["SQL", "Data Visualization"],
      resumeImpact: "Strengthens the SQL skill flagged as only intermediate.",
      suggestedGithubStructure: ["/sql", "/api", "/frontend", "README.md"],
      addedToRoadmap: false,
    },
  ]);

  await GitHubAnalysis.create({
    user: user._id,
    username: "octocat",
    repoCount: 8,
    languages: { JavaScript: 4, Python: 2, TypeScript: 2 },
    totalStars: 12,
    totalForks: 3,
    reposWithReadme: 5,
    recentActivityCount: 3,
    strengthScore: 58,
    strengths: ["Consistent recent activity", "Good mix of frontend and backend projects"],
    weaknesses: ["No data-focused or ML projects", "Several repos lack a README"],
    recommendedImprovements: ["Add READMEs to all public repos", "Pin your 4-6 best projects"],
    recommendedProjects: ["A data-focused project using Python + Pandas", "An ML project with a clear metrics writeup"],
    summary: "Your portfolio has strong frontend projects but lacks a data-focused project, which matters for a Data Scientist target role.",
  });

  const interview = await Interview.create({
    user: user._id,
    role: "Data Scientist",
    type: "technical",
    difficulty: "medium",
    status: "completed",
    overallScore: 6.4,
    startedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3),
    completedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3 + 1000 * 60 * 20),
  });

  await InterviewQuestion.create({
    interview: interview._id,
    user: user._id,
    order: 1,
    question: "How would you handle missing data in a dataset before training a model?",
    category: "Data Preprocessing",
    answer: "I'd check how much is missing, then either drop rows, fill with mean/median, or use a model-based imputation depending on the situation.",
    evaluation: {
      score: 6,
      technicalCorrectness: 6,
      communication: 7,
      relevance: 8,
      confidence: 6,
      structure: 5,
      whatWasGood: ["Correctly named multiple imputation strategies", "Answer stayed on-topic"],
      whatWasWeak: ["Didn't mention checking whether data is missing at random (MAR/MCAR)", "No mention of domain-specific reasoning for choosing a strategy"],
      betterAnswerStructure: "State the diagnostic step first (how much is missing, is it random), then walk through strategies from simplest to most sophisticated, then note trade-offs.",
      suggestedImprovedAnswer: "First I'd quantify how much data is missing and check if it's missing at random. For small amounts, I'd consider dropping rows; for larger amounts, mean/median imputation for numeric features or a model-based approach like KNN imputation, weighing the trade-off between simplicity and preserving relationships in the data.",
    },
  });

  await CareerScore.create({
    user: user._id,
    overallScore: 61,
    breakdown: { skills: 40, projects: 33, resume: 68, github: 58, interview: 64, jobMatch: 62 },
    strongestArea: "Resume",
    weakestArea: "Skills",
    biggestOpportunity: "Skills",
    recommendedNextAction: "Run the Skill Gap Analysis and start closing your top missing skill.",
  });
  // A second, earlier score so the trend chart has something to show.
  await CareerScore.create({
    user: user._id,
    overallScore: 52,
    breakdown: { skills: 30, projects: 20, resume: 60, github: 50, interview: 0, jobMatch: 55 },
    strongestArea: "Resume",
    weakestArea: "Interview",
    biggestOpportunity: "Interview",
    recommendedNextAction: "Complete a Mock Interview session to establish a baseline score.",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10),
  });

  console.log(`\nDemo account ready:\n  email: ${DEMO_EMAIL}\n  password: ${DEMO_PASSWORD}\n`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
