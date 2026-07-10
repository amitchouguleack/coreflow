import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/supabase";
import { getTwilio } from "@/lib/twilio";
import { CONFIG } from "@/app/config";
import { extractAndCleanPhone } from "@/app/utils/phoneExtractor";
import { hasCredit, deductCredit, isOptedOut } from "@/lib/guard";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const supabase = getDb();
  const { data: accounts } = await supabase
    .from("accounts")
    .select("*")
    .in("status", ["trial", "active"]);

  if (!accounts) return NextResponse.json({ ok: true, processed: 0 });

  let totalBlasted = 0;

  for (const account of accounts) {
    try {
      if (!account.google_refresh_token) continue;

      const credit = await hasCredit(account.id);
      if (!credit.ok) {
        console.log(`Skipping morning blast for ${account.id}: out of credits`);
        continue;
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
      if (!accessToken) continue;

      const now = new Date();
      const past30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      const eventsRes = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${past30.toISOString()}&timeMax=${now.toISOString()}&singleEvents=true&orderBy=startTime`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );

      const eventsData = await eventsRes.json();
      const events = eventsData.items || [];
      const optedOut: string[] = account.opted_out_numbers || [];
      const phoneSet = new Set<string>();

      for (const event of events) {
        const result = extractAndCleanPhone(event.summary || "", event.description || "");
        if (result && !optedOut.includes(result.phone)) {
          phoneSet.add(result.phone);
        }
      }

      const uniquePhones = Array.from(phoneSet).slice(0, 20);
      const twilio = getTwilio();
      let blasted = 0;

      for (const phone of uniquePhones) {
        try {
          if (await isOptedOut(account.id, phone)) continue;
          if (!(await deductCredit(account.id))) continue;

          const prompt = `Hey! ${account.business_name || "We"} have openings today. Check your messages or book now! -Showly`;

          await twilio.messages.create({
            body: `${prompt}\n\n${CONFIG.LEGAL_FOOTER.replace("{business}", account.business_name || "our business")}`,
            from: account.twilio_phone,
            to: phone,
          });

          blasted++;
        } catch {
          continue;
        }
      }

      if (blasted > 0) {
        await supabase
          .from("accounts")
          .update({ total_texts_sent: (account.total_texts_sent || 0) + blasted })
          .eq("id", account.id);
      }

      totalBlasted += blasted;
    } catch (err) {
      console.error(`Morning blast failed for ${account.id}:`, err);
    }
  }

  return NextResponse.json({ ok: true, blasted: totalBlasted });
}
