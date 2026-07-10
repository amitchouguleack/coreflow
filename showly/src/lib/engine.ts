import { getDb } from "./supabase";
import { getTwilio } from "./twilio";
import { getOpenAI } from "./openai";
import { CONFIG } from "@/app/config";
import { hasCredit, deductCredit, isOptedOut } from "./guard";

export async function processCalendars(userId: string) {
  const supabase = getDb();
  const twilio = getTwilio();
  const openai = getOpenAI();
  const results: { id: number; status: string; error?: string }[] = [];

  const { data: account } = await supabase
    .from("accounts")
    .select("twilio_phone, business_name, credit_balance")
    .eq("id", userId)
    .single();

  if (!account?.twilio_phone) {
    return { error: "Twilio phone not configured" };
  }

  const credit = await hasCredit(userId);
  if (!credit.ok) {
    return { error: "No credits remaining", locked: true, balance: credit.balance };
  }

  const { data: entries } = await supabase
    .from("calendars")
    .select("*")
    .eq("user_id", userId)
    .eq("processed", false)
    .order("created_at", { ascending: true });

  if (!entries || entries.length === 0) {
    return { ok: true, processed: 0, message: "No pending entries" };
  }

  for (const entry of entries) {
    try {
      // FUTURE EXTENSION HOOK: add AI content generation or personalization here
      const aiRes = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are Showly, an assistant for ${account.business_name || "a business"}. Convert the following message into a natural, friendly SMS under 140 characters.`,
          },
          { role: "user", content: entry.text_content || entry.name },
        ],
        max_tokens: 200,
      });

      const aiText = aiRes.choices[0]?.message?.content?.trim();
      if (!aiText) throw new Error("AI returned empty response");

      const isBlacklisted = await isOptedOut(userId, entry.target_number);
      if (isBlacklisted) {
        results.push({ id: entry.id, status: "skipped_opted_out" });
        continue;
      }

      const deducted = await deductCredit(userId);
      if (!deducted) {
        results.push({ id: entry.id, status: "skipped_no_credit" });
        continue;
      }

      await twilio.messages.create({
        body: `${aiText}${CONFIG.BLAST_LEGAL_FOOTER}`,
        from: account.twilio_phone,
        to: entry.target_number,
      });

      await supabase
        .from("calendars")
        .update({ processed: true })
        .eq("id", entry.id);

      // FUTURE EXTENSION HOOK: increment account-level counters here
      results.push({ id: entry.id, status: "sent" });
    } catch (e) {
      results.push({ id: entry.id, status: "failed", error: (e as Error).message });
    }
  }

  return { ok: true, processed: results.filter((r) => r.status === "sent").length, results };
}
