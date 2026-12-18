import { NextResponse } from "next/server";
import { getSessionCookie, verifySession } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  const token = await getSessionCookie();
  if (!token) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const session = verifySession(token);
  if (!session) {
    return NextResponse.json({ error: "Invalid session" }, { status: 401 });
  }

  const account = await db.account.findUnique({
    where: { id: session.accountId },
    include: {
      schedules: {
        orderBy: { scheduledAt: "desc" },
        take: 20,
      },
    },
  });

  if (!account) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  return NextResponse.json({
    id: account.id,
    instagramId: account.instagramId,
    username: account.username,
    schedules: account.schedules,
  });
}