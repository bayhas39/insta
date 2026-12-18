import { NextResponse } from "next/server";
import { getSessionCookie, verifySession } from "@/lib/auth";
import { db } from "@/lib/db";

import fs from "fs";
import path from "path";
import crypto from "crypto";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

export async function GET() {
  const token = await getSessionCookie();
  if (!token) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const session = verifySession(token);
  if (!session) {
    return NextResponse.json({ error: "Invalid session" }, { status: 401 });
  }

  const schedules = await db.schedule.findMany({
    where: { accountId: session.accountId },
    orderBy: { scheduledAt: "desc" },
  });

  return NextResponse.json(schedules);
}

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
    const formData = await request.formData();
    const file = formData.get("video") as File | null;
    const caption = formData.get("caption") as string;
    const scheduledAt = formData.get("scheduledAt") as string;

    if (!file) {
      return NextResponse.json({ error: "Video file is required" }, { status: 400 });
    }

    if (!scheduledAt) {
      return NextResponse.json({ error: "Scheduled date/time is required" }, { status: 400 });
    }

    // Save uploaded file
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const filename = `${crypto.randomUUID()}-${file.name}`;
    const filePath = path.join(UPLOAD_DIR, filename);
    fs.writeFileSync(filePath, buffer);

    // Public URL for Instagram Graph API (must be publicly accessible)
    // In production, host this on a CDN/S3. For dev, it's localhost which IG can't reach.
    const videoUrl = `${process.env.APP_BASE_URL}/uploads/${filename}`;

    const schedule = await db.schedule.create({
      data: {
        accountId: session.accountId,
        videoUrl,
        videoFilename: file.name,
        caption,
        scheduledAt: new Date(scheduledAt),
        status: "pending",
      },
    });

    return NextResponse.json(schedule, { status: 201 });
  } catch (err: any) {
    console.error("Create schedule error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to create schedule" },
      { status: 500 }
    );
  }
}