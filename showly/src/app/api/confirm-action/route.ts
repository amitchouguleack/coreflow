import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/supabase";
import { refreshGoogleToken, patchEventSummary, getCalendarEvents } from "@/lib/google";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const { eventId, businessId, action } = await req.json().catch(() => ({}));
  if (!eventId || !businessId || !action) {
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

  const accessToken = await refreshGoogleToken(account.google_refresh_token);
  if (!accessToken) {
    return NextResponse.json({ error: "Auth failed" }, { status: 500 });
  }

  const now = new Date();
  const rangeStart = new Date(now);
  rangeStart.setDate(rangeStart.getDate() - 1);
  rangeStart.setHours(0, 0, 0, 0);
  const rangeEnd = new Date(now);
  rangeEnd.setDate(rangeEnd.getDate() + 2);
  rangeEnd.setHours(23, 59, 59, 999);

  const events = await getCalendarEvents(accessToken, rangeStart.toISOString(), rangeEnd.toISOString());
  const event = events.find((e) => e.id === eventId);
  if (!event) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  const summary = event.summary || "";
  const cleanSummary = summary.replace(/^\[?(CONFIRMED|CANCELED|ARRIVED|REMIND)\]?\s*/i, "").trim();

  if (action === "confirm") {
    await patchEventSummary(accessToken, eventId, `[CONFIRMED] ${cleanSummary}`);
    const { data: acct } = await supabase
      .from("accounts")
      .select("total_shows_saved, total_revenue_saved")
      .eq("id", businessId)
      .single();
    await supabase
      .from("accounts")
      .update({
        total_shows_saved: (acct?.total_shows_saved || 0) + 1,
        total_revenue_saved: (acct?.total_revenue_saved || 0) + 50,
      })
      .eq("id", businessId);
    return NextResponse.json({ ok: true });
  }

  if (action === "reschedule") {
    await patchEventSummary(accessToken, eventId, `[CANCELED] ${cleanSummary}`);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
