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
  return jsonOk({ projects });
}
