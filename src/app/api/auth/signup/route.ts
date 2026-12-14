import { NextRequest } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db";
import User from "@/models/User";
import Profile from "@/models/Profile";
import { hashPassword, signSession, SESSION_COOKIE_OPTIONS, COOKIE_NAME } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/api-utils";
import { logSafeError } from "@/lib/safe-log";

const SignupSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body.");
  }

  const parsed = SignupSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid input.");
  }
  const { name, email, password } = parsed.data;

  try {
    await connectToDatabase();
  } catch (err) {
    logSafeError("auth/signup", err, { step: "db_connect" });
    return jsonError("Service temporarily unavailable. Please try again shortly.", 503);
  }

  const existing = await User.findOne({ email });
  if (existing) {
    return jsonError("An account with this email already exists.", 409);
  }

  const passwordHash = await hashPassword(password);
  const user = await User.create({ name, email, passwordHash });
  await Profile.create({ user: user._id });

  const token = signSession({ userId: user._id.toString(), email: user.email });

  const response = jsonOk({
    user: { id: user._id.toString(), name: user.name, email: user.email },
  });
  response.cookies.set(COOKIE_NAME, token, SESSION_COOKIE_OPTIONS);
  return response;
}
