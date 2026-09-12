import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/resume-analyzer",
  "/job-match",
  "/skill-gap",
  "/roadmap",
  "/github-analyzer",
  "/project-lab",
  "/mock-interview",
  "/career-score",
  "/ask-careeros",
  "/profile",
  "/settings",
];

const AUTH_PAGES = ["/login", "/signup"];

const COOKIE_NAME = process.env.COOKIE_NAME ?? "careeros_session";

async function getSessionFromRequest(
  request: NextRequest
): Promise<boolean> {
  const token = request.cookies.get(COOKIE_NAME)?.value;

  if (!token) return false;

  const secret = process.env.JWT_SECRET;

  if (!secret) {
    console.error("JWT_SECRET is not configured.");
    return false;
  }

  try {
    const encodedSecret = new TextEncoder().encode(secret);

    await jwtVerify(token, encodedSecret);

    return true;
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const session = await getSessionFromRequest(request);

  const isProtected = PROTECTED_PREFIXES.some((p) =>
    pathname.startsWith(p)
  );

  const isAuthPage = AUTH_PAGES.some((p) =>
    pathname.startsWith(p)
  );

  if (isProtected && !session) {
    const loginUrl = new URL("/login", request.url);

    loginUrl.searchParams.set("next", pathname);

    return NextResponse.redirect(loginUrl);
  }

  if (isAuthPage && session) {
    return NextResponse.redirect(
      new URL("/dashboard", request.url)
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/resume-analyzer/:path*",
    "/job-match/:path*",
    "/skill-gap/:path*",
    "/roadmap/:path*",
    "/github-analyzer/:path*",
    "/project-lab/:path*",
    "/mock-interview/:path*",
    "/career-score/:path*",
    "/ask-careeros/:path*",
    "/profile/:path*",
    "/settings/:path*",
    "/login",
    "/signup",
  ],
};