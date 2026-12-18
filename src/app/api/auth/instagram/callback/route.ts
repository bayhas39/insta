import { NextResponse } from "next/server";
import { InstagramService } from "@/services/instagram";
import { signSession, setSessionCookie } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");

  if (error) {
    return NextResponse.redirect(
      `${process.env.APP_BASE_URL}/login?error=${encodeURIComponent(error)}`
    );
  }

  if (!code || !state) {
    return NextResponse.redirect(
      `${process.env.APP_BASE_URL}/login?error=missing_code_or_state`
    );
  }

  // Verify CSRF state
  const cookieState = request.headers.get("cookie")?.split("; ").find((c) => c.startsWith("oauth_state="));
  const savedState = cookieState?.split("=")[1];
  if (!savedState || savedState !== state) {
    return NextResponse.redirect(
      `${process.env.APP_BASE_URL}/login?error=invalid_state`
    );
  }

  const clientId = process.env.INSTAGRAM_CLIENT_ID;
  const clientSecret = process.env.INSTAGRAM_CLIENT_SECRET;
  const redirectUri = process.env.INSTAGRAM_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    return NextResponse.redirect(
      `${process.env.APP_BASE_URL}/login?error=oauth_not_configured`
    );
  }

  try {
    // Exchange code for long-lived token
    const tokenData = await InstagramService.exchangeCodeForToken(
      code,
      clientId,
      clientSecret,
      redirectUri
    );

    const accessToken = tokenData.access_token;

    // Get Instagram account using the short-lived token first
    // (we need page access token for IG account, so use the token we got)
    const igService = new InstagramService(accessToken);
    const accountData = await igService.getInstagramAccount();

    // Upsert account
    let account = await db.account.findUnique({
      where: { instagramId: accountData.id },
    });

    if (!account) {
      account = await db.account.create({
        data: {
          instagramId: accountData.id,
          username: accountData.username,
          accessToken: accountData.pageAccessToken || accessToken,
          tokenExpiresAt: tokenData.expires_at
            ? new Date(tokenData.expires_at * 1000)
            : undefined,
        },
      });
    } else {
      account = await db.account.update({
        where: { id: account.id },
        data: {
          username: accountData.username,
          accessToken: accountData.pageAccessToken || accessToken,
          tokenExpiresAt: tokenData.expires_at
            ? new Date(tokenData.expires_at * 1000)
            : account.tokenExpiresAt,
        },
      });
    }

    // Sign session and set cookie
    const token = signSession({
      accountId: account.id,
      instagramId: account.instagramId,
      username: account.username,
      accessToken: account.accessToken,
    });

    const res = NextResponse.redirect(`${process.env.APP_BASE_URL}/dashboard`);
    setSessionCookie(token);
    // Clear oauth_state cookie
    res.cookies.set("oauth_state", "", { maxAge: 0, path: "/" });
    return res;
  } catch (err: any) {
    console.error("OAuth callback error:", err);
    const message = err.response?.data?.error?.message || err.message;
    return NextResponse.redirect(
      `${process.env.APP_BASE_URL}/login?error=${encodeURIComponent(message)}`
    );
  }
}