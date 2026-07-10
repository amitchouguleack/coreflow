import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/supabase";
import { getStripe } from "@/lib/stripe";

export async function POST(req: NextRequest) {
  const { userId } = auth();
  if (!userId) return NextResponse.redirect(new URL("/", req.url));

  const supabase = getDb();
  const { data: account } = await supabase
    .from("accounts")
    .select("stripe_customer_id")
    .eq("id", userId)
    .single();

  if (!account?.stripe_customer_id) {
    return NextResponse.redirect(new URL("/app", req.url));
  }

  const stripe = getStripe();
  const session = await stripe.billingPortal.sessions.create({
    customer: account.stripe_customer_id,
    return_url: `${process.env.NEXT_PUBLIC_BASE_URL}/app`,
  });

  return NextResponse.redirect(session.url);
}
