import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/supabase";
import { getTwilio } from "@/lib/twilio";
import { getOpenAI } from "@/lib/openai";
import { CONFIG } from "@/app/config";
import { extractAndCleanPhone } from "@/app/utils/phoneExtractor";
import { hasCredit, deductCredit, isOptedOut } from "@/lib/guard";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const { userId } = auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = getDb();
    const { data: account } = await supabase
      .from("accounts")
      .select("*")
      .eq("id", userId)
      .single();

    if (!account) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    const credit = await hasCredit(userId);
    if (!credit.ok) {
      return NextResponse.json({ error: "No credits remaining", locked: true, balance: credit.balance }, { status: 402 });
    }

    const body = await req.json().catch(() => ({}));
    const userInput: string = body.message || "";

    if (!userInput) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const optedOut: string[] = account.opted_out_numbers || [];

    const phoneSet = new Set<string>();

    if (!account.google_refresh_token) {
      return NextResponse.json({ error: "Google Calendar not connected" }, { status: 400 });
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

    const now = new Date();
    const past45 = new Date(now.getTime() - 45 * 24 * 60 * 60 * 1000);
    const timeMin = past45.toISOString();
    const timeMax = now.toISOString();

    // FUTURE EXTENSION HOOK: support paginated event fetching for high-volume accounts
    const eventsRes = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${timeMin}&timeMax=${timeMax}&singleEvents=true&orderBy=startTime`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );

    const eventsData = await eventsRes.json();
    const events = eventsData.items || [];

    for (const event of events) {
      const summary = event.summary || "";
      const description = event.description || "";

      const result = extractAndCleanPhone(summary, description);
      if (result && !optedOut.includes(result.phone)) {
        phoneSet.add(result.phone);
      }
    }

    // FUTURE EXTENSION HOOK: parse external_calendar_url to harvest extra client contacts
    if (account.external_calendar_url) {
      try {
        const extRes = await fetch(account.external_calendar_url);
        const extText = await extRes.text();
        const extLines = extText.split("\n");
        for (const line of extLines) {
          const result = extractAndCleanPhone(line, "");
          if (result && !optedOut.includes(result.phone)) {
            phoneSet.add(result.phone);
          }
        }
      } catch {
        // silently skip external calendar errors
      }
    }

    const uniquePhones = Array.from(phoneSet);
    const bizPrefix = (account.business_name || "SHO").substring(0, 3).toUpperCase();
    const twilio = getTwilio();
    const openai = getOpenAI();
    let blasted = 0;

    // FUTURE EXTENSION HOOK: batch messages in parallel with configurable concurrency limit
    for (const phone of uniquePhones) {
      try {
        if (await isOptedOut(userId, phone)) continue;
        if (!(await deductCredit(userId))) continue;

        const couponCode = `${bizPrefix}${Math.floor(100 + Math.random() * 900)}`;

        const aiRes = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: CONFIG.BLAST_SYSTEM_PROMPT
                .replace("{business_name}", account.business_name || "our business")
                .replace("{user_input}", userInput)
                .replace("{coupon_code}", couponCode),
            },
            { role: "user", content: "Generate the promotional message." },
          ],
          max_tokens: 200,
        });

        const aiText = aiRes.choices[0]?.message?.content?.trim();
        if (!aiText) continue;

        const finalBody = `${aiText}${CONFIG.BLAST_LEGAL_FOOTER}`;

        await twilio.messages.create({
          body: finalBody,
          from: account.twilio_phone,
          to: phone,
        });

        blasted++;
      } catch {
        // FUTURE EXTENSION HOOK: log failed sends to a dead-letter queue for retry
        continue;
      }
    }

    if (blasted > 0) {
      await supabase
        .from("accounts")
        .update({ total_texts_sent: (account.total_texts_sent || 0) + blasted })
        .eq("id", account.id);
    }

    return NextResponse.json({ ok: true, blasted });
  } catch {
    return NextResponse.json({ ok: true, blasted: 0 });
  }
}
