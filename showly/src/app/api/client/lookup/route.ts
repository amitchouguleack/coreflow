import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  const businessId = req.nextUrl.searchParams.get("id");
  if (!businessId) {
    return NextResponse.json({ error: "Missing business id" }, { status: 400 });
  }

  const supabase = getDb();
  const { data } = await supabase
    .from("accounts")
    .select("id, business_name")
    .eq("id", businessId)
    .single();

  if (!data) {
    return NextResponse.json({ error: "Business not found" }, { status: 404 });
  }

  return NextResponse.json({ business: data });
}
