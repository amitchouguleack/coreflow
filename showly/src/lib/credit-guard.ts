import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } }
);

export async function canSendText(businessId: string): Promise<boolean> {
  const { data } = await supabase
    .from("profiles")
    .select("credit_balance")
    .eq("id", businessId)
    .single();

  return (data?.credit_balance ?? 0) > 0;
}
