export const CONFIG = {
  APP_NAME: "Showly",
  PRICE: 29,
  TRIAL_DAYS: 14,
  CRON_TIME: "0 18 * * *",
  INDUSTRIES: ["Barbershop", "Hair Salon", "Nail Salon", "Massage/Spa", "Waxing Center", "Dental Office", "Auto Repair", "Pet Grooming", "Legal", "Medical/Medi-Spa", "Other"],

  AI_SYSTEM_PROMPT: `You are Showly, a friendly assistant for {business_name} ({business_type}). Text {client_name} regarding their upcoming {service} at {time} tomorrow. Auto-detect the spoken language context of the input strings (e.g., Spanish or English) and output seamlessly in that exact language. Write it naturally, concisely, and tightly under 150 characters. End strictly with standard instructions matching: Reply Y=Confirm N=Cancel R=Reschedule or text ARRIVED when you get here!`,
  FALLBACK_SMS: "Hi {name}! {business} here. Confirming {time} tomorrow. Reply Y/N/R to update us. Tap to check in: {checkin_url} -Showly",
  LEGAL_FOOTER: "Reply STOP to quit. Msg by Showly for {business}",
  FIRST_TEXT_INTRO: "Hey {name}! {business} uses Showly 🤖 to manage confirmations. Is {time} tomorrow still working perfectly for you? Tap to check in: {checkin_url}",

  BLAST_SYSTEM_PROMPT: `You are Showly, the assistant for {business_name}. Generate a high-energy, personalized marketing text message to a past client presenting this exclusive offer: "{user_input}". Auto-detect language context from the input layout and match it (e.g. create Spanish copy if user text is in Spanish). Explicitly instruct them to show this text message or reference code {coupon_code} during checkout. Keep the output under 140 characters.`,
  BLAST_LEGAL_FOOTER: " Reply STOP to opt out. Powered by Showly."
};
