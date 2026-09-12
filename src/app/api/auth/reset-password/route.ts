import { NextRequest } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { connectToDatabase } from "@/lib/db";
import User from "@/models/User";
import PasswordResetToken from "@/models/PasswordResetToken";
import { hashPassword } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/api-utils";

const Schema_ = z.object({
  token: z.string().min(1),
  newPassword: z.string().min(8, "Password must be at least 8 characters"),
});

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = Schema_.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid input.");
  }

  await connectToDatabase();

  const tokenHash = crypto.createHash("sha256").update(parsed.data.token).digest("hex");
  const record = await PasswordResetToken.findOne({ tokenHash, used: false });

  if (!record || record.expiresAt < new Date()) {
    return jsonError("This reset link is invalid or has expired.", 400);
  }

  const passwordHash = await hashPassword(parsed.data.newPassword);
  await User.findByIdAndUpdate(record.user, { passwordHash });
  record.used = true;
  await record.save();

  return jsonOk({ message: "Password updated. You can now log in." });
}
