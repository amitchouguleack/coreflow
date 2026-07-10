import { NextRequest, NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { getDb } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature")!;

  let event;
  try {
    const stripe = getStripe();
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  const supabase = getDb();

  if (event.type === "customer.subscription.deleted") {
    const subscription = event.data.object as { metadata: { user_id?: string } };
    const userId = subscription.metadata?.user_id;

    if (userId) {
      await supabase
        .from("accounts")
        .update({ status: "canceled" })
        .eq("id", userId);
    }
  }

  if (event.type === "customer.subscription.updated") {
    const subscription = event.data.object as {
      metadata: { user_id?: string };
      status: string;
    };
    const userId = subscription.metadata?.user_id;

    if (userId && subscription.status === "active") {
      await supabase
        .from("accounts")
        .update({ status: "active" })
        .eq("id", userId);
    }
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as {
      metadata?: { user_id?: string; credits?: string };
      id: string;
      amount_total?: number;
    };
    const userId = session.metadata?.user_id;
    const credits = parseInt(session.metadata?.credits || "0", 10);
    const amount = session.amount_total ?? 0;

    if (userId && credits > 0) {
      const { data: account } = await supabase
        .from("accounts")
        .select("credit_balance")
        .eq("id", userId)
        .single();

      const currentBalance = account?.credit_balance ?? 0;

      await supabase
        .from("accounts")
        .update({ credit_balance: currentBalance + credits })
        .eq("id", userId);

      await supabase.from("credit_purchases").insert({
        user_id: userId,
        amount,
        credits,
        stripe_session_id: session.id,
      });
    }
  }

  return NextResponse.json({ received: true });
}
