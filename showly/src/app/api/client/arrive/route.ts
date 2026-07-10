import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const { businessId, phone } = await req.json().catch(() => ({}));
  if (!businessId || !phone) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const supabase = getDb();
  const { data: account } = await supabase
    .from("accounts")
    .select("google_refresh_token")
    .eq("id", businessId)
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
    return NextResponse.json({ error: "Auth failed" }, { status: 500 });
  }

  const today = new Date();
  const dateStr = today.toISOString().split("T")[0];

  const eventsRes = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${dateStr}T00:00:00Z&timeMax=${dateStr}T23:59:59Z&singleEvents=true&orderBy=startTime`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  const eventsData = await eventsRes.json();
  const events = eventsData.items || [];

  for (const event of events) {
    const desc = event.description || "";
    const summ = event.summary || "";
    if (desc.includes(phone) || summ.includes(phone)) {
      const updatedSummary = `[ARRIVED] ${summ.replace(/^\[?(CONFIRMED|CANCELED|ARRIVED)\]?\s*/i, "")}`;
      await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events/${event.id}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ summary: updatedSummary }),
        }
      );
      break;
    }
  }

  return NextResponse.json({ ok: true });
}
