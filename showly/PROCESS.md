# Showly - Live Process Doc
Last updated: 2026-07-11 11:30 AM by OpenCode

## 1. What This Micro-SaaS Does
Showly connects to Google Calendar and runs a relentless 3-part daily SMS autopilot to fill empty slots, kill no-shows, and drive repeat visits. 8AM deal blast goes to ALL contacts with open slot count + discount from `preset_discounts`. 6PM night-before lockdown texts tomorrow's booked clients for confirmation with Confirm/Reschedule links. 1-hour-before reminder nabs day-of check-ins with Check In / Opt Out buttons. Credit system ($30/1000 credits = 70% margin) monetizes big clients while keeping small shops cheap. TCPA compliant with unconditional STOP interceptor that always returns 200.

**Stack:** Next.js 14 App Router + TypeScript + Tailwind + shadcn/ui + Supabase
**Auth:** Clerk with Google OAuth (calendar.readonly, calendar.events)
**DB:** Raw Supabase client (Postgres via Supabase)
**Jobs:** Inngest for exact-time crons
**SMS:** Twilio with webhook interceptors
**Payments:** Stripe for credit refills

---

## 2. Current Status
- [x] Local dev: working (needs Google OAuth env vars to test calendar flow)
- [x] Core features shipped: Inngest jobs, client page, TCPA webhook, lockout, dashboard, seed script
- [ ] Tests passing: no test suite yet
- [ ] Ready to sell: need Google OAuth env vars + Vercel deploy

### Core Features Shipped
- 3 hardcoded Inngest cron jobs (8AM blast, 6PM lockdown, hourly reminder)
- Client page `/c/[businessId]?cid=X` with 2 massive buttons (no login)
- `/api/checkin` - marks Google Calendar event as [ARRIVED]
- `/api/optout` - inserts phone to Blacklist table
- TCPA STOP webhook at `/api/twilio/webhook` - always returns 200
- Credit lockout screen with unsent count + today revenue + Stripe CTA
- Dashboard status toggle (OPEN → CONFIRMED → CANCELED → ARRIVED cycle)
- Privacy checkbox on onboarding blocks Google Connect until checked
- Seed script: "Glam Studio" with 1500 customers, 8 events, 2hr gap
- Stripe checkout ($30/1000 credits) + webhook for credit increment
- Google Calendar helpers (token refresh, events, patches, empty slot calc)

---

## 3. What We Did This Session

### Phase 1: Inngest + Core Business Logic
- 2026-07-11 10:20 AM: Installed inngest + tsx dependencies
- 2026-07-11 10:25 AM: Created Inngest client at src/lib/inngest.ts
- 2026-07-11 10:27 AM: Created Google Calendar helpers at src/lib/google.ts (refreshGoogleToken, getCalendarEvents, patchEventSummary, calculateEmptySlots, getTodayRange, getTomorrowRange, formatTime)
- 2026-07-11 10:28 AM: Created SMS send helper at src/lib/message.ts (sendSms with blacklist check, incrementTextsSent)
- 2026-07-11 10:30 AM: Built all 3 Inngest functions in src/inngest/functions.ts
  - daily-deal-blast (8AM cron): scans empty slots, AI generates SMS, checks credits, sends to ALL contacts
  - night-before-lockdown (6PM cron): texts tomorrow's booked clients
  - hourly-reminder (30min cron): sends reminder 60min before events, tags [REMIND]
- 2026-07-11 10:32 AM: Created Inngest serve endpoint at /api/inngest/route.ts

### Phase 2: Client-Facing Pages + TCPA
- 2026-07-11 10:33 AM: Built /api/checkin endpoint - finds next event today, marks [ARRIVED]
- 2026-07-11 10:33 AM: Built /api/optout endpoint - inserts to Blacklist + opted_out_numbers
- 2026-07-11 10:34 AM: Refactored client page /c/[businessId] with ?cid= param support + 2 massive buttons
- 2026-07-11 10:35 AM: Built TCPA STOP webhook at /api/twilio/webhook (regex STOP|QUIT|UNSUBSCRIBE|CANCEL|END, always 200)

### Phase 3: Dashboard + Monetization
- 2026-07-11 10:36 AM: Built lockout screen at /dashboard/lockout (server + client components)
- 2026-07-11 10:37 AM: Refactored status-toggle.tsx with cycling toggle (OPEN→CONFIRMED→CANCELED→ARRIVED)
- 2026-07-11 10:38 AM: Updated dashboard page with lockout data (unsentCount, todayRevenue from attributions)
- 2026-07-11 10:39 AM: Fixed connect-google-button redirect to /api/auth/callback
- 2026-07-11 10:40 AM: Wired privacy checkbox to onboarding (blocks Google Connect until checked)
- 2026-07-11 10:41 AM: Updated Stripe webhook for credit increment

### Phase 4: Seed + Migration + Config
- 2026-07-11 10:42 AM: Created seed script (scripts/seed.ts) - Glam Studio, 1500 customers, 8 events, 2hr gap
- 2026-07-11 10:43 AM: Created migration 008 for customers, message_log, attributions tables + preset_discounts column
- 2026-07-11 10:44 AM: Updated package.json with seed script, vercel.json cleared (Inngest handles scheduling now)
- 2026-07-11 10:45 AM: Fixed all TypeScript + ESLint errors - clean build

### Phase 5: Dead Code Cleanup
- 2026-07-11 10:51 AM: Removed dead code: old cron routes (/api/cron/*), growth-engine.ts, credit-guard.ts, profile-test.tsx
- 2026-07-11 10:52 AM: Removed dead API routes: /api/engine, /api/blast, /api/client/*
- 2026-07-11 10:53 AM: Removed dead components: notification-settings.tsx, suggestion-box.tsx, profile-card.tsx, opt-in-checkbox.tsx
- 2026-07-11 10:54 AM: Removed old /api/twilio/incoming route (replaced by /webhook)
- 2026-07-11 10:54 AM: Removed unused lib/supabase-server.ts
- 2026-07-11 10:55 AM: Inlined landing page CTA (was OptInCheckbox component)
- 2026-07-11 10:55 AM: Merged PROGRESS.md into PROCESS.md, deleted PROGRESS.md

### Phase 6: Mock Mode (Zero-Cost Testing)
- 2026-07-11 11:00 AM: Created src/lib/mock-sms.ts - JSON file-based SMS logger with click tracking
- 2026-07-11 11:01 AM: Modified src/lib/message.ts - checks MOCK_TWILIO env flag, logs to mock instead of Twilio
- 2026-07-11 11:02 AM: Created /api/dev/sms-log route - CRUD for mock SMS log
- 2026-07-11 11:03 AM: Created /api/dev/simulate route - trigger blast/lockdown/reminder, simulate lockout, reset credits
- 2026-07-11 11:04 AM: Built /dev/sms-log page - live SMS log with click simulation buttons
- 2026-07-11 11:05 AM: Built /dev page - testing dashboard with trigger buttons, lockout sim, revenue math
- 2026-07-11 11:06 AM: Built /demo page - sales script generator with auto-animating lockout screen
- 2026-07-11 11:07 AM: Added MOCK_TWILIO=true to .env.local
- 2026-07-11 11:08 AM: Updated middleware to skip auth for /dev and /demo routes
- 2026-07-11 11:09 AM: Added .mock/ to .gitignore, MOCK_TWILIO to .env.example
- 2026-07-11 11:10 AM: Fixed lint error, clean build verified
- 2026-07-11 11:15 AM: Added dotenv to package.json for seed script to load .env.local
- 2026-07-11 11:20 AM: Fixed seed.ts upsert conflict - was using onConflict:"id" (GENERATED IDENTITY), changed to onConflict:"business_id,phone"
- 2026-07-11 11:25 AM: First migration attempt failed - requesting_user_id() function didn't exist, RLS policies broke
- 2026-07-11 11:30 AM: Rewrote RUN_ALL_MIGRATIONS.sql as bare minimum - no RLS, no policies, no functions, no foreign keys. Just ALTER + CREATE TABLE. Migrated successfully in Supabase SQL Editor.

### Phase 7: Migration Complete - Ready for Seed
- All 5 tables now exist in Supabase: accounts (ALTERed), customers, message_log, blacklist, attributions
- MOCK_TWILIO=true set in .env.local
- Seed script fixed and ready: `npm run seed`
- Key lesson: Supabase new-style keys (sb_publishable_*/sb_secret_*) - only publishable key works for REST queries

---

## 4. What's Next To Hit Deadline
1. **Run `npm run seed`** — populates Glam Studio with 1500 customers, 8 events, 50 queued messages, 5 attributions
2. **Run `npm run dev`** — start dev server
3. **Go to `/dev`** — trigger blast, simulate lockout, verify ~$840 revenue counter works
4. **Go to `/dev/sms-log`** — verify mock SMS logged, click buttons to simulate engagement
5. **Go to `/demo`** — screen-record auto-animating lockout for sales pitch
6. **Run migration 008** on Supabase — DONE ✅ (customers, message_log, attributions, blacklist, preset_discounts)
7. **Deploy to Vercel + set env vars** — when ready to go live
8. **Connect Inngest** — sign up at app.inngest.com
9. **Set Twilio webhook URL** to `{BASE_URL}/api/twilio/webhook`
10. **Add test suite** - no tests exist yet
11. **Shorten SMS links** - currently full URLs, could hit 160 char limit

---

## 5. Known Bugs / Tech Debt
- SMS links not shortened - could hit 160 char limit with long URLs
- No Google API retry logic (3x retry needed per spec)
- `connect-google-button.tsx` points to `/api/auth/callback` but actual OAuth flow goes through `/api/setup` POST (intentional - setup saves business info first)
- No test suite yet
- Old `calendars` table in Supabase still exists but is unused (replaced by customers + message_log)

---

## 6. How To Add/Remove Features Safely
- All SMS logic lives in `src/inngest/functions.ts` - don't touch `/api/twilio/webhook`
- To disable a job: comment out in `src/inngest/functions.ts`, don't delete
- Credit check: before any Twilio.send, call guard functions from `src/lib/guard.ts`
- Blacklist check: use `isOptedOutBlacklist()` helper in functions.ts
- DB changes: create migration in `/supabase/migrations`, never edit tables directly
- Inngest serve endpoint: `/api/inngest/route.ts` - only edit to add new functions
- Client page: `/src/app/c/[businessId]/page.tsx` - no auth, mobile-first
- Dashboard: `/src/app/dashboard/page.tsx` - server component, auth required
- TCPA webhook: `/src/app/api/twilio/webhook/route.ts` - always return 200

---

## 7. Project File Structure (Current)
```
showly/
├── src/
│   ├── middleware.ts                        # Clerk auth middleware (skips /dev, /demo)
│   ├── inngest/
│   │   └── functions.ts                    # 3 Inngest jobs (blast, lockdown, reminder)
│   ├── lib/
│   │   ├── inngest.ts                      # Inngest client
│   │   ├── google.ts                       # Google Calendar helpers
│   │   ├── message.ts                      # SMS send + MOCK_TWILIO check
│   │   ├── mock-sms.ts                     # Mock SMS logger (JSON file-based)
│   │   ├── guard.ts                        # TCPA + credit checks
│   │   ├── supabase.ts                     # Supabase admin client
│   │   ├── stripe.ts                       # Stripe client
│   │   ├── openai.ts                       # OpenAI client
│   │   └── twilio.ts                       # Twilio client (only when MOCK_TWILIO=false)
│   ├── components/
│   │   ├── status-toggle.tsx               # Cycling status toggle
│   │   ├── credit-lockout.tsx              # Lockout overlay + modal
│   │   ├── connect-google-button.tsx       # Google OAuth button
│   │   └── stats-grid.tsx                  # 4-metric stats display
│   └── app/
│       ├── layout.tsx                      # Root layout (ClerkProvider)
│       ├── page.tsx                        # Landing page (marketing)
│       ├── globals.css                     # Tailwind + animations
│       ├── config.ts                       # App constants
│       ├── terms-modal.tsx                 # Terms & Conditions
│       ├── app/page.tsx                    # Post-auth setup page
│       ├── sign-in/[[...sign-in]]/page.tsx # Clerk sign-in
│       ├── sign-up/[[...sign-up]]/page.tsx # Clerk sign-up
│       ├── dashboard/
│       │   ├── page.tsx                    # Main dashboard
│       │   ├── lockout/page.tsx            # Full lockout screen (server)
│       │   ├── lockout/lockout-client.tsx  # Lockout client component
│       │   ├── actions.ts                  # Server actions
│       │   ├── form.tsx                    # SendTextForm
│       │   ├── engine-button.tsx           # Engine trigger
│       │   ├── credit-gauge.tsx            # Credit balance display
│       │   └── appointment-list.tsx        # Appointment list
│       ├── dev/
│       │   ├── page.tsx                    # Dev testing dashboard
│       │   └── sms-log/page.tsx            # Live SMS log viewer
│       ├── demo/
│       │   └── page.tsx                    # Sales demo (auto-animating lockout)
│       ├── c/[businessId]/page.tsx         # Client check-in/opt-out (no auth)
│       ├── utils/phoneExtractor.ts         # Phone extraction from calendar
│       └── api/
│           ├── inngest/route.ts            # Inngest serve endpoint
│           ├── checkin/route.ts            # Client check-in → [ARRIVED]
│           ├── optout/route.ts             # Client opt-out → Blacklist
│           ├── auth/callback/route.ts      # Google OAuth callback
│           ├── setup/route.ts              # Account setup + Google redirect
│           ├── appointments/route.ts       # Fetch today's appointments
│           ├── appointment/toggle/route.ts # Status toggle (syncs to Google Cal)
│           ├── stripe/
│           │   ├── checkout/route.ts       # Create Stripe Checkout ($30/1000)
│           │   ├── webhook/route.ts        # Stripe webhook handler
│           │   └── portal/route.ts         # Stripe Billing Portal
│           ├── twilio/
│           │   └── webhook/route.ts        # TCPA STOP interceptor
│           └── dev/
│               ├── sms-log/route.ts        # Mock SMS log CRUD
│               └── simulate/route.ts       # Dev simulation triggers
├── scripts/
│   └── seed.ts                             # Demo seed (Glam Studio, 1500 customers)
├── .mock/                                  # Mock SMS log data (gitignored)
│   └── sms-log.json
├── supabase/
│   ├── schema.sql                          # Base accounts table
│   ├── migration_002_add_tier_columns.sql  # Analytics columns
│   ├── migration_004_calendars.sql         # Calendars table (legacy)
│   ├── migration_005_profiles.sql          # Profiles table
│   ├── migration_006_credits.sql           # Credit system
│   ├── migration_007_blacklist.sql         # Blacklist table
│   └── migration_008_customers_messages.sql # customers + message_log + attributions
├── PROCESS.md                              # This file
├── .env.local                              # Environment variables
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── next.config.mjs
└── vercel.json                             # Empty (Inngest handles scheduling)
```

---

## 8. Environment Variables
| Variable | Status | Notes |
|---|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Set | |
| `CLERK_SECRET_KEY` | Set | |
| `NEXT_PUBLIC_SUPABASE_URL` | Set | |
| `SUPABASE_URL` | Set | |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Set | |
| `SUPABASE_SERVICE_ROLE_KEY` | Set | |
| `SUPABASE_JWT_SECRET` | Set | |
| `STRIPE_SECRET_KEY` | Set | |
| `STRIPE_WEBHOOK_SECRET` | Set | |
| `OPENAI_API_KEY` | Set | |
| `TWILIO_ACCOUNT_SID` | Set | |
| `TWILIO_AUTH_TOKEN` | Set | |
| `NEXT_PUBLIC_BASE_URL` | Set | localhost:3000 |
| `CRON_SECRET` | Set | Legacy, not needed with Inngest |
| `GOOGLE_CLIENT_ID` | **MISSING** | Needed for Google OAuth |
| `GOOGLE_CLIENT_SECRET` | **MISSING** | Needed for Google OAuth |
| `INNGEST_SIGNING_KEY` | **MISSING** | Needed for Inngest |
| `INNGEST_EVENT_KEY` | **MISSING** | Needed for Inngest |

---

## 9. Database Migrations Required
Run in order in Supabase SQL Editor:
1. `supabase/migration_007_blacklist.sql` - Blacklist table for TCPA
2. `supabase/migration_008_customers_messages.sql` - customers, message_log, attributions tables + preset_discounts column

---

## 10. Stripe CLI Commands Reference
```bash
stripe login
stripe listen --forward-to localhost:3000/api/stripe/webhook
stripe trigger checkout.session.completed
```

---

## 11. Quick Start When I Come Back
```bash
# Step 1: Seed demo data
npm run seed
# Step 2: Start dev server
npm run dev
# Step 3: Open these URLs:
#   /dev              → Testing dashboard (trigger blasts, simulate lockout)
#   /dev/sms-log      → Live SMS log (see all mock messages, click to simulate)
#   /demo             → Sales demo (auto-animating lockout screen for recording)
#   /c/seed-glam-studio-001  → Client check-in page (2 massive buttons)
# Mock mode is ON (MOCK_TWILIO=true) - no real SMS sent, $0 cost
# Supabase tables: accounts, customers, message_log, blacklist, attributions
# Last file edited: RUN_ALL_MIGRATIONS.sql
# Source files: 42 (36 core + 6 mock/dev/demo)
```
