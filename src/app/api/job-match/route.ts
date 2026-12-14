import { NextRequest } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db";
import JobDescription from "@/models/JobDescription";
import JobMatch from "@/models/JobMatch";
import Profile from "@/models/Profile";
import { extractJobDescription, matchProfileToJob } from "@/lib/openai";
import { requireSession, jsonError, jsonOk, checkRateLimit, rateLimitResponse } from "@/lib/api-utils";
import { logSafeError } from "@/lib/safe-log";

const Schema_ = z.object({ jobDescriptionText: z.string().min(50, "Paste the full job description (at least 50 characters).") });

export async function POST(request: NextRequest) {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  const rl = checkRateLimit(`job-match:${auth.session.userId}`, 15, 60 * 60 * 1000);
  if (!rl.allowed) return rateLimitResponse(rl.resetAt);

  const body = await request.json().catch(() => null);
  const parsed = Schema_.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid input.");

  await connectToDatabase();
  const profile = await Profile.findOne({ user: auth.session.userId }).lean();
  const userSkills = profile?.skills ?? [];

  if (userSkills.length === 0) {
    return jsonError(
      "Add some skills to your profile first so we have something to match against.",
      422
    );
  }

  let extracted, match;
  try {
    extracted = await extractJobDescription(parsed.data.jobDescriptionText);
    match = await matchProfileToJob(userSkills, extracted);
  } catch (err) {
    logSafeError("job-match", err, { step: "ai_analysis" });
    return jsonError("AI analysis failed. Please try again.", 502);
  }

  const jobDescription = await JobDescription.create({
    user: auth.session.userId,
    rawText: parsed.data.jobDescriptionText,
    ...extracted,
  });

  const jobMatch = await JobMatch.create({
    user: auth.session.userId,
    jobDescription: jobDescription._id,
    ...match,
  });

  return jsonOk({ jobDescription, jobMatch });
}

/** Latest job match, if any. */
export async function GET() {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  await connectToDatabase();
  const jobMatch = await JobMatch.findOne({ user: auth.session.userId })
    .sort({ createdAt: -1 })
    .populate("jobDescription")
    .lean();

  return jsonOk({ jobMatch });
}
