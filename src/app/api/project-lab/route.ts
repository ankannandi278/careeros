import { connectToDatabase } from "@/lib/db";
import ProjectRecommendation from "@/models/ProjectRecommendation";
import { requireSession, jsonOk } from "@/lib/api-utils";

export async function GET() {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  await connectToDatabase();
  const projects = await ProjectRecommendation.find({ user: auth.session.userId })
    .sort({ createdAt: -1 })
    .lean();

  // Hide legacy duplicates without deleting historical database records.
  const seen = new Set<string>();
  const uniqueProjects = projects.filter((project) => {
    const key = project.title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return jsonOk({ projects: uniqueProjects });
}
