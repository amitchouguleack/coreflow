/**
 * ═══════════════════════════════════════════════════════════
 * GUARD — Credit & TCPA Compliance Checks
 * ═══════════════════════════════════════════════════════════
 *
 * Before sending ANY message, call these functions:
 * 1. isOptedOut() — checks both opted_out_numbers AND blacklist table
 * 2. hasCredit() — checks if account has remaining credits
 * 3. deductCredit() — decrements credit by 1
 *
 * TCPA COMPLIANCE: The blacklist table is the source of truth.
 * Once a number is blacklisted, it can NEVER be messaged again.
 */

import { getDb } from "./supabase";

/**
 * Check if a phone number is opted out or blacklisted.
 * Returns TRUE if the number should NOT receive messages.
 */
export async function isOptedOut(accountId: string, phone: string): Promise<boolean> {
  const supabase = getDb();

  // Check account-level opt-out list
  const { data: account } = await supabase
    .from("accounts")
    .select("opted_out_numbers")
    .eq("id", accountId)
    .single();

  if (account?.opted_out_numbers?.includes(phone)) return true;

  // Check permanent blacklist table (TCPA requirement)
  const { data: blacklisted } = await supabase
    .from("blacklist")
    .select("id")
    .eq("business_id", accountId)
    .eq("phone", phone)
    .limit(1)
    .maybeSingle();

  return !!blacklisted;
}

/**
 * Check if account has credits remaining.
 * Returns { ok: true, balance: N } if credits available.
 */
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

/**
 * Deduct 1 credit from account.
 * Returns true if successful, false if insufficient balance.
 */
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
