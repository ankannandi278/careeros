import { NextRequest } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db";
import Profile from "@/models/Profile";
import User from "@/models/User";
import { requireSession, jsonError, jsonOk } from "@/lib/api-utils";

const ProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  education: z.string().max(200).optional(),
  targetJobRole: z.string().max(100).optional(),
  experienceLevel: z.enum(["student", "entry", "mid", "senior"]).optional(),
  skills: z.array(z.string()).optional(),
  preferredIndustry: z.string().max(100).optional(),
  preferredLocation: z.string().max(100).optional(),
  githubUsername: z.string().max(100).optional(),
  linkedinUrl: z.string().max(300).optional(),
  portfolioUrl: z.string().max(300).optional(),
});

export async function GET() {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  await connectToDatabase();
  const [user, profile] = await Promise.all([
    User.findById(auth.session.userId).lean(),
    Profile.findOne({ user: auth.session.userId }).lean(),
  ]);

  return jsonOk({ user: { name: user?.name, email: user?.email }, profile });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireSession();
  if ("errorResponse" in auth) return auth.errorResponse;

  const body = await request.json().catch(() => null);
  const parsed = ProfileSchema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid input.");

  await connectToDatabase();
  const { name, ...profileFields } = parsed.data;

  if (name) {
    await User.findByIdAndUpdate(auth.session.userId, { name });
  }

  const profile = await Profile.findOneAndUpdate(
    { user: auth.session.userId },
    { $set: profileFields },
    { new: true, upsert: true }
  );

  return jsonOk({ profile });
}
