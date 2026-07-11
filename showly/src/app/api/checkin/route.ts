import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/supabase";
import { refreshGoogleToken, getCalendarEvents, patchEventSummary } from "@/lib/google";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const { businessId, cid, phone } = await req.json().catch(() => ({}));
  if (!businessId) {
    return NextResponse.json({ error: "Missing businessId" }, { status: 400 });
  }
  if (!cid && !phone) {
    return NextResponse.json({ error: "Missing cid or phone" }, { status: 400 });
  }

  const supabase = getDb();
  const { data: account } = await supabase
    .from("accounts")
    .select("google_refresh_token, twilio_phone, business_name")
    .eq("id", businessId)
    .single();

  if (!account?.google_refresh_token) {
    return NextResponse.json({ error: "Calendar not connected" }, { status: 400 });
  }

  let lookupPhone = phone;

  if (cid && !phone) {
    const { data: customer } = await supabase
      .from("customers")
      .select("phone")
      .eq("id", cid)
      .eq("business_id", businessId)
      .single();

    if (customer) {
      lookupPhone = customer.phone;
    }
  }

  if (!lookupPhone) {
    return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  }

  const accessToken = await refreshGoogleToken(account.google_refresh_token);
  if (!accessToken) {
    return NextResponse.json({ error: "Auth failed" }, { status: 500 });
  }

  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(now);
  todayEnd.setHours(23, 59, 59, 999);

  const events = await getCalendarEvents(
    accessToken,
    todayStart.toISOString(),
    todayEnd.toISOString()
  );

  for (const event of events) {
    const desc = event.description || "";
    const summ = event.summary || "";
    if (desc.includes(lookupPhone) || summ.includes(lookupPhone)) {
      const cleanSummary = summ.replace(/^\[?(CONFIRMED|CANCELED|ARRIVED|REMIND)\]?\s*/i, "").trim();
      await patchEventSummary(accessToken, event.id, `[ARRIVED] ${cleanSummary}`);
      return NextResponse.json({ ok: true, message: "Checked in" });
    }
  }

  return NextResponse.json({ error: "No matching event found today" }, { status: 404 });
}
