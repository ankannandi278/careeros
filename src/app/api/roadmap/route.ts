import { NextRequest } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db";
import Roadmap from "@/models/Roadmap";
import Profile from "@/models/Profile";
import { generateRoadmap } from "@/lib/openai";
import { requireSession, jsonError, jsonOk, checkRateLimit, rateLimitResponse } from "@/lib/api-utils";
import { logSafeError } from "@/lib/safe-log";

const Schema_ = z.object({ targetRole: z.string().min(2).optional() });

export async function POST(request: NextRequest) {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  const rl = checkRateLimit(`roadmap:${auth.session.userId}`, 10, 60 * 60 * 1000);
  if (!rl.allowed) return rateLimitResponse(rl.resetAt);

  const body = await request.json().catch(() => ({}));
  const parsed = Schema_.safeParse(body);
  if (!parsed.success) return jsonError("Invalid input.");

  await connectToDatabase();
  const profile = await Profile.findOne({ user: auth.session.userId }).lean();
  const targetRole = parsed.data.targetRole || profile?.targetJobRole;
  if (!targetRole) return jsonError("Set a target role in your profile or specify one here.", 422);

  let generated;
  try {
    generated = await generateRoadmap({
      currentSkills: profile?.skills ?? [],
      education: profile?.education ?? "Not specified",
      experience: profile?.experienceLevel ?? "student",
      targetRole,
    });
  } catch (err) {
    logSafeError("roadmap", err, { step: "ai_generation" });
    return jsonError("AI generation failed. Please try again.", 502);
  }

  const roadmap = await Roadmap.create({
    user: auth.session.userId,
    targetRole,
    phases: generated.phases.map((p) => ({ ...p, progress: 0 })),
  });

  return jsonOk({ roadmap });
}

export async function GET() {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  await connectToDatabase();
  const roadmap = await Roadmap.findOne({ user: auth.session.userId }).sort({ createdAt: -1 }).lean();
  return jsonOk({ roadmap });
}
