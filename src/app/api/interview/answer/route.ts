import { NextRequest } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db";
import Interview from "@/models/Interview";
import InterviewQuestion from "@/models/InterviewQuestion";
import { evaluateInterviewAnswer, generateInterviewQuestion } from "@/lib/openai";
import { requireSession, jsonError, jsonOk, checkRateLimit, rateLimitResponse } from "@/lib/api-utils";
import { logSafeError } from "@/lib/safe-log";

const MAX_QUESTIONS = 6;

const Schema_ = z.object({
  interviewId: z.string().min(1),
  questionId: z.string().min(1),
  answer: z.string().min(1, "Answer cannot be empty."),
});

export async function POST(request: NextRequest) {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  const rl = checkRateLimit(`interview-answer:${auth.session.userId}`, 40, 60 * 60 * 1000);
  if (!rl.allowed) return rateLimitResponse(rl.resetAt);

  const body = await request.json().catch(() => null);
  const parsed = Schema_.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid input.");

  await connectToDatabase();

  const interview = await Interview.findOne({ _id: parsed.data.interviewId, user: auth.session.userId });
  if (!interview) return jsonError("Interview not found.", 404);
  if (interview.status === "completed") return jsonError("This interview is already completed.", 400);

  const question = await InterviewQuestion.findOne({
    _id: parsed.data.questionId,
    interview: interview._id,
  });
  if (!question) return jsonError("Question not found.", 404);

  let evaluation;
  try {
    evaluation = await evaluateInterviewAnswer({
      question: question.question,
      answer: parsed.data.answer,
      role: interview.role,
    });
  } catch (err) {
    logSafeError("interview/answer", err, { step: "evaluate" });
    return jsonError("AI evaluation failed. Please try again.", 502);
  }

  question.answer = parsed.data.answer;
  question.evaluation = evaluation;
  await question.save();

  const answeredQuestions = await InterviewQuestion.find({ interview: interview._id }).lean();

  // Interview complete: compute overall score, mark completed, no next question.
  if (answeredQuestions.length >= MAX_QUESTIONS) {
    const avgScore =
      answeredQuestions.reduce((sum, q) => sum + (q.evaluation?.score ?? 0), 0) / answeredQuestions.length;
    interview.status = "completed";
    interview.overallScore = Math.round(avgScore * 10) / 10;
    interview.completedAt = new Date();
    await interview.save();

    return jsonOk({ evaluation, interviewCompleted: true, interview, nextQuestion: null });
  }

  // Otherwise generate the next question.
  let generated;
  try {
    generated = await generateInterviewQuestion({
      role: interview.role,
      type: interview.type,
      difficulty: interview.difficulty,
      previousQuestions: answeredQuestions.map((q) => q.question),
    });
  } catch (err) {
    logSafeError("interview/answer", err, { step: "next_question" });
    return jsonError("AI generation failed. Please try again.", 502);
  }

  const nextQuestion = await InterviewQuestion.create({
    interview: interview._id,
    user: auth.session.userId,
    order: answeredQuestions.length + 1,
    question: generated.question,
    category: generated.category,
  });

  return jsonOk({ evaluation, interviewCompleted: false, nextQuestion });
}
