import { NextResponse } from "next/server";
import { getSessionCookie, verifySession } from "@/lib/auth";
import { db } from "@/lib/db";
import { InstagramService } from "@/services/instagram";

export async function POST(request: Request) {
  const token = await getSessionCookie();
  if (!token) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const session = verifySession(token);
  if (!session) {
    return NextResponse.json({ error: "Invalid session" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { scheduleId } = body;

    const schedule = await db.schedule.findFirst({
      where: { id: scheduleId, accountId: session.accountId },
      include: { account: true },
    });

    if (!schedule) {
      return NextResponse.json({ error: "Schedule not found" }, { status: 404 });
    }

    const ig = new InstagramService(schedule.account.accessToken);

    // Create media container
    const containerRes = await ig.client.post(
      `/${schedule.account.instagramId}/media`,
      {
        video_url: schedule.videoUrl,
        caption: schedule.caption || "",
        media_type: "REELS",
      }
    );
    const creationId = containerRes.data.id;

    // Publish
    await ig.publishContainer(creationId);

    await db.schedule.update({
      where: { id: schedule.id },
      data: {
        status: "published",
        publishedAt: new Date(),
        errorMessage: null,
      },
    });

    return NextResponse.json({ ok: true, message: "Published successfully" });
  } catch (err: any) {
    console.error("Manual publish error:", err);
    const message = err.response?.data?.error?.message || err.message;
    return NextResponse.json({ error: message }, { status: 500 });
  }
}