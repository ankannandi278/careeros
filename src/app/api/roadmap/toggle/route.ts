import { NextRequest } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db";
import Roadmap from "@/models/Roadmap";
import { requireSession, jsonError, jsonOk } from "@/lib/api-utils";

const Schema_ = z.object({
  roadmapId: z.string().min(1),
  phaseId: z.string().min(1),
  status: z.enum(["not_started", "in_progress", "completed"]),
});

export async function POST(request: NextRequest) {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  const body = await request.json().catch(() => null);
  const parsed = Schema_.safeParse(body);
  if (!parsed.success) return jsonError("roadmapId, phaseId, and status are required.");

  await connectToDatabase();

  const roadmap = await Roadmap.findOne({ _id: parsed.data.roadmapId, user: auth.session.userId });
  if (!roadmap) return jsonError("Roadmap not found.", 404);

  const phase = roadmap.phases.find(
  (p) => p._id?.toString() === parsed.data.phaseId
);
  if (!phase) return jsonError("Phase not found.", 404);

  phase.status = parsed.data.status;
  phase.progress = parsed.data.status === "completed" ? 100 : parsed.data.status === "in_progress" ? 50 : 0;
  await roadmap.save();

  return jsonOk({ roadmap });
}
