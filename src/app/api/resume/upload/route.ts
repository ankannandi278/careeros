import { NextRequest } from "next/server";
import { connectToDatabase } from "@/lib/db";
import Resume from "@/models/Resume";
import ResumeAnalysis from "@/models/ResumeAnalysis";
import Profile from "@/models/Profile";
import { extractResumeText, ResumeParseError } from "@/lib/resume-parser";
import { analyzeResume } from "@/lib/openai";
import { requireSession, jsonError, jsonOk, checkRateLimit, rateLimitResponse } from "@/lib/api-utils";
import { logSafeError } from "@/lib/safe-log";

const MAX_FILE_SIZE = 8 * 1024 * 1024; // 8MB

/** Returns the user's most recent resume + analysis, if any. */
export async function GET() {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  await connectToDatabase();
  const analysis = await ResumeAnalysis.findOne({ user: auth.session.userId })
    .sort({ createdAt: -1 })
    .populate("resume", "fileName fileType createdAt")
    .lean();

  return jsonOk({ analysis });
}

export async function POST(request: NextRequest) {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  // AI analysis is expensive — cap at 10 resume analyses per hour per user.
  const rl = checkRateLimit(`resume-analyze:${auth.session.userId}`, 10, 60 * 60 * 1000);
  if (!rl.allowed) return rateLimitResponse(rl.resetAt);

  const formData = await request.formData().catch(() => null);
  if (!formData) return jsonError("Expected multipart/form-data with a 'resume' file field.");

  const file = formData.get("resume");
  if (!(file instanceof File)) return jsonError("No resume file provided.");
  if (file.size === 0) return jsonError("The uploaded file is empty.");
  if (file.size > MAX_FILE_SIZE) return jsonError("File too large. Maximum size is 8MB.");

  const ext = file.name.toLowerCase().split(".").pop();
  if (ext !== "pdf" && ext !== "docx") {
    return jsonError("Unsupported file type. Please upload a PDF or DOCX resume.");
  }

  let extractedText: string;
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    extractedText = await extractResumeText(buffer, file.name);
  } catch (err) {
    if (err instanceof ResumeParseError) return jsonError(err.message);
    logSafeError("resume/upload", err, { step: "extract_text" });
    return jsonError("Failed to read the uploaded file.", 500);
  }

  await connectToDatabase();

  const resume = await Resume.create({
    user: auth.session.userId,
    fileName: file.name,
    fileType: ext,
    extractedText,
  });

  const profile = await Profile.findOne({ user: auth.session.userId }).lean();

  let analysisResult;
  try {
    analysisResult = await analyzeResume(extractedText, profile?.targetJobRole);
  } catch (err) {
    logSafeError("resume/upload", err, { step: "ai_analysis" });
    return jsonError(
      "AI analysis failed. This can happen if the AI service is temporarily unavailable — please try again.",
      502
    );
  }

  const analysis = await ResumeAnalysis.create({
    user: auth.session.userId,
    resume: resume._id,
    ...analysisResult,
  });

  return jsonOk({ resumeId: resume._id.toString(), analysis });
}
