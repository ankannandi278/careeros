import { connectToDatabase } from "@/lib/db";
import ProjectRecommendation from "@/models/ProjectRecommendation";
import Profile from "@/models/Profile";
import Skill from "@/models/Skill";
import { generateProjectRecommendations } from "@/lib/openai";
import { requireSession, jsonError, jsonOk, checkRateLimit, rateLimitResponse } from "@/lib/api-utils";
import { logSafeError } from "@/lib/safe-log";

function normalizeTitle(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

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

  const existing = await ProjectRecommendation.find(
    { user: auth.session.userId },
    { title: 1 }
  ).lean();
  const existingTitles = existing.map((p) => p.title);
  const existingKeys = new Set(existingTitles.map((title) => normalizeTitle(title)));

  let result;
  try {
    result = await generateProjectRecommendations({
      targetRole: profile.targetJobRole,
      currentSkills: profile.skills ?? [],
      missingSkills,
      existingTitles: existingTitles.slice(0, 40),
      count: 8,
    });
  } catch (err) {
    logSafeError("project-lab/generate", err, { step: "ai_generation" });
    return jsonError("AI generation failed. Please try again.", 502);
  }

  const seen = new Set(existingKeys);
  const unique = result.projects.filter((project) => {
    const key = normalizeTitle(project.title);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 4);

  if (unique.length === 0) {
    return jsonError("The AI returned projects that already exist. Please generate again.", 502);
  }

  const created = await ProjectRecommendation.insertMany(
    unique.map((project) => ({ user: auth.session.userId, ...project }))
  );

  return jsonOk({ projects: created });
}
