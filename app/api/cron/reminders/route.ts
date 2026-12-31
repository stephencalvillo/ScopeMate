import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { sendDueReminders } from "@/lib/reminders/send-reminders";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Vercel sends CRON_SECRET with each scheduled run. Nobody else may call this. */
function isScheduledRun(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(request.headers.get("authorization") ?? "");
  return (
    expected.length === received.length && timingSafeEqual(expected, received)
  );
}

export async function GET(request: Request) {
  if (!isScheduledRun(request)) {
    return NextResponse.json({ error: "Not allowed." }, { status: 401 });
  }

  try {
    return NextResponse.json(await sendDueReminders());
  } catch (error) {
    console.error("Reminder run failed:", error);
    return NextResponse.json({ error: "Reminder run failed." }, { status: 500 });
  }
}
