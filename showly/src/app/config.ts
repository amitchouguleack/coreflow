/**
 * ═══════════════════════════════════════════════════════════
 * APP CONFIGURATION — Showly
 * ═══════════════════════════════════════════════════════════
 */

export const CONFIG = {
  APP_NAME: "Showly",
  PRICE: 30,
  CREDITS_PER_PURCHASE: 1000,

  // ─── INDUSTRIES ──────────────────────────────────────────
  INDUSTRIES: [
    "Barbershop", "Hair Salon", "Nail Salon", "Massage/Spa",
    "Waxing Center", "Dental Office", "Auto Repair", "Pet Grooming",
    "Legal", "Medical/Medi-Spa", "Other",
  ],

  // ─── AI MESSAGE PROMPTS (Human, Friendly, Local) ────────
  AI_SYSTEM_PROMPT: `You are Showly, a friendly assistant for {business_name} ({business_type}). Text {client_name} regarding their upcoming {service} at {time} tomorrow. Auto-detect the spoken language context of the input strings (e.g., Spanish or English) and output seamlessly in that exact language. Write it naturally, concisely, and tightly under 150 characters. End strictly with standard instructions matching: Reply Y=Confirm N=Cancel R=Reschedule or text ARRIVED when you get here!`,

  BLAST_SYSTEM_PROMPT: `You are Showly, the assistant for {business_name}. Generate a high-energy, personalized marketing text message to a past client presenting this exclusive offer: "{user_input}". Auto-detect language context from the input layout and match it. Explicitly instruct them to show this text message or reference code {coupon_code} during checkout. Keep the output under 140 characters.`,

  // ─── FALLBACK SMS (used when AI fails) ───────────────────
  FALLBACK_SMS: "Hi {name}! {business} here. Confirming {time} tomorrow. Reply Y/N/R to update us. Tap to check in: {checkin_url} -Showly",
  FIRST_TEXT_INTRO: "Hey {name}! {business} uses Showly to manage confirmations. Is {time} tomorrow still working for you? Tap to check in: {checkin_url}",

  // ─── TCPA LEGAL FOOTERS (Required by law) ───────────────
  LEGAL_FOOTER: "Reply STOP to quit. Msg by Showly for {business}",
  BLAST_LEGAL_FOOTER: " Reply STOP to opt out. Powered by Showly.",

  // ─── CREDIT SYSTEM ────────────────────────────────────────
  CREDITS_PER_SMS: 1,
  LOCKOUT_REDIRECT: "/dashboard/lockout",
} as const;
