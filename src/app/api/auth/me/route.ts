import { connectToDatabase } from "@/lib/db";
import User from "@/models/User";
import Profile from "@/models/Profile";
import { requireSession, jsonError, jsonOk } from "@/lib/api-utils";

export async function GET() {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  await connectToDatabase();

  const user = await User.findById(auth.session.userId).lean();
  if (!user) return jsonError("User not found.", 404);

  const profile = await Profile.findOne({ user: user._id }).lean();

  return jsonOk({
    user: { id: user._id.toString(), name: user.name, email: user.email, isDemo: user.isDemo },
    profile,
  });
}
