import { NextRequest } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db";
import Resume from "@/models/Resume";
import ResumeAnalysis from "@/models/ResumeAnalysis";
import { generateImprovedResume } from "@/lib/openai";
import { requireSession, jsonError, jsonOk, checkRateLimit, rateLimitResponse } from "@/lib/api-utils";
import { logSafeError } from "@/lib/safe-log";

const Schema_ = z.object({ analysisId: z.string().min(1) });

export async function POST(request: NextRequest) {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  const rl = checkRateLimit(`resume-improve:${auth.session.userId}`, 10, 60 * 60 * 1000);
  if (!rl.allowed) return rateLimitResponse(rl.resetAt);

  const body = await request.json().catch(() => null);
  const parsed = Schema_.safeParse(body);
  if (!parsed.success) return jsonError("analysisId is required.");

  await connectToDatabase();

  const analysis = await ResumeAnalysis.findOne({
    _id: parsed.data.analysisId,
    user: auth.session.userId,
  });
  if (!analysis) return jsonError("Analysis not found.", 404);

  const resume = await Resume.findById(analysis.resume);
  if (!resume) return jsonError("Original resume not found.", 404);

  let improved;
  try {
    improved = await generateImprovedResume(resume.extractedText, analysis);
  } catch (err) {
    logSafeError("resume/analyze", err, { step: "improve" });
    return jsonError("AI generation failed. Please try again.", 502);
  }

  analysis.improvedVersion = improved;
  await analysis.save();

  return jsonOk({ improvedVersion: improved });
}
