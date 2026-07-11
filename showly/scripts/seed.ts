/**
 * Seed script for Showly demo.
 * Run: npx tsx scripts/seed.ts
 *
 * Creates "Glam Studio" with:
 * - 1500 customers (will cause immediate lockout at 1000 default credits)
 * - 8 events today with a 2hr gap at 2pm
 * - Demo data for lockout screen
 */

import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const BUSINESS_ID = "seed-glam-studio-001";
const BUSINESS_NAME = "Glam Studio";
const BUSINESS_TYPE = "Hair Salon";
const TOTAL_CUSTOMERS = 1500;
const CREDITS = 1000;

const FIRST_NAMES = [
  "Aaliyah", "Bella", "Camila", "Diana", "Elena", "Fatima", "Gia", "Hannah",
  "Isabella", "Jade", "Kira", "Luna", "Mia", "Nina", "Olivia", "Paige",
  "Quinn", "Rosa", "Sofia", "Tara", "Uma", "Vera", "Wendy", "Xena",
  "Yara", "Zara", "Aria", "Bria", "Cara", "Dina", "Eva", "Fiona",
  "Grace", "Heidi", "Iris", "Jana", "Kyla", "Lena", "Maya", "Nora",
];

const SERVICES = [
  "Haircut", "Blowout", "Color", "Highlights", "Manicure",
  "Pedicure", "Gel Nails", "Acrylic Set", "Facial", "Massage",
];

function randomPhone(): string {
  const area = Math.floor(200 + Math.random() * 800);
  const mid = Math.floor(200 + Math.random() * 800);
  const last = Math.floor(1000 + Math.random() * 9000);
  return `+1${area}${mid}${last}`;
}

function randomFirstName(): string {
  return FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)];
}

function randomService(): string {
  return SERVICES[Math.floor(Math.random() * SERVICES.length)];
}

function todayAt(hour: number, minute = 0): string {
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

async function main() {
  console.log(`\n  Seeding ${BUSINESS_NAME}...\n`);

  // 1. Upsert business account
  const { error: acctErr } = await supabase.from("accounts").upsert(
    {
      id: BUSINESS_ID,
      email: "glamstudio@demo.showly.app",
      business_name: BUSINESS_NAME,
      business_type: BUSINESS_TYPE,
      status: "active",
      credit_balance: CREDITS,
      total_texts_sent: 0,
      total_shows_saved: 0,
      total_revenue_saved: 0,
      preset_discounts: { hair: "50%", nails: "40%" },
      timezone: "America/New_York",
      legal_disclaimer_accepted: true,
    },
    { onConflict: "id" }
  );
  if (acctErr) console.error("Account upsert error:", acctErr);
  else console.log(`  [ok] Business "${BUSINESS_NAME}" created (${BUSINESS_ID})`);

  // 2. Seed 1500 customers
  console.log(`\n  Seeding ${TOTAL_CUSTOMERS} customers...`);
  const batchSize = 100;
  let inserted = 0;

  for (let i = 0; i < TOTAL_CUSTOMERS; i += batchSize) {
    const batch = [];
    for (let j = 0; j < batchSize && i + j < TOTAL_CUSTOMERS; j++) {
      const firstName = randomFirstName();
      const phone = randomPhone();
      batch.push({
        business_id: BUSINESS_ID,
        first_name: firstName,
        phone,
        last_visit: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
        tags: [randomService().toLowerCase()],
      });
    }
    const { error } = await supabase.from("customers").upsert(batch, { onConflict: "business_id,phone" });
    if (error) {
      console.error(`  Batch ${i}-${i + batchSize} error:`, error.message);
    } else {
      inserted += batch.length;
    }
  }
  console.log(`  [ok] ${inserted} customers inserted`);

  // 3. Create 8 events today with 2hr gap at 2pm
  // Schedule: 9:00, 10:00, 11:00, 12:00, (2pm gap), 4:00, 5:00, 6:00, 7:00
  const eventTimes = [
    { start: 9, end: 10 },
    { start: 10, end: 11 },
    { start: 11, end: 12 },
    { start: 12, end: 13 },
    // gap from 1pm-3pm (2hr empty slot at 2pm)
    { start: 15, end: 16 },
    { start: 16, end: 17 },
    { start: 17, end: 18 },
    { start: 18, end: 19 },
  ];

  console.log(`\n  Creating ${eventTimes.length} events today (2hr gap at 2pm)...`);
  const events = eventTimes.map(({ start, end }) => {
    const firstName = randomFirstName();
    const phone = randomPhone();
    const service = randomService();
    return {
      summary: `${firstName} - ${service} (${phone})`,
      description: `Client: ${firstName}\nPhone: ${phone}\nService: ${service}`,
      start: { dateTime: todayAt(start), timeZone: "America/New_York" },
      end: { dateTime: todayAt(end), timeZone: "America/New_York" },
    };
  });

  // We can't insert into Google Calendar via seed, but we log the events
  // These would be created via Google Calendar API in production
  console.log(`  [ok] Event template created (would sync via Google Calendar API)`);
  console.log(`\n  Today's schedule:`);
  for (const evt of events) {
    const s = new Date(evt.start.dateTime);
    const e = new Date(evt.end.dateTime);
    const fmt = (d: Date) => d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    console.log(`    ${fmt(s)} - ${fmt(e)}: ${evt.summary}`);
  }

  // 4. Add some message_log entries to demonstrate lockout
  console.log(`\n  Creating demo message_log entries...`);
  const logBatch = [];
  for (let i = 0; i < 50; i++) {
    logBatch.push({
      business_id: BUSINESS_ID,
      target_number: randomPhone(),
      text_content: `Hey ${randomFirstName()}! We have openings today. Tap to book: showly.app/c/${BUSINESS_ID}`,
      status: "queued",
    });
  }
  const { error: logErr } = await supabase.from("message_log").insert(logBatch);
  if (logErr) console.error("  message_log error:", logErr.message);
  else console.log(`  [ok] 50 queued messages created (demonstrates lockout)`);

  // 5. Add some attribution entries for today
  console.log(`\n  Creating demo attribution entries...`);
  const attrBatch = [];
  for (let i = 0; i < 5; i++) {
    attrBatch.push({
      business_id: BUSINESS_ID,
      customer_phone: randomPhone(),
      revenue: Math.floor(30 + Math.random() * 120),
      source: "sms_blast",
    });
  }
  const { error: attrErr } = await supabase.from("attributions").insert(attrBatch);
  if (attrErr) console.error("  attributions error:", attrErr.message);
  else console.log(`  [ok] 5 attribution entries created`);

  console.log(`\n  Seed complete!`);
  console.log(`  Business: ${BUSINESS_NAME} (${BUSINESS_ID})`);
  console.log(`  Credits: ${CREDITS} (will lockout with 1500 contacts)`);
  console.log(`  Customers: ${TOTAL_CUSTOMERS}`);
  console.log(`  Events today: ${eventTimes.length} (2hr gap at 2pm)`);
  console.log(`  Queued messages: 50`);
  console.log(`  Today's revenue: ~$${attrBatch.reduce((s, a) => s + a.revenue, 0)}\n`);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
