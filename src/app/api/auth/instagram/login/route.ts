import { NextResponse } from "next/server";
import { buildInstagramAuthUrl } from "@/services/instagram";
import crypto from "crypto";

export async function GET(request: Request) {
  // Optional return path after login (e.g. /dashboard-static/index.html).
  // Only same-site relative paths are accepted.
  const { searchParams } = new URL(request.url);
  const nextParam = searchParams.get("next");
  const safeNext =
    nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
      ? nextParam
      : null;

  const clientId = process.env.INSTAGRAM_CLIENT_ID;
  const redirectUri = process.env.INSTAGRAM_REDIRECT_URI;

  // Detect the untouched .env.example placeholders so users get a clear
  // in-page message instead of Facebook's "page isn't available" error.
  const isPlaceholder =
    !clientId ||
    clientId === "your-meta-app-id" ||
    !redirectUri ||
    redirectUri.includes("your-domain");

  if (isPlaceholder) {
    if (safeNext) {
      return NextResponse.redirect(
        `${process.env.APP_BASE_URL}${safeNext}?ig_error=not_configured`
      );
    }
    return NextResponse.json(
      { error: "Instagram OAuth is not configured. Set INSTAGRAM_CLIENT_ID and INSTAGRAM_REDIRECT_URI." },
      { status: 500 }
    );
  }

  const state = crypto.randomBytes(16).toString("hex");
  const url = buildInstagramAuthUrl(clientId, redirectUri, state);

  const res = NextResponse.redirect(url);
  res.cookies.set("oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 600, // 10 minutes
    path: "/",
  });
  if (safeNext) {
    res.cookies.set("post_login_redirect", safeNext, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 600, // 10 minutes
      path: "/",
    });
  }
  return res;
}