import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const { businessId, phone } = await req.json().catch(() => ({}));
  if (!businessId || !phone) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const supabase = getDb();
  const { data: account } = await supabase
    .from("accounts")
    .select("opted_out_numbers")
    .eq("id", businessId)
    .single();

  if (!account) {
    return NextResponse.json({ error: "Business not found" }, { status: 404 });
  }

  const optedOut = account.opted_out_numbers || [];
  if (!optedOut.includes(phone)) {
    await supabase
      .from("accounts")
      .update({ opted_out_numbers: [...optedOut, phone] })
      .eq("id", businessId);
  }

  return NextResponse.json({ ok: true });
}
