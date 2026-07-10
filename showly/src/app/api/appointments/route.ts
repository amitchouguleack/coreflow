import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  const { userId } = auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getDb();
  const { data: account } = await supabase
    .from("accounts")
    .select("google_refresh_token")
    .eq("id", userId)
    .single();

  if (!account?.google_refresh_token) {
    return NextResponse.json({ appointments: [] });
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
    return NextResponse.json({ appointments: [] });
  }

  const today = new Date();
  const dateStr = today.toISOString().split("T")[0];

  const eventsRes = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${dateStr}T00:00:00Z&timeMax=${dateStr}T23:59:59Z&singleEvents=true&orderBy=startTime`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  const eventsData = await eventsRes.json();
  const events = (eventsData.items || []).map((e: { id: string; summary?: string; start?: { dateTime?: string }; description?: string }) => ({
    id: e.id,
    summary: e.summary || "",
    start: e.start?.dateTime || "",
    description: e.description || "",
  }));

  return NextResponse.json({ appointments: events });
}
