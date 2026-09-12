import { connectToDatabase } from "@/lib/db";
import Interview from "@/models/Interview";
import { requireSession, jsonOk } from "@/lib/api-utils";

export async function GET() {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  await connectToDatabase();
  const interviews = await Interview.find({ user: auth.session.userId })
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();

  return jsonOk({ interviews });
}
