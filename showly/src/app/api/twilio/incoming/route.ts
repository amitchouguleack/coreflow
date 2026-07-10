import { NextRequest } from "next/server";
import { getDb } from "@/lib/supabase";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const from = (formData.get("From") as string || "").trim();
    const body = (formData.get("Body") as string || "").trim();
    const to = (formData.get("To") as string || "").trim();

    if (!from || !body || !to) {
      return new Response("<Response></Response>", {
        status: 200,
        headers: { "Content-Type": "text/xml" },
      });
    }

    const supabase = getDb();
    const { data: account } = await supabase
      .from("accounts")
      .select("*")
      .eq("twilio_phone", to)
      .single();

    if (!account) {
      return new Response("<Response></Response>", {
        status: 200,
        headers: { "Content-Type": "text/xml" },
      });
    }

    await supabase
      .from("accounts")
      .update({ total_texts_sent: (account.total_texts_sent || 0) + 1 })
      .eq("id", account.id);

    const upperBody = body.toUpperCase();

    // FUTURE EXTENSION HOOK: add custom opt-out keywords per business here
    const optOutWords = ["STOP", "QUIT", "UNSUBSCRIBE", "CANCEL"];
    const isOptOut = optOutWords.some((w) => upperBody.includes(w));

    if (isOptOut) {
      if (!account.opted_out_numbers || !account.opted_out_numbers.includes(from)) {
        await supabase
          .from("accounts")
          .update({
            opted_out_numbers: [...(account.opted_out_numbers || []), from],
          })
          .eq("id", account.id);
      }
      return new Response("<Response></Response>", {
        status: 200,
        headers: { "Content-Type": "text/xml" },
      });
    }

    // FUTURE EXTENSION HOOK: add custom confirmation keywords here
    const confirmWords = ["Y", "YES", "CONFIRM"];
    const isConfirm = confirmWords.some((w) => upperBody === w || upperBody.startsWith(w + " "));

    // FUTURE EXTENSION HOOK: add custom cancellation keywords here
    const cancelWords = ["N", "NO"];
    const isCancel = cancelWords.some((w) => upperBody === w || upperBody.startsWith(w + " "));

    // FUTURE EXTENSION HOOK: add custom check-in keywords and languages here
    const hereWords = ["HERE", "ARRIVED", "ESTOY AQUI", "LLEGUE"];
    const isHere = hereWords.some((w) => upperBody.includes(w));

    if (!account.google_refresh_token) {
      return new Response("<Response></Response>", {
        status: 200,
        headers: { "Content-Type": "text/xml" },
      });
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
      return new Response("<Response></Response>", {
        status: 200,
        headers: { "Content-Type": "text/xml" },
      });
    }

    if (isHere) {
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
        if (desc.includes(from) || summ.includes(from)) {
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

      return new Response(
        `<Response><Message>You're checked in! Please make yourself comfortable, your stylist has been notified. Thanks for using Showly!</Message></Response>`,
        {
          status: 200,
          headers: { "Content-Type": "text/xml" },
        }
      );
    }

    if (isConfirm || isCancel) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const dateStr = tomorrow.toISOString().split("T")[0];

      const eventsRes = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${dateStr}T00:00:00Z&timeMax=${dateStr}T23:59:59Z&singleEvents=true&orderBy=startTime`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );

      const eventsData = await eventsRes.json();
      const events = eventsData.items || [];

      for (const event of events) {
        const desc = event.description || "";
        const summ = event.summary || "";
        if (desc.includes(from) || summ.includes(from)) {
          if (isConfirm) {
            const updatedSummary = `[CONFIRMED] ${summ.replace(/^\[?(CONFIRMED|CANCELED|ARRIVED)\]?\s*/i, "")}`;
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

            await supabase
              .from("accounts")
              .update({
                total_shows_saved: (account.total_shows_saved || 0) + 1,
                total_revenue_saved: (account.total_revenue_saved || 0) + 50,
              })
              .eq("id", account.id);
          } else {
            const updatedSummary = `[CANCELED] ${summ.replace(/^\[?(CONFIRMED|CANCELED|ARRIVED)\]?\s*/i, "")}`;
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
          }
          break;
        }
      }
    }

    return new Response("<Response></Response>", {
      status: 200,
      headers: { "Content-Type": "text/xml" },
    });
  } catch {
    return new Response("<Response></Response>", {
      status: 200,
      headers: { "Content-Type": "text/xml" },
    });
  }
}
