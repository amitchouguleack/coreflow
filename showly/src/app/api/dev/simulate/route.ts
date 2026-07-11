import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/supabase";
import { getMockSmsLog, appendMockSms, getMockSmsStats } from "@/lib/mock-sms";

export const dynamic = "force-dynamic";

const SEED_BUSINESS_ID = "seed-glam-studio-001";

export async function POST(req: NextRequest) {
  const { action } = await req.json().catch(() => ({}));

  if (action === "trigger-blast") {
    const supabase = getDb();

    const { data: account } = await supabase
      .from("accounts")
      .select("*")
      .eq("id", SEED_BUSINESS_ID)
      .single();

    if (!account) {
      return NextResponse.json({ error: "Run seed first: npm run seed" }, { status: 400 });
    }

    const { data: customers } = await supabase
      .from("customers")
      .select("phone, first_name")
      .eq("business_id", SEED_BUSINESS_ID);

    if (!customers?.length) {
      return NextResponse.json({ error: "No customers found. Run seed first." }, { status: 400 });
    }

    const creditBalance = (account as Record<string, unknown>).credit_balance as number ?? 0;
    if (creditBalance < customers.length) {
      return NextResponse.json({
        locked: true,
        unsentCount: customers.length,
        creditBalance,
        message: `Lockout! ${customers.length} contacts but only ${creditBalance} credits.`,
      });
    }

    const discount = ((account as Record<string, unknown>).preset_discounts as Record<string, string>)?.hair || "50%";
    const businessName = account.business_name || "Glam Studio";
    const checkinUrl = `${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/c/${SEED_BUSINESS_ID}`;
    const smsFooter = " Reply STOP to opt out. Powered by Showly.";

    let sent = 0;
    for (const customer of customers) {
      const body = `Hey ${customer.first_name}, we have 2 open slots today at ${businessName} and doing ${discount} off Haircut. Grab a coupon: ${checkinUrl}${smsFooter}`;

      appendMockSms({
        to: customer.phone,
        from: (account as Record<string, unknown>).twilio_phone as string || "+1555MOCK000",
        body,
        type: "blast",
        businessId: SEED_BUSINESS_ID,
        customerName: customer.first_name || undefined,
      });
      sent++;
    }

    await supabase
      .from("accounts")
      .update({ credit_balance: creditBalance - sent })
      .eq("id", SEED_BUSINESS_ID);

    return NextResponse.json({ ok: true, sent, creditBalance: creditBalance - sent });
  }

  if (action === "simulate-lockout") {
    const supabase = getDb();
    await supabase
      .from("accounts")
      .update({ credit_balance: 0 })
      .eq("id", SEED_BUSINESS_ID);
    return NextResponse.json({ ok: true });
  }

  if (action === "reset-credits") {
    const supabase = getDb();
    await supabase
      .from("accounts")
      .update({ credit_balance: 1000 })
      .eq("id", SEED_BUSINESS_ID);
    return NextResponse.json({ ok: true });
  }

  if (action === "trigger-lockdown") {
    const supabase = getDb();
    const { data: customers } = await supabase
      .from("customers")
      .select("phone, first_name")
      .eq("business_id", SEED_BUSINESS_ID)
      .limit(5);

    if (!customers?.length) {
      return NextResponse.json({ error: "No customers found" }, { status: 400 });
    }

    const businessName = "Glam Studio";
    const checkinUrl = `${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/c/${SEED_BUSINESS_ID}`;
    const smsFooter = " Reply STOP to opt out. Powered by Showly.";

    let sent = 0;
    for (const customer of customers) {
      const body = `Reminder: You're booked tomorrow at 2:00 PM for Haircut at ${businessName}. Tap to confirm or reschedule.\n[Confirm] ${checkinUrl}\n[Reschedule] ${checkinUrl}${smsFooter}`;

      appendMockSms({
        to: customer.phone,
        from: "+1555MOCK000",
        body,
        type: "lockdown",
        businessId: SEED_BUSINESS_ID,
        customerName: customer.first_name || undefined,
      });
      sent++;
    }

    return NextResponse.json({ ok: true, sent });
  }

  if (action === "trigger-reminder") {
    const supabase = getDb();
    const { data: customers } = await supabase
      .from("customers")
      .select("phone, first_name")
      .eq("business_id", SEED_BUSINESS_ID)
      .limit(3);

    if (!customers?.length) {
      return NextResponse.json({ error: "No customers found" }, { status: 400 });
    }

    const businessName = "Glam Studio";
    const checkinUrl = `${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/c/${SEED_BUSINESS_ID}`;
    const smsFooter = " Reply STOP to opt out. Powered by Showly.";

    let sent = 0;
    for (const customer of customers) {
      const body = `See you in 1 hour at ${businessName}! Tap Check In when you arrive.\n[Check In] ${checkinUrl}\nReply STOP to opt out. -Showly${smsFooter}`;

      appendMockSms({
        to: customer.phone,
        from: "+1555MOCK000",
        body,
        type: "reminder",
        businessId: SEED_BUSINESS_ID,
        customerName: customer.first_name || undefined,
      });
      sent++;
    }

    return NextResponse.json({ ok: true, sent });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

export async function GET() {
  const stats = getMockSmsStats();
  const log = getMockSmsLog();
  return NextResponse.json({ stats, smsCount: log.length });
}
