# Showly - Live Process Doc
Last updated: 2026-07-12 6:15 AM

---

## What Showly Does (In Plain English)

Showly is an automated receptionist for **any service business in the USA** — salons, barbershops, dentists, auto repair, pet grooming, massage, spas, legal offices, medical offices, and more.

**How it works:**
1. Business owner signs up and connects their Google Calendar (2 clicks)
2. Showly automatically texts their customers 3 times per day:
   - **8AM** — "Hey! We have open slots today, 20% off!" (sends to everyone)
   - **6PM** — "You're booked tomorrow at 2PM. Confirm or reschedule." (sends to next-day clients)
   - **Every hour during the day** — "See you in 1 hour! Tap to check in." (sends 1hr before appointments)
3. Customer taps the link, sees 2 big buttons: **Check In** or **Opt Out**
4. Calendar updates in real time — owner sees everything on their dashboard
5. When credits run out, dashboard locks and prompts to buy more ($30/1000 credits)

**Target market:** Any appointment-based business in the USA. Small barbershops to large medical spas.

**Who pays:** The business owner. $30 for 1000 texts. ~70% profit margin.

---

## What's Built and Working

### Core Product
- 3 automated SMS jobs (8AM blast, 6PM lockdown, hourly reminder)
- Google Calendar connection + OAuth flow
- Customer check-in page (mobile, no login, 2 big buttons)
- Confirm page (customer taps to confirm tomorrow's appointment)
- Reschedule page (customer taps to cancel/reschedule)
- Dashboard with stats, status toggle, credit balance
- Credit lockout screen (forces purchase when credits = 0)
- Stripe checkout ($30/1000 credits) + webhook
- TCPA compliance (STOP keyword interceptor, always returns 200)
- Privacy checkbox on onboarding

### Landing Page
- Hero: "Autopilot receptionist for any service business" + "Your clients no-show. You lose money."
- 3 Steps: Connect calendar → Showly texts for you → Clients check in
- 3 Texts A Day: 8AM deal blast, 6PM lockdown, hourly reminder
- Industries section: Hair Salons, Barbershops, Nail Salons, Massage & Spas, Dental Offices, Auto Repair, Pet Grooming, Medical/Med-Spas, Waxing Centers, Legal Offices, Any appointment business
- Proof: revenue numbers per industry
- Pricing: $30/1000 credits

### Dev/Demo Tools
- Mock SMS mode (zero-cost testing, no real texts sent)
- Dev dashboard at `/dev` (trigger blasts, simulate lockout)
- SMS log viewer at `/dev/sms-log`
- Sales demo at `/demo` (auto-animating lockout for recording)
- Seed script (Glam Studio with 1500 customers)

### Monitoring
- Discord webhook alerts when any function fails
- Structured JSON logging in Vercel function logs
- 16 unit tests for monitoring module

### Database (Supabase)
- accounts, customers, message_log, blacklist, attributions tables
- All migrations run successfully

---

## What Was Fixed This Session

6 critical bugs found and fixed that would have broken the product:

1. **Client lookup route was missing** — check-in page showed blank business name
2. **Confirm/reschedule pages didn't exist** — lockdown SMS links were 404ing
3. **Google Connect button went to wrong URL** — dashboard connect did nothing
4. **Credits were never deducted** — users got unlimited free texts
5. **No customer data saved** — customers table was empty, nothing synced from calendar
6. **AI generated unique text per contact** — 1000 contacts = 1000 OpenAI calls (slow + expensive)

Also added:
- Discord failure monitoring
- Google auth now throws with error details (was silently failing)
- Vitest test suite (16 tests, all passing)

---

## What Needs To Be Done (In Order)

### Step 1: Google OAuth Credentials
- You have CLIENT_ID and CLIENT_SECRET locally in `.env.local`
- Add both to Vercel: Dashboard → Showly → Settings → Environment Variables
- Make sure Production, Preview, and Development are all checked

### Step 2: Rotate Google Client Secret
- The secret was shared in chat — it's compromised
- Go to Google Cloud Console → APIs & Services → Credentials
- Edit your OAuth client → Create new client secret
- Update the new secret in both `.env.local` and Vercel

### Step 3: Deploy to Vercel
```bash
vercel --prod
```

### Step 4: Sign Up for Inngest
- Go to app.inngest.com
- Create account, link your GitHub repo
- Get your Signing Key and Event Key
- Add both to Vercel env vars:
  - `INNGEST_SIGNING_KEY` = your signing key
  - `INNGEST_EVENT_KEY` = your event key
- This is what runs your 3 daily SMS jobs. Without it, nothing fires.

### Step 5: Set Twilio Webhook
- Go to Twilio Console → Phone Numbers → your number
- Set the webhook URL to: `https://your-domain.vercel.app/api/twilio/webhook`
- This makes STOP/QUIT/CANCEL keywords work
- Without this, you're not TCPA compliant (legal risk)

### Step 6: Test End-to-End
1. Run `npm run seed` (populate demo data)
2. Run `npm run dev`
3. Go to `/dev` → trigger a blast → check `/dev/sms-log`
4. Go to `/c/seed-glam-studio-001` → tap Check In
5. Go to `/demo` → screen-record for sales pitch

### Step 7: Switch Stripe to Live Mode
- Your Stripe keys might be in test mode
- Go to Stripe Dashboard → Developers → API Keys
- Get your live keys, update in Vercel
- Create a live Stripe webhook pointing to `{your-domain}/api/stripe/webhook`

### Step 8: Go Live
- Point your custom domain to Vercel
- Update `NEXT_PUBLIC_BASE_URL` in Vercel to your production domain
- Start selling

---

## Environment Variables

| Variable | Where To Get It |
|---|---|
| `GOOGLE_CLIENT_ID` | Google Cloud Console → APIs & Services → Credentials |
| `GOOGLE_CLIENT_SECRET` | Same place (rotate if shared) |
| `INNGEST_SIGNING_KEY` | app.inngest.com → Settings |
| `INNGEST_EVENT_KEY` | app.inngest.com → Settings |
| `TWILIO_ACCOUNT_SID` | twilio.com → Console Dashboard |
| `TWILIO_AUTH_TOKEN` | Same place |
| `STRIPE_SECRET_KEY` | stripe.com → Developers → API Keys |
| `STRIPE_WEBHOOK_SECRET` | stripe.com → Developers → Webhooks |
| `OPENAI_API_KEY` | platform.openai.com → API Keys |
| `SUPABASE_URL` | supabase.com → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Same place (the secret key) |
| `NEXT_PUBLIC_BASE_URL` | Your production domain (e.g. https://showly.app) |
| `DISCORD_WEBHOOK_URL` | Discord → Server Settings → Integrations → Webhooks (optional) |

All of these need to be in Vercel Settings → Environment Variables.

---

## How To Test Locally

```bash
# 1. Seed demo data
npm run seed

# 2. Start dev server
npm run dev

# 3. Open these URLs:
#    /dev              → Testing dashboard
#    /dev/sms-log      → See mock SMS
#    /demo             → Sales demo recording
#    /c/seed-glam-studio-001  → Client check-in page
```

Mock mode is ON — no real SMS sent, $0 cost.

---

## Key Files

```
src/inngest/functions.ts    — The 3 SMS jobs (brain of the app)
src/lib/google.ts           — Google Calendar helpers
src/lib/monitoring.ts       — Discord alerts + logging
src/lib/message.ts          — SMS send
src/lib/guard.ts            — Credit + TCPA checks
src/app/c/[businessId]/page.tsx  — Client check-in page
src/app/api/twilio/webhook/route.ts — TCPA compliance
src/app/dashboard/page.tsx  — Owner dashboard
src/app/api/stripe/webhook/route.ts — Payments
scripts/seed.ts             — Demo data
```

---

## Commands

```bash
npm run dev          # Start dev server
npm run build        # Production build
npm run lint         # Check for errors
npm run test         # Run tests (16 passing)
npm run seed         # Populate demo data
vercel --prod        # Deploy to production
```
