import { NextRequest } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db";
import Skill from "@/models/Skill";
import Profile from "@/models/Profile";
import { generateSkillGapReport } from "@/lib/openai";
import { requireSession, jsonError, jsonOk, checkRateLimit, rateLimitResponse } from "@/lib/api-utils";
import { logSafeError } from "@/lib/safe-log";

const Schema_ = z.object({ targetRole: z.string().min(2).optional() });

export async function POST(request: NextRequest) {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  const rl = checkRateLimit(`skill-gap:${auth.session.userId}`, 15, 60 * 60 * 1000);
  if (!rl.allowed) return rateLimitResponse(rl.resetAt);

  const body = await request.json().catch(() => ({}));
  const parsed = Schema_.safeParse(body);
  if (!parsed.success) return jsonError("Invalid input.");

  await connectToDatabase();
  const profile = await Profile.findOne({ user: auth.session.userId }).lean();
  const targetRole = parsed.data.targetRole || profile?.targetJobRole;

  if (!targetRole) return jsonError("Set a target role in your profile or specify one here.", 422);
  if (!profile?.skills?.length) return jsonError("Add some skills to your profile first.", 422);

  let report;
  try {
    report = await generateSkillGapReport(profile.skills, targetRole);
  } catch (err) {
    logSafeError("skill-gap", err, { step: "ai_analysis" });
    return jsonError("AI analysis failed. Please try again.", 502);
  }

  const skillGap = await Skill.create({
    user: auth.session.userId,
    targetRole,
    items: report.items,
    summary: report.summary,
  });

  return jsonOk({ skillGap });
}

export async function GET() {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  await connectToDatabase();
  const skillGap = await Skill.findOne({ user: auth.session.userId }).sort({ createdAt: -1 }).lean();
  return jsonOk({ skillGap });
}
