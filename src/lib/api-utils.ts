import { NextResponse } from "next/server";
import { getSessionFromCookies, SessionPayload } from "@/lib/auth";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

/** Throws a 401 NextResponse (via return) if there's no valid session. Use in route handlers. */
export async function requireSession(): Promise<
  { session: SessionPayload } | { errorResponse: NextResponse }
> {
  const session = await getSessionFromCookies();
  if (!session) {
    return { errorResponse: jsonError("Not authenticated.", 401) };
  }
  return { session };
}

/**
 * Minimal in-memory rate limiter for AI endpoints, keyed by userId.
 * NOTE: this resets on server restart and does not work across multiple
 * server instances — fine for a single-instance deploy or demo; swap for
 * Redis/Upstash before scaling horizontally.
 */
const rateLimitBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  const bucket = rateLimitBuckets.get(key);

  if (!bucket || bucket.resetAt < now) {
    const resetAt = now + windowMs;
    rateLimitBuckets.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: limit - 1, resetAt };
  }

  if (bucket.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: bucket.resetAt };
  }

  bucket.count += 1;
  return { allowed: true, remaining: limit - bucket.count, resetAt: bucket.resetAt };
}

export function rateLimitResponse(resetAt: number) {
  const retryAfterSec = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));
  return NextResponse.json(
    { error: "Rate limit exceeded. Please try again shortly." },
    { status: 429, headers: { "Retry-After": String(retryAfterSec) } }
  );
}
