import { connectToDatabase } from "@/lib/db";
import ResumeAnalysis from "@/models/ResumeAnalysis";
import JobMatch from "@/models/JobMatch";
import GitHubAnalysis from "@/models/GitHubAnalysis";
import { diagnoseShortlistingIssues } from "@/lib/openai";
import { requireSession, jsonError, jsonOk, checkRateLimit, rateLimitResponse } from "@/lib/api-utils";
import { logSafeError } from "@/lib/safe-log";

export async function POST() {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  const rl = checkRateLimit(`shortlist-diagnosis:${auth.session.userId}`, 10, 60 * 60 * 1000);
  if (!rl.allowed) return rateLimitResponse(rl.resetAt);

  await connectToDatabase();
  const userId = auth.session.userId;

  const [resumeAnalysis, jobMatch, githubAnalysis] = await Promise.all([
    ResumeAnalysis.findOne({ user: userId }).sort({ createdAt: -1 }).lean(),
    JobMatch.findOne({ user: userId }).sort({ createdAt: -1 }).lean(),
    GitHubAnalysis.findOne({ user: userId }).sort({ createdAt: -1 }).lean(),
  ]);

  if (!resumeAnalysis) return jsonError("Run the Resume Analyzer first.", 422);
  if (!jobMatch) return jsonError("Run Job Match against a target job description first.", 422);

  let diagnosis;
  try {
    diagnosis = await diagnoseShortlistingIssues({
      resumeAnalysis: resumeAnalysis as any,
      jobMatch: jobMatch as any,
      githubAnalysis: githubAnalysis ? (githubAnalysis as any) : undefined,
    });
  } catch (err) {
    logSafeError("job-match/why-not-shortlisted", err, { step: "ai_analysis" });
    return jsonError("AI analysis failed. Please try again.", 502);
  }

  return jsonOk({ diagnosis });
}
