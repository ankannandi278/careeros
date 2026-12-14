import { connectToDatabase } from "@/lib/db";
import ProjectRecommendation from "@/models/ProjectRecommendation";
import Profile from "@/models/Profile";
import Skill from "@/models/Skill";
import { generateProjectRecommendations } from "@/lib/openai";
import { requireSession, jsonError, jsonOk, checkRateLimit, rateLimitResponse } from "@/lib/api-utils";
import { logSafeError } from "@/lib/safe-log";

export async function POST() {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  const rl = checkRateLimit(`project-lab:${auth.session.userId}`, 10, 60 * 60 * 1000);
  if (!rl.allowed) return rateLimitResponse(rl.resetAt);

  await connectToDatabase();
  const [profile, skillGap] = await Promise.all([
    Profile.findOne({ user: auth.session.userId }).lean(),
    Skill.findOne({ user: auth.session.userId }).sort({ createdAt: -1 }).lean(),
  ]);

  if (!profile?.targetJobRole) return jsonError("Set a target role in your profile first.", 422);

  const missingSkills = skillGap?.items?.filter((i) => i.status === "missing").map((i) => i.skill) ?? [];

  let result;
  try {
    result = await generateProjectRecommendations({
      targetRole: profile.targetJobRole,
      currentSkills: profile.skills ?? [],
      missingSkills,
    });
  } catch (err) {
    logSafeError("project-lab/generate", err, { step: "ai_generation" });
    return jsonError("AI generation failed. Please try again.", 502);
  }

  const created = await ProjectRecommendation.insertMany(
    result.projects.map((p) => ({ user: auth.session.userId, ...p }))
  );

  return jsonOk({ projects: created });
}
