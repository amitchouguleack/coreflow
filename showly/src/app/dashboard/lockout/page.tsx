import { auth } from "@clerk/nextjs/server";
import { getDb } from "@/lib/supabase";
import { redirect } from "next/navigation";
import { LockoutClient } from "./lockout-client";

export const dynamic = "force-dynamic";

export default async function LockoutPage() {
  const { userId } = auth();
  if (!userId) redirect("/sign-in");

  const supabase = getDb();
  const { data: account } = await supabase
    .from("accounts")
    .select("business_name, credit_balance")
    .eq("id", userId)
    .single();

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const { data: todayAttribution } = await supabase
    .from("attributions")
    .select("revenue")
    .eq("business_id", userId)
    .gte("created_at", todayStart.toISOString());

  const todayRevenue = (todayAttribution || []).reduce(
    (sum, row) => sum + ((row as Record<string, unknown>).revenue as number || 0),
    0
  );

  const { count: unsentCount } = await supabase
    .from("message_log")
    .select("id", { count: "exact", head: true })
    .eq("business_id", userId)
    .eq("status", "queued");

  return (
    <LockoutClient
      businessName={account?.business_name || "Your Business"}
      creditBalance={account?.credit_balance ?? 0}
      unsentCount={unsentCount ?? 0}
      todayRevenue={todayRevenue}
    />
  );
}
