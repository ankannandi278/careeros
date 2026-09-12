import { connectToDatabase } from "@/lib/db";
import CareerScore from "@/models/CareerScore";
import { recomputeCareerScore } from "@/lib/career-score";
import { requireSession, jsonOk } from "@/lib/api-utils";

export async function GET() {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  await connectToDatabase();

  let latest = await CareerScore.findOne({ user: auth.session.userId })
    .sort({ createdAt: -1 })
    .lean();

  // First-ever visit: compute an initial score so the dashboard isn't empty.
  if (!latest) {
    const created = await recomputeCareerScore(auth.session.userId);
    latest = created.toObject();
  }

  const history = await CareerScore.find({ user: auth.session.userId })
    .sort({ createdAt: 1 })
    .limit(30)
    .select("overallScore createdAt")
    .lean();

  return jsonOk({ latest, history });
}

export async function POST() {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  const updated = await recomputeCareerScore(auth.session.userId);
  return jsonOk({ latest: updated });
}
