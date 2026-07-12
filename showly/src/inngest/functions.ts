import { inngest } from "@/lib/inngest";
import { getDb } from "@/lib/supabase";
import { getOpenAI } from "@/lib/openai";
import { extractAndCleanPhone } from "@/app/utils/phoneExtractor";
import {
  refreshGoogleToken,
  getCalendarEvents,
  calculateEmptySlots,
  getTodayRange,
  getTomorrowRange,
  formatTime,
} from "@/lib/google";
import { sendSms, incrementTextsSent } from "@/lib/message";
import { deductCredit } from "@/lib/guard";
import { logFailure, alertDiscord } from "@/lib/monitoring";

export const dailyDealBlast = inngest.createFunction(
  {
    id: "daily-deal-blast",
    name: "8AM Daily Deal Blast",
    triggers: [{ cron: "0 8 * * *" }],
    onFailure: async ({ event, error }) => {
      logFailure(event.data.function_id, error, event);
      await alertDiscord(event.data.function_id, error, event);
    },
  },
  async ({ step }) => {
    const supabase = getDb();
    const { data: accounts } = await supabase
      .from("accounts")
      .select("*")
      .in("status", ["trial", "active"]);

    if (!accounts?.length) return { blasted: 0 };

    let totalBlasted = 0;

    for (const account of accounts) {
      if (!account.google_refresh_token || !account.twilio_phone) continue;

      const result = await step.run(`blast-${account.id}`, async () => {
        const accessToken = await refreshGoogleToken(account.google_refresh_token);
        if (!accessToken) return { blasted: 0 };

        const tz = (account as Record<string, unknown>).timezone as string || "America/New_York";
        const { start, end } = getTodayRange(tz);
        const dayStart = new Date(start);
        const dayEnd = new Date(end);

        const events = await getCalendarEvents(accessToken, start, end);
        const emptySlots = calculateEmptySlots(events, dayStart, dayEnd);
        if (emptySlots.length === 0) return { blasted: 0 };

        const openSlotCount = emptySlots.length;
        void emptySlots;

        const presetDiscounts = (account as Record<string, unknown>).preset_discounts as Record<string, string> | null;
        const discount = presetDiscounts
          ? Object.values(presetDiscounts)[0] || "20%"
          : "20%";

        const past30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const pastEvents = await getCalendarEvents(
          accessToken,
          past30.toISOString(),
          new Date().toISOString()
        );

        const phoneSet = new Set<string>();
        const phoneToName = new Map<string, string>();
        for (const evt of pastEvents) {
          const phoneResult = extractAndCleanPhone(evt.summary || "", evt.description || "");
          if (phoneResult) {
            phoneSet.add(phoneResult.phone);
            if (!phoneToName.has(phoneResult.phone)) {
              phoneToName.set(phoneResult.phone, phoneResult.name);
            }
          }
        }

        const uniquePhones = Array.from(phoneSet);
        if (uniquePhones.length === 0) return { blasted: 0 };

        const customerBatch = uniquePhones.map((phone) => ({
          business_id: account.id,
          first_name: phoneToName.get(phone) || null,
          phone,
          last_visit: new Date().toISOString(),
        }));
        await supabase
          .from("customers")
          .upsert(customerBatch, { onConflict: "business_id,phone" });

        const creditBalance = (account as Record<string, unknown>).credit_balance as number ?? 0;
        if (creditBalance < uniquePhones.length) {
          return {
            blasted: 0,
            locked: true,
            unsentCount: uniquePhones.length,
            creditBalance,
          };
        }

        const businessName = account.business_name || "our business";
        const checkinUrl = `${process.env.NEXT_PUBLIC_BASE_URL}/c/${account.id}`;
        const openai = getOpenAI();
        let blasted = 0;

        const smsFooter = " Reply STOP to opt out. Powered by Showly.";

        const aiRes = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: `You are a casual receptionist for ${businessName}. Write a short friendly text about ${openSlotCount} open slots today, offering ${discount} off. Include the link ${checkinUrl}. CRITICAL: The message body (before the link and legal footer) MUST be under 140 characters total. No quotes, no hashtags.`,
            },
            { role: "user", content: "Generate the deal blast SMS." },
          ],
          max_tokens: 100,
        });

        const aiText = aiRes.choices[0]?.message?.content?.trim();
        if (!aiText) return { blasted: 0 };

        const body = `${aiText}\n${smsFooter}`;

        for (const phone of uniquePhones) {
          if (await isOptedOutBlacklist(account.id, phone)) continue;

          const sent = await sendSms(account.id, account.twilio_phone, phone, body);
          if (sent) {
            blasted++;
            await deductCredit(account.id);
          }
        }

        if (blasted > 0) {
          await incrementTextsSent(account.id, blasted);
        }

        return { blasted };
      });

      totalBlasted += result.blasted ?? 0;
    }

    return { blasted: totalBlasted };
  }
);

export const nightBeforeLockdown = inngest.createFunction(
  {
    id: "night-before-lockdown",
    name: "6PM Night Before Lockdown",
    triggers: [{ cron: "0 18 * * *" }],
    onFailure: async ({ event, error }) => {
      logFailure(event.data.function_id, error, event);
      await alertDiscord(event.data.function_id, error, event);
    },
  },
  async ({ step }) => {
    const supabase = getDb();
    const { data: accounts } = await supabase
      .from("accounts")
      .select("*")
      .in("status", ["trial", "active"]);

    if (!accounts?.length) return { confirmed: 0 };

    let totalConfirmed = 0;

    for (const account of accounts) {
      if (!account.google_refresh_token || !account.twilio_phone) continue;

      const result = await step.run(`lockdown-${account.id}`, async () => {
        const accessToken = await refreshGoogleToken(account.google_refresh_token);
        if (!accessToken) return { confirmed: 0 };

        const tz = (account as Record<string, unknown>).timezone as string || "America/New_York";
        const { start, end } = getTomorrowRange(tz);
        const events = await getCalendarEvents(accessToken, start, end);
        if (events.length === 0) return { confirmed: 0 };

        const businessName = account.business_name || "our business";
        const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
        let confirmed = 0;

        const customerBatch: Array<{ business_id: string; first_name: string | null; phone: string; last_visit: string }> = [];

        for (const event of events) {
          const phoneResult = extractAndCleanPhone(event.summary || "", event.description || "");
          if (!phoneResult) continue;

          if (await isOptedOutBlacklist(account.id, phoneResult.phone)) continue;

          customerBatch.push({
            business_id: account.id,
            first_name: phoneResult.name,
            phone: phoneResult.phone,
            last_visit: new Date().toISOString(),
          });

          const startTime = event.start?.dateTime || event.start?.date || "";
          const timeFormatted = formatTime(startTime);
          const service = (event.summary || "").includes("-")
            ? (event.summary || "").split("-")[1]?.trim() || "appointment"
            : "appointment";

          const body = `Reminder: You're booked tomorrow at ${timeFormatted} for ${service} at ${businessName}. Tap below to confirm or reschedule.\n[Confirm] ${baseUrl}/confirm?e=${event.id}&b=${account.id}\n[Reschedule] ${baseUrl}/reschedule?e=${event.id}&b=${account.id}\nReply STOP to opt out. -Showly`;

          const sent = await sendSms(account.id, account.twilio_phone, phoneResult.phone, body);
          if (sent) {
            confirmed++;
            await deductCredit(account.id);
          }
        }

        if (customerBatch.length > 0) {
          await supabase
            .from("customers")
            .upsert(customerBatch, { onConflict: "business_id,phone" });
        }

        if (confirmed > 0) {
          await incrementTextsSent(account.id, confirmed);
        }

        return { confirmed };
      });

      totalConfirmed += result.confirmed ?? 0;
    }

    return { confirmed: totalConfirmed };
  }
);

export const hourlyReminder = inngest.createFunction(
  {
    id: "hourly-reminder",
    name: "1-Hour Before Reminder",
    triggers: [{ cron: "30 * * * *" }],
    onFailure: async ({ event, error }) => {
      logFailure(event.data.function_id, error, event);
      await alertDiscord(event.data.function_id, error, event);
    },
  },
  async ({ step }) => {
    const supabase = getDb();
    const { data: accounts } = await supabase
      .from("accounts")
      .select("*")
      .in("status", ["trial", "active"]);

    if (!accounts?.length) return { reminded: 0 };

    let totalReminded = 0;

    for (const account of accounts) {
      if (!account.google_refresh_token || !account.twilio_phone) continue;

      const eventsThisHour = await step.run(`check-${account.id}`, async () => {
        const accessToken = await refreshGoogleToken(account.google_refresh_token);
        if (!accessToken) return [];

        const now = new Date();
        const oneHourOut = new Date(now.getTime() + 60 * 60 * 1000);
        const twoHoursOut = new Date(now.getTime() + 2 * 60 * 60 * 1000);

        const events = await getCalendarEvents(
          accessToken,
          oneHourOut.toISOString(),
          twoHoursOut.toISOString()
        );

        return events.filter((e) => !e.summary?.startsWith("[REMIND]"));
      });

      for (const event of eventsThisHour) {
        await step.run(`remind-${account.id}-${event.id}`, async () => {
          const phoneResult = extractAndCleanPhone(event.summary || "", event.description || "");
          if (!phoneResult) return;
          if (await isOptedOutBlacklist(account.id, phoneResult.phone)) return;

          const accessToken = await refreshGoogleToken(account.google_refresh_token);
          if (!accessToken) return;

          const businessName = account.business_name || "our business";
          const checkinUrl = `${process.env.NEXT_PUBLIC_BASE_URL}/c/${account.id}`;

          const body = `See you in 1 hour at ${businessName}! Tap Check In when you arrive.\n[Check In] ${checkinUrl}\nReply STOP to opt out. -Showly`;

          const sent = await sendSms(account.id, account.twilio_phone, phoneResult.phone, body);
          if (sent) {
            const cleanSummary = (event.summary || "").replace(/^\[?(CONFIRMED|CANCELED|ARRIVED|REMIND)\]?\s*/i, "").trim();
            await fetch(
              `https://www.googleapis.com/calendar/v3/calendars/primary/events/${event.id}`,
              {
                method: "PATCH",
                headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
                body: JSON.stringify({ summary: `[REMIND] ${cleanSummary}` }),
              }
            );
            await incrementTextsSent(account.id, 1);
            await deductCredit(account.id);
            totalReminded++;
          }
        });
      }
    }

    return { reminded: totalReminded };
  }
);

async function isOptedOutBlacklist(businessId: string, phone: string): Promise<boolean> {
  const supabase = getDb();
  const { data } = await supabase
    .from("blacklist")
    .select("id")
    .eq("business_id", businessId)
    .eq("phone", phone)
    .limit(1)
    .maybeSingle();
  return !!data;
}
