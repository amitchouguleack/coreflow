import { getDb } from "./supabase";

export async function isOptedOut(accountId: string, phone: string): Promise<boolean> {
  const supabase = getDb();
  const { data } = await supabase
    .from("accounts")
    .select("opted_out_numbers")
    .eq("id", accountId)
    .single();

  return data?.opted_out_numbers?.includes(phone) ?? false;
}

export async function hasCredit(accountId: string): Promise<{ ok: boolean; balance: number }> {
  const supabase = getDb();
  const { data } = await supabase
    .from("accounts")
    .select("credit_balance")
    .eq("id", accountId)
    .single();

  const balance = data?.credit_balance ?? 0;
  return { ok: balance > 0, balance };
}

export async function deductCredit(accountId: string): Promise<boolean> {
  const supabase = getDb();
  const { data } = await supabase
    .from("accounts")
    .select("credit_balance")
    .eq("id", accountId)
    .single();

  const balance = data?.credit_balance ?? 0;
  if (balance <= 0) return false;

  const { error } = await supabase
    .from("accounts")
    .update({ credit_balance: balance - 1 })
    .eq("id", accountId);

  return !error;
}
