import { NextRequest } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db";
import Interview from "@/models/Interview";
import InterviewQuestion from "@/models/InterviewQuestion";
import Profile from "@/models/Profile";
import { generateInterviewQuestion } from "@/lib/openai";
import { requireSession, jsonError, jsonOk, checkRateLimit, rateLimitResponse } from "@/lib/api-utils";
import { logSafeError } from "@/lib/safe-log";

const Schema_ = z.object({
  role: z.string().min(1).optional(),
  type: z.enum(["technical", "behavioral", "hr", "mixed"]),
  difficulty: z.enum(["easy", "medium", "hard"]),
});

export async function POST(request: NextRequest) {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  const rl = checkRateLimit(`interview-start:${auth.session.userId}`, 15, 60 * 60 * 1000);
  if (!rl.allowed) return rateLimitResponse(rl.resetAt);

  const body = await request.json().catch(() => null);
  const parsed = Schema_.safeParse(body);
  if (!parsed.success) return jsonError("role, type, and difficulty are required.");

  await connectToDatabase();
  const profile = await Profile.findOne({ user: auth.session.userId }).lean();
  const role = parsed.data.role || profile?.targetJobRole;
  if (!role) return jsonError("Set a target role in your profile or specify one here.", 422);

  const interview = await Interview.create({
    user: auth.session.userId,
    role,
    type: parsed.data.type,
    difficulty: parsed.data.difficulty,
    status: "in_progress",
  });

  let generated;
  try {
    generated = await generateInterviewQuestion({
      role,
      type: parsed.data.type,
      difficulty: parsed.data.difficulty,
      previousQuestions: [],
    });
  } catch (err) {
    logSafeError("interview/start", err, { step: "ai_question" });
    return jsonError("AI generation failed. Please try again.", 502);
  }

  const question = await InterviewQuestion.create({
    interview: interview._id,
    user: auth.session.userId,
    order: 1,
    question: generated.question,
    category: generated.category,
  });

  return jsonOk({ interview, question });
}
