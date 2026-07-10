import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2023-10-16",
});

export async function POST(req: NextRequest) {
  const { businessId, credits } = await req.json();

  if (!businessId || !credits) {
    return NextResponse.json({ error: "Missing businessId or credits" }, { status: 400 });
  }

  const unitAmount = credits === 50 ? 2000 : credits === 200 ? 5000 : 10000;

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: "usd",
          product_data: { name: `${credits} Credits` },
          unit_amount: unitAmount,
        },
        quantity: 1,
      },
    ],
    metadata: {
      user_id: businessId,
      credits: String(credits),
    },
    success_url: `${req.headers.get("origin") || process.env.NEXT_PUBLIC_BASE_URL}/dashboard?refill=ok`,
    cancel_url: `${req.headers.get("origin") || process.env.NEXT_PUBLIC_BASE_URL}/dashboard`,
  });

  return NextResponse.json({ url: session.url });
}
