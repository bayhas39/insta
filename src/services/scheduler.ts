import cron from "node-cron";
import type { ScheduledTask } from "node-cron";
import { db } from "@/lib/db";
import { InstagramService } from "./instagram";

let cronTask: ScheduledTask | null = null;

/**
 * Publish a single schedule via Instagram Graph API.
 * The video must be at a publicly accessible URL.
 */
async function publishSchedule(schedule: any, account: any) {
  const ig = new InstagramService(account.accessToken);

  try {
    // Step 1: Create media container (video upload via URL)
    const containerRes = await ig.client.post(
      `/${account.instagramId}/media`,
      {
        video_url: schedule.videoUrl,
        caption: schedule.caption || "",
        media_type: "REELS",
      }
    );
    const creationId = containerRes.data.id;

    // Step 2: Publish the container
    await ig.publishContainer(creationId);

    await db.schedule.update({
      where: { id: schedule.id },
      data: {
        status: "published",
        publishedAt: new Date(),
        errorMessage: null,
      },
    });
    console.log(`[Scheduler] Published schedule ${schedule.id}`);
  } catch (err: any) {
    const message = err.response?.data?.error?.message || err.message;
    const retryCount = (schedule.retryCount || 0) + 1;
    const maxRetries = schedule.maxRetries || 3;

    let newStatus = "failed";
    if (retryCount < maxRetries) {
      newStatus = "pending"; // retry later
    }

    await db.schedule.update({
      where: { id: schedule.id },
      data: {
        status: newStatus,
        retryCount,
        errorMessage: message,
      },
    });
    console.error(`[Scheduler] Failed schedule ${schedule.id}:`, message);
  }
}

/**
 * Run the due-schedules check. Called every minute by cron.
 */
export async function runDueSchedules() {
  const now = new Date();
  const due = await db.schedule.findMany({
    where: {
      status: "pending",
      scheduledAt: { lte: now },
    },
    include: { account: true },
  });

  for (const schedule of due) {
    await publishSchedule(schedule, schedule.account);
  }
}

/**
 * Start the cron scheduler (runs every minute).
 */
export function startScheduler() {
  if (cronTask) return;
  cronTask = cron.schedule("* * * * *", () => {
    runDueSchedules().catch(console.error);
  });
  cronTask.start();
  console.log("[Scheduler] Cron started - checking every minute");
}

/**
 * Stop the cron scheduler.
 */
export function stopScheduler() {
  if (cronTask) {
    cronTask.stop();
    cronTask = null;
    console.log("[Scheduler] Cron stopped");
  }
}