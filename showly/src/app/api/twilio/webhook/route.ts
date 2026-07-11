import { NextRequest } from "next/server";
import { getDb } from "@/lib/supabase";
import { refreshGoogleToken, getCalendarEvents, patchEventSummary } from "@/lib/google";

export const dynamic = "force-dynamic";

const STOP_PATTERN = /STOP|QUIT|UNSUBSCRIBE|CANCEL|END/i;

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const from = (formData.get("From") as string || "").trim();
    const body = (formData.get("Body") as string || "").trim();
    const to = (formData.get("To") as string || "").trim();

    const respond = (message: string) =>
      new Response(
        `<Response>${message ? `<Message>${message}</Message>` : ""}</Response>`,
        { status: 200, headers: { "Content-Type": "text/xml" } }
      );

    if (!from || !body || !to) return respond("");

    const supabase = getDb();
    const { data: account } = await supabase
      .from("accounts")
      .select("*")
      .eq("twilio_phone", to)
      .single();

    if (!account) return respond("");

    if (STOP_PATTERN.test(body)) {
      await supabase.from("blacklist").upsert(
        { business_id: account.id, phone: from },
        { onConflict: "business_id,phone" }
      );

      const optedOut: string[] = account.opted_out_numbers || [];
      if (!optedOut.includes(from)) {
        await supabase
          .from("accounts")
          .update({ opted_out_numbers: [...optedOut, from] })
          .eq("id", account.id);
      }

      return respond("You are unsubscribed. You will not receive further messages from this business.");
    }

    if (!account.google_refresh_token) return respond("");

    const accessToken = await refreshGoogleToken(account.google_refresh_token);
    if (!accessToken) return respond("");

    const upperBody = body.toUpperCase();
    const isHere = /HERE|ARRIVED/i.test(upperBody);
    const isConfirm = /^(Y|YES|CONFIRM)\b/i.test(upperBody);
    const isCancel = /^(N|NO)\b/i.test(upperBody);

    const now = new Date();
    const rangeStart = isHere ? now : new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const rangeEnd = new Date(rangeStart);
    rangeEnd.setHours(23, 59, 59, 999);
    rangeStart.setHours(0, 0, 0, 0);

    const events = await getCalendarEvents(
      accessToken,
      rangeStart.toISOString(),
      rangeEnd.toISOString()
    );

    for (const event of events) {
      const desc = event.description || "";
      const summ = event.summary || "";
      if (desc.includes(from) || summ.includes(from)) {
        const cleanSummary = summ.replace(/^\[?(CONFIRMED|CANCELED|ARRIVED|REMIND)\]?\s*/i, "").trim();

        if (isHere) {
          await patchEventSummary(accessToken, event.id, `[ARRIVED] ${cleanSummary}`);
          return respond("You're checked in! Your stylist has been notified. See you inside!");
        }

        if (isConfirm) {
          await patchEventSummary(accessToken, event.id, `[CONFIRMED] ${cleanSummary}`);
          const { data: acct } = await supabase
            .from("accounts")
            .select("total_shows_saved, total_revenue_saved")
            .eq("id", account.id)
            .single();
          await supabase
            .from("accounts")
            .update({
              total_shows_saved: (acct?.total_shows_saved || 0) + 1,
              total_revenue_saved: (acct?.total_revenue_saved || 0) + 50,
            })
            .eq("id", account.id);
          return respond("");
        }

        if (isCancel) {
          await patchEventSummary(accessToken, event.id, `[CANCELED] ${cleanSummary}`);
          return respond("");
        }

        break;
      }
    }

    return respond("");
  } catch {
    return new Response(
      "<Response></Response>",
      { status: 200, headers: { "Content-Type": "text/xml" } }
    );
  }
}
