import { getDb } from "./supabase";
import { isOptedOut } from "./guard";
import { appendMockSms } from "./mock-sms";

export async function sendSms(
  accountId: string,
  twilioPhone: string,
  to: string,
  body: string,
  type: "blast" | "reminder" | "lockdown" | "checkin_link" = "blast",
  customerName?: string
): Promise<boolean> {
  if (await isOptedOut(accountId, to)) return false;

  const isMock = process.env.MOCK_TWILIO === "true";

  if (isMock) {
    appendMockSms({
      to,
      from: twilioPhone || "+1555MOCK000",
      body,
      type,
      businessId: accountId,
      customerName,
    });
    return true;
  }

  const { getTwilio } = await import("./twilio");
  const twilio = getTwilio();
  try {
    await twilio.messages.create({ body, from: twilioPhone, to });
    return true;
  } catch {
    return false;
  }
}

export async function incrementTextsSent(accountId: string, count: number) {
  const supabase = getDb();
  const { data } = await supabase
    .from("accounts")
    .select("total_texts_sent")
    .eq("id", accountId)
    .single();
  await supabase
    .from("accounts")
    .update({ total_texts_sent: (data?.total_texts_sent ?? 0) + count })
    .eq("id", accountId);
}
