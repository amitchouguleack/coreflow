import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/supabase";
import { getTwilio } from "@/lib/twilio";
import { getOpenAI } from "@/lib/openai";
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

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dateStr = tomorrow.toISOString().split("T")[0];

  for (const account of accounts) {
    try {
      if (!account.google_refresh_token) continue;

      const credit = await hasCredit(account.id);
      if (!credit.ok) {
        console.log(`Skipping ${account.id}: out of credits (balance=${credit.balance})`);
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
      if (!accessToken) {
        console.error(`Token refresh failed for ${account.id}:`, tokenData);
        continue;
      }

      const eventsRes = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${dateStr}T00:00:00-04:00&timeMax=${dateStr}T23:59:59-04:00&singleEvents=true&orderBy=startTime`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );

      const eventsData = await eventsRes.json();
      const events = eventsData.items || [];

      const optedOut: string[] = account.opted_out_numbers || [];

      for (const event of events) {
        try {
          const summary = event.summary || "Appointment";
          const startTime = event.start?.dateTime || event.start?.date || "";
          const timeFormatted = formatTime(startTime);

          const result = extractAndCleanPhone(summary, event.description || "");

          if (!result) continue;

          if (optedOut.includes(result.phone)) continue;
          if (await isOptedOut(account.id, result.phone)) continue;

          const clientName = result.name;
          const service = summary.includes("-") ? summary.split("-")[1]?.trim() || "appointment" : "appointment";

          const checkinUrl = `${process.env.NEXT_PUBLIC_BASE_URL}/c/${account.id}`;
          const isFirstText = (account.total_texts_sent ?? 0) === 0;
          const prompt = isFirstText
            ? CONFIG.FIRST_TEXT_INTRO
            : CONFIG.FALLBACK_SMS;

          const smsBody = `${prompt
            .replace("{name}", clientName)
            .replace("{business}", account.business_name || "our business")
            .replace("{time}", timeFormatted)
            .replace("{checkin_url}", checkinUrl)}\n\n${CONFIG.LEGAL_FOOTER.replace("{business}", account.business_name || "our business")}`;

          // try AI-generated text
          try {
            const openai = getOpenAI();
            const aiRes = await openai.chat.completions.create({
              model: "gpt-4o-mini",
              messages: [
                {
                  role: "system",
                  content: CONFIG.AI_SYSTEM_PROMPT
                    .replace("{business_type}", account.business_type || "business")
                    .replace("{client_name}", clientName)
                    .replace("{service}", service)
                    .replace("{business_name}", account.business_name || "our business")
                    .replace("{time}", timeFormatted),
                },
                { role: "user", content: "Generate the text message." },
              ],
              max_tokens: 200,
            });

            const aiText = aiRes.choices[0]?.message?.content?.trim();
            if (aiText) {
              if (!(await deductCredit(account.id))) continue;
              const twilio = getTwilio();
              await twilio.messages.create({
                body: `${aiText}\n\n${CONFIG.LEGAL_FOOTER.replace("{business}", account.business_name || "our business")}`,
                from: account.twilio_phone,
                to: result.phone,
              });
            }
          } catch {
            if (!(await deductCredit(account.id))) continue;
            const twilio = getTwilio();
            await twilio.messages.create({
              body: smsBody,
              from: account.twilio_phone,
              to: result.phone,
            });
          }

          await supabase
            .from("accounts")
            .update({ total_texts_sent: (account.total_texts_sent ?? 0) + 1 })
            .eq("id", account.id);
        } catch (err) {
          console.error(`Event processing failed for ${account.id}:`, err);
        }
      }
    } catch (err) {
      console.error(`Account processing failed for ${account.id}:`, err);
    }
  }

  return NextResponse.json({ ok: true, processed: accounts.length });
}

function formatTime(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    return d.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    });
  } catch {
    return dateStr;
  }
}
