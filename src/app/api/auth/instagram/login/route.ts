import { NextResponse } from "next/server";
import { buildInstagramAuthUrl } from "@/services/instagram";
import crypto from "crypto";

export async function GET() {
  const clientId = process.env.INSTAGRAM_CLIENT_ID;
  const redirectUri = process.env.INSTAGRAM_REDIRECT_URI;

  if (!clientId || !redirectUri) {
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
  return res;
}