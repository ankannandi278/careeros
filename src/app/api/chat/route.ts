import { NextRequest } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db";
import Profile from "@/models/Profile";
import ResumeAnalysis from "@/models/ResumeAnalysis";
import Skill from "@/models/Skill";
import Roadmap from "@/models/Roadmap";
import GitHubAnalysis from "@/models/GitHubAnalysis";
import CareerScore from "@/models/CareerScore";
import ChatHistory from "@/models/ChatHistory";
import { askCareerAssistant } from "@/lib/openai";
import { requireSession, jsonError, jsonOk, checkRateLimit, rateLimitResponse } from "@/lib/api-utils";
import { logSafeError } from "@/lib/safe-log";

const Schema_ = z.object({ message: z.string().min(1).max(2000) });
const MAX_HISTORY_MESSAGES = 20;

export async function POST(request: NextRequest) {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  const rl = checkRateLimit(`chat:${auth.session.userId}`, 30, 60 * 60 * 1000);
  if (!rl.allowed) return rateLimitResponse(rl.resetAt);

  const body = await request.json().catch(() => null);
  const parsed = Schema_.safeParse(body);
  if (!parsed.success) return jsonError("A non-empty message is required.");

  await connectToDatabase();
  const userId = auth.session.userId;

  const [profile, resumeAnalysis, skillGap, roadmap, githubAnalysis, careerScore, chatHistory] =
    await Promise.all([
      Profile.findOne({ user: userId }).lean(),
      ResumeAnalysis.findOne({ user: userId }).sort({ createdAt: -1 }).lean(),
      Skill.findOne({ user: userId }).sort({ createdAt: -1 }).lean(),
      Roadmap.findOne({ user: userId }).sort({ createdAt: -1 }).lean(),
      GitHubAnalysis.findOne({ user: userId }).sort({ createdAt: -1 }).lean(),
      CareerScore.findOne({ user: userId }).sort({ createdAt: -1 }).lean(),
      ChatHistory.findOne({ user: userId }),
    ]);

  const context = {
    profile: profile
      ? {
          targetJobRole: profile.targetJobRole,
          experienceLevel: profile.experienceLevel,
          skills: profile.skills,
          education: profile.education,
        }
      : null,
    resumeAnalysis: resumeAnalysis
      ? {
          overallScore: resumeAnalysis.overallScore,
          atsScore: resumeAnalysis.atsScore,
          topWeaknesses: resumeAnalysis.weaknesses.slice(0, 3).map((w) => w.problem),
        }
      : null,
    skillGap: skillGap
      ? { targetRole: skillGap.targetRole, missingSkills: skillGap.items.filter((i) => i.status === "missing").map((i) => i.skill) }
      : null,
    roadmap: roadmap
      ? { targetRole: roadmap.targetRole, phases: roadmap.phases.map((p) => ({ title: p.title, status: p.status })) }
      : null,
    githubAnalysis: githubAnalysis ? { strengthScore: githubAnalysis.strengthScore, weaknesses: githubAnalysis.weaknesses } : null,
    careerScore: careerScore ? { overallScore: careerScore.overallScore, weakestArea: careerScore.weakestArea } : null,
  };

  const history = (chatHistory?.messages ?? []).slice(-MAX_HISTORY_MESSAGES).map((m) => ({
    role: m.role,
    content: m.content,
  }));

  let reply: string;
  try {
    reply = await askCareerAssistant({ question: parsed.data.message, context, conversationHistory: history });
  } catch (err) {
    logSafeError("chat", err, { step: "ai_reply" });
    return jsonError("AI response failed. Please try again.", 502);
  }

  const updated = await ChatHistory.findOneAndUpdate(
    { user: userId },
    {
      $push: {
        messages: {
          $each: [
            { role: "user", content: parsed.data.message, createdAt: new Date() },
            { role: "assistant", content: reply, createdAt: new Date() },
          ],
        },
      },
    },
    { upsert: true, new: true }
  );

  return jsonOk({ reply, messages: updated.messages });
}

export async function GET() {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  await connectToDatabase();
  const chatHistory = await ChatHistory.findOne({ user: auth.session.userId }).lean();
  return jsonOk({ messages: chatHistory?.messages ?? [] });
}
