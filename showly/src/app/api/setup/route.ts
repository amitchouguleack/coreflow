import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/supabase";

const SCOPE = "https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.readonly";

export async function GET() {
  const { userId } = auth();
  if (!userId) return NextResponse.json({ account: null });

  const supabase = getDb();
  const { data } = await supabase
    .from("accounts")
    .select("*")
    .eq("id", userId)
    .single();

  return NextResponse.json({ account: data ?? null });
}

export async function POST(req: NextRequest) {
  const { userId } = auth();
  if (!userId) return NextResponse.redirect(new URL("/", req.url));

  const formData = await req.formData();
  const businessName = formData.get("business_name") as string;
  const businessType = formData.get("business_type") as string;
  const acceptedLegal = formData.get("legal_disclaimer") === "on";

  if (!acceptedLegal) {
    return NextResponse.redirect(new URL("/app?error=legal-disclaimer-required", req.url));
  }

  const supabase = getDb();
  const { data: existing } = await supabase
    .from("accounts")
    .select("id")
    .eq("id", userId)
    .single();

  if (!existing) {
    await supabase.from("accounts").insert({
      id: userId,
      email: "",
      business_name: businessName,
      business_type: businessType,
      legal_disclaimer_accepted: true,
    });
  } else {
    await supabase
      .from("accounts")
      .update({ business_name: businessName, business_type: businessType, legal_disclaimer_accepted: true })
      .eq("id", userId);
  }

  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: `${process.env.NEXT_PUBLIC_BASE_URL}/api/auth/callback`,
    response_type: "code",
    scope: SCOPE,
    access_type: "offline",
    prompt: "consent",
    state: userId,
  });

  return NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params}`
  );
}
