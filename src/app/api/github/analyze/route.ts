import { NextRequest } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db";
import GitHubAnalysis from "@/models/GitHubAnalysis";
import Profile from "@/models/Profile";
import { fetchGitHubProfile, GitHubApiError } from "@/lib/github";
import { analyzeGitHubProfile } from "@/lib/openai";
import { requireSession, jsonError, jsonOk, checkRateLimit, rateLimitResponse } from "@/lib/api-utils";
import { logSafeError } from "@/lib/safe-log";

const Schema_ = z.object({ username: z.string().min(1).optional() });

export async function POST(request: NextRequest) {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  const rl = checkRateLimit(`github-analyze:${auth.session.userId}`, 10, 60 * 60 * 1000);
  if (!rl.allowed) return rateLimitResponse(rl.resetAt);

  const body = await request.json().catch(() => ({}));
  const parsed = Schema_.safeParse(body);
  if (!parsed.success) return jsonError("Invalid input.");

  await connectToDatabase();
  const profile = await Profile.findOne({ user: auth.session.userId });
  const username = parsed.data.username || profile?.githubUsername;
  if (!username) return jsonError("Provide a GitHub username or set one in your profile.", 422);

  let githubData;
  try {
    githubData = await fetchGitHubProfile(username);
  } catch (err) {
    if (err instanceof GitHubApiError) return jsonError(err.message, err.status ?? 502);
    logSafeError("github/analyze", err, { step: "fetch" });
    return jsonError("Failed to fetch GitHub data.", 502);
  }

  let aiResult;
  try {
    aiResult = await analyzeGitHubProfile({
      repoCount: githubData.repoCount,
      languages: githubData.languages,
      totalStars: githubData.totalStars,
      totalForks: githubData.totalForks,
      reposWithReadme: githubData.reposWithReadme,
      recentActivityCount: githubData.recentActivityCount,
      repoSamples: githubData.repoSamples.map((r) => ({
        name: r.name,
        description: r.description,
        language: r.language,
        stars: r.stars,
      })),
    });
  } catch (err) {
    logSafeError("github/analyze", err, { step: "ai_analysis" });
    return jsonError("AI analysis failed. Please try again.", 502);
  }

  // Persist the username on the profile for next time, if it changed.
  if (profile && profile.githubUsername !== username) {
    profile.githubUsername = username;
    await profile.save();
  }

  const analysis = await GitHubAnalysis.create({
    user: auth.session.userId,
    username,
    repoCount: githubData.repoCount,
    languages: githubData.languages,
    totalStars: githubData.totalStars,
    totalForks: githubData.totalForks,
    reposWithReadme: githubData.reposWithReadme,
    recentActivityCount: githubData.recentActivityCount,
    ...aiResult,
  });

  return jsonOk({ analysis, repoSamples: githubData.repoSamples });
}

export async function GET() {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  await connectToDatabase();
  const analysis = await GitHubAnalysis.findOne({ user: auth.session.userId }).sort({ createdAt: -1 }).lean();
  return jsonOk({ analysis });
}
