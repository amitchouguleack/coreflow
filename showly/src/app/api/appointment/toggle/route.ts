import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/supabase";

const VALID_TAGS = ["[ARRIVED]", "[CANCELED]", "[OPEN]"] as const;

export async function POST(req: NextRequest) {
  const { userId } = auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { eventId, tag } = await req.json().catch(() => ({}));
  if (!eventId || !VALID_TAGS.includes(tag)) {
    return NextResponse.json({ error: "Invalid eventId or tag" }, { status: 400 });
  }

  const supabase = getDb();
  const { data: account } = await supabase
    .from("accounts")
    .select("google_refresh_token")
    .eq("id", userId)
    .single();

  if (!account?.google_refresh_token) {
    return NextResponse.json({ error: "Calendar not connected" }, { status: 400 });
  }

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      refresh_token: account.google_refresh_token,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      grant_type: "refresh_token",
    }),
  });

  const tokenData = await tokenRes.json();
  const accessToken = tokenData.access_token;
  if (!accessToken) {
    return NextResponse.json({ error: "Failed to refresh Google token" }, { status: 500 });
  }

  const eventsRes = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  if (!eventsRes.ok) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  const event = await eventsRes.json();
  const summary = event.summary || "";
  const cleanSummary = summary.replace(/^\[?(CONFIRMED|CANCELED|ARRIVED)\]?\s*/i, "").trim();
  const newSummary = tag === "[OPEN]" ? cleanSummary : `${tag} ${cleanSummary}`;

  await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ summary: newSummary }),
    }
  );

  return NextResponse.json({ ok: true, summary: newSummary });
}
