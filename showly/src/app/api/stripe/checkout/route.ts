import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getStripe } from "@/lib/stripe";
import { CONFIG } from "@/app/config";

export async function POST(req: NextRequest) {
  const { userId } = auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const stripe = getStripe();
  const origin = req.headers.get("origin") || process.env.NEXT_PUBLIC_BASE_URL;

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: "usd",
          product_data: { name: `${CONFIG.CREDITS_PER_PURCHASE} Credits` },
          unit_amount: CONFIG.PRICE * 100,
        },
        quantity: 1,
      },
    ],
    metadata: {
      user_id: userId,
      credits: String(CONFIG.CREDITS_PER_PURCHASE),
    },
    success_url: `${origin}/dashboard?refill=ok`,
    cancel_url: `${origin}/dashboard`,
  });

  return NextResponse.json({ url: session.url });
}
