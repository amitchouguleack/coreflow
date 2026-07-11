import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const { businessId, cid, phone } = await req.json().catch(() => ({}));
  if (!businessId) {
    return NextResponse.json({ error: "Missing businessId" }, { status: 400 });
  }

  const supabase = getDb();
  let lookupPhone = phone;

  if (cid && !phone) {
    const { data: customer } = await supabase
      .from("customers")
      .select("phone")
      .eq("id", cid)
      .eq("business_id", businessId)
      .single();
    if (customer) lookupPhone = customer.phone;
  }

  if (!lookupPhone) {
    return NextResponse.json({ error: "Phone not found" }, { status: 404 });
  }

  await supabase.from("blacklist").upsert(
    { business_id: businessId, phone: lookupPhone },
    { onConflict: "business_id,phone" }
  );

  const { data: account } = await supabase
    .from("accounts")
    .select("opted_out_numbers")
    .eq("id", businessId)
    .single();

  const optedOut: string[] = account?.opted_out_numbers || [];
  if (!optedOut.includes(lookupPhone)) {
    await supabase
      .from("accounts")
      .update({ opted_out_numbers: [...optedOut, lookupPhone] })
      .eq("id", businessId);
  }

  return NextResponse.json({ ok: true, message: "You've been removed." });
}
