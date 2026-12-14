import { NextRequest } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db";
import User from "@/models/User";
import { verifyPassword, signSession, SESSION_COOKIE_OPTIONS, COOKIE_NAME } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/api-utils";
import { logSafeError } from "@/lib/safe-log";

const LoginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body.");
  }

  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid input.");
  }
  const { email, password } = parsed.data;

  try {
    await connectToDatabase();
  } catch (err) {
    logSafeError("auth/login", err, { step: "db_connect" });
    return jsonError("Service temporarily unavailable. Please try again shortly.", 503);
  }

  const user = await User.findOne({ email });
  if (!user) {
    return jsonError("Invalid email or password.", 401);
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    return jsonError("Invalid email or password.", 401);
  }

  const token = signSession({ userId: user._id.toString(), email: user.email, isDemo: user.isDemo });

  const response = jsonOk({
    user: { id: user._id.toString(), name: user.name, email: user.email },
  });
  response.cookies.set(COOKIE_NAME, token, SESSION_COOKIE_OPTIONS);
  return response;
}
