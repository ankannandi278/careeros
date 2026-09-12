import { NextRequest } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db";
import User from "@/models/User";
import PasswordResetToken from "@/models/PasswordResetToken";
import { jsonError, jsonOk } from "@/lib/api-utils";

const Schema_ = z.object({ email: z.string().email() });

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = Schema_.safeParse(body);
  if (!parsed.success) return jsonError("Enter a valid email address.");

  await connectToDatabase();
  const user = await User.findOne({ email: parsed.data.email });

  // Always return success even if the user doesn't exist — don't leak account existence.
  if (!user) {
    return jsonOk({ message: "If an account exists for this email, a reset link has been sent." });
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");

  await PasswordResetToken.create({
    user: user._id,
    tokenHash,
    expiresAt: new Date(Date.now() + 1000 * 60 * 30), // 30 minutes
  });

  // TODO: wire up a transactional email provider (Resend, SendGrid, SES, etc.)
  // and email `${process.env.NEXT_PUBLIC_APP_URL}/reset-password?token=${rawToken}`
  // to the user. Logging in dev so the flow is testable without email infra.
  if (process.env.NODE_ENV !== "production") {
    console.log(`[forgot-password] Reset link for ${user.email}: /reset-password?token=${rawToken}`);
  }

  return jsonOk({ message: "If an account exists for this email, a reset link has been sent." });
}
