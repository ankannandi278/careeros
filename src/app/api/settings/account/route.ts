import { connectToDatabase } from "@/lib/db";
import User from "@/models/User";
import Profile from "@/models/Profile";
import Resume from "@/models/Resume";
import ResumeAnalysis from "@/models/ResumeAnalysis";
import JobDescription from "@/models/JobDescription";
import JobMatch from "@/models/JobMatch";
import Skill from "@/models/Skill";
import Roadmap from "@/models/Roadmap";
import ProjectRecommendation from "@/models/ProjectRecommendation";
import GitHubAnalysis from "@/models/GitHubAnalysis";
import Interview from "@/models/Interview";
import InterviewQuestion from "@/models/InterviewQuestion";
import CareerScore from "@/models/CareerScore";
import ChatHistory from "@/models/ChatHistory";
import { requireSession, jsonOk } from "@/lib/api-utils";
import { COOKIE_NAME } from "@/lib/auth";

/** Permanently deletes the user and every document referencing them. */
export async function DELETE() {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  await connectToDatabase();
  const userId = auth.session.userId;

  await Promise.all([
    Profile.deleteMany({ user: userId }),
    Resume.deleteMany({ user: userId }),
    ResumeAnalysis.deleteMany({ user: userId }),
    JobDescription.deleteMany({ user: userId }),
    JobMatch.deleteMany({ user: userId }),
    Skill.deleteMany({ user: userId }),
    Roadmap.deleteMany({ user: userId }),
    ProjectRecommendation.deleteMany({ user: userId }),
    GitHubAnalysis.deleteMany({ user: userId }),
    Interview.deleteMany({ user: userId }),
    InterviewQuestion.deleteMany({ user: userId }),
    CareerScore.deleteMany({ user: userId }),
    ChatHistory.deleteMany({ user: userId }),
  ]);
  await User.findByIdAndDelete(userId);

  const response = jsonOk({ success: true });
  response.cookies.set(COOKIE_NAME, "", { maxAge: 0, path: "/" });
  return response;
}
