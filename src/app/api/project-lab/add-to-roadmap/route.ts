import { NextRequest } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db";
import ProjectRecommendation from "@/models/ProjectRecommendation";
import { requireSession, jsonError, jsonOk } from "@/lib/api-utils";

const Schema_ = z.object({ projectId: z.string().min(1) });

export async function POST(request: NextRequest) {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  const body = await request.json().catch(() => null);
  const parsed = Schema_.safeParse(body);
  if (!parsed.success) return jsonError("projectId is required.");

  await connectToDatabase();
  const project = await ProjectRecommendation.findOneAndUpdate(
    { _id: parsed.data.projectId, user: auth.session.userId },
    { addedToRoadmap: true },
    { new: true }
  );
  if (!project) return jsonError("Project not found.", 404);

  return jsonOk({ project });
}
