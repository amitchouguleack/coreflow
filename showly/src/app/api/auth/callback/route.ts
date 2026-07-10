import { auth, clerkClient } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/supabase";
import { getStripe } from "@/lib/stripe";
import { getTwilio } from "@/lib/twilio";
import { CONFIG } from "@/app/config";

export async function GET(req: NextRequest) {
  try {
    const code = req.nextUrl.searchParams.get("code");
    const stateUserId = req.nextUrl.searchParams.get("state");

    const { userId } = auth();
    const clerkId = userId || stateUserId;
    if (!clerkId || !code) return NextResponse.redirect(new URL("/app", req.url));

    const client = await clerkClient();
    const user = await client.users.getUser(clerkId);
    const email = user.emailAddresses[0]?.emailAddress || "";

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: `${process.env.NEXT_PUBLIC_BASE_URL}/api/auth/callback`,
        grant_type: "authorization_code",
      }),
    });

    const tokens = await tokenRes.json();
    const refreshToken = tokens.refresh_token;

    if (!refreshToken) {
      console.error("No refresh_token returned from Google");
      return NextResponse.redirect(new URL("/app", req.url));
    }

    const supabase = getDb();
    const { data: existing } = await supabase
      .from("accounts")
      .select("id")
      .eq("id", clerkId)
      .single();

    let twilioPhone = "";
    try {
      const twilio = getTwilio();
      const nums = await twilio.availablePhoneNumbers("US").local.list({ limit: 1 });
      if (nums.length > 0) {
        const purchased = await twilio.incomingPhoneNumbers.create({
          phoneNumber: nums[0].phoneNumber,
        });
        twilioPhone = purchased.phoneNumber;
      }
    } catch (err) {
      console.error("Twilio phone purchase failed:", err);
    }

    let stripeCustomerId = "";
    let stripeSubId = "";
    try {
      const stripe = getStripe();
      const customer = await stripe.customers.create({
        email,
        metadata: { userId: clerkId },
      });
      stripeCustomerId = customer.id;

      const subscription = await stripe.subscriptions.create({
        customer: customer.id,
        items: [{ price: process.env.STRIPE_PRICE_ID! }],
        trial_period_days: CONFIG.TRIAL_DAYS,
        metadata: { userId: clerkId },
      });
      stripeSubId = subscription.id;
    } catch (err) {
      console.error("Stripe sub creation failed:", err);
    }

    if (existing) {
      await supabase
        .from("accounts")
        .update({
          email,
          google_refresh_token: refreshToken,
          twilio_phone: twilioPhone || undefined,
          stripe_customer_id: stripeCustomerId || undefined,
          stripe_subscription_id: stripeSubId || undefined,
          status: "trial",
        })
        .eq("id", clerkId);
    } else {
      await supabase.from("accounts").insert({
        id: clerkId,
        email,
        google_refresh_token: refreshToken,
        twilio_phone: twilioPhone || null,
        stripe_customer_id: stripeCustomerId || null,
        stripe_subscription_id: stripeSubId || null,
        status: "trial",
      });
    }

    return NextResponse.redirect(new URL("/app", req.url));
  } catch (err) {
    console.error("Auth callback error:", err);
    return NextResponse.redirect(new URL("/app", req.url));
  }
}
