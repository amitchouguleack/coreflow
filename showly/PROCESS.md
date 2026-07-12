# Showly - Live Process Doc
Last updated: 2026-07-12 6:00 AM by OpenCode

## 1. What This Micro-SaaS Does
Showly connects to Google Calendar and runs a relentless 3-part daily SMS autopilot to fill empty slots, kill no-shows, and drive repeat visits. 8AM deal blast goes to ALL contacts with open slot count + discount from `preset_discounts`. 6PM night-before lockdown texts tomorrow's booked clients for confirmation with Confirm/Reschedule links. 1-hour-before reminder nabs day-of check-ins with Check In / Opt Out buttons. Credit system ($30/1000 credits = 70% margin) monetizes big clients while keeping small shops cheap. TCPA compliant with unconditional STOP interceptor that always returns 200.

**Stack:** Next.js 14 App Router + TypeScript + Tailwind + shadcn/ui + Supabase
**Auth:** Clerk with Google OAuth (calendar.readonly, calendar.events)
**DB:** Raw Supabase client (Postgres via Supabase)
**Jobs:** Inngest for exact-time crons
**SMS:** Twilio with webhook interceptors
**Payments:** Stripe for credit refills
**Monitoring:** Discord webhook alerts on function failure

---

## 2. Current Status
- [x] Local dev: working
- [x] Core features shipped: Inngest jobs, client page, TCPA webhook, lockout, dashboard, seed script
- [x] Tests passing: 16/16 vitest tests for monitoring module
- [x] Bug fixes: 6 critical bugs found and fixed (see Phase 8)
- [x] Monitoring: Discord webhook alerts + structured logging
- [x] Google auth fix: refreshGoogleToken now throws with details instead of silent null
- [ ] Ready to sell: need Vercel deploy + env vars + Inngest signup

### Core Features Shipped
- 3 hardcoded Inngest cron jobs (8AM blast, 6PM lockdown, hourly reminder)
- Client page `/c/[businessId]?cid=X` with 2 massive buttons (no login)
- Confirm page `/confirm?e=eventId&b=businessId` — one-tap appointment confirmation
- Reschedule page `/reschedule?e=eventId&b=businessId` — one-tap cancel/reschedule
- `/api/checkin` - marks Google Calendar event as [ARRIVED]
- `/api/optout` - inserts phone to Blacklist table
- `/api/confirm-action` - handles confirm + reschedule actions from links
- `/api/client/lookup` - returns business name for client page
- TCPA STOP webhook at `/api/twilio/webhook` - always returns 200
- Credit lockout screen with unsent count + today revenue + Stripe CTA
- Dashboard status toggle (OPEN → CONFIRMED → CANCELED → ARRIVED cycle)
- Privacy checkbox on onboarding blocks Google Connect until checked
- Seed script: "Glam Studio" with 1500 customers, 8 events, 2hr gap
- Stripe checkout ($30/1000 credits) + webhook for credit increment
- Google Calendar helpers (token refresh, events, patches, empty slot calc)
- Customer sync: blast + lockdown jobs upsert customers from calendar events
- Credit deduction: every SMS sent deducts 1 credit via `deductCredit()`
- AI blast: generates message once, sends to all contacts (not per-contact)
- Discord failure alerts with structured embeds
- Structured JSON logging for all function failures
- Vitest test suite for monitoring module

---

## 3. What We Did This Session

### Phase 1-7: Initial Build (2026-07-11)
- Phases 1-7 completed as documented previously (Inngest, client pages, dashboard, seed, migrations, mock mode)

### Phase 8: Full Code Audit + Bug Fixes (2026-07-12)
Audit found 6 critical bugs that would have broken the product in production:

**Bug 1: Missing `/api/client/lookup` route**
- Client check-in page called `/api/client/lookup?id=${businessId}` to get business name
- Route was deleted in Phase 5 dead code cleanup
- Fix: Created `src/app/api/client/lookup/route.ts`

**Bug 2: Missing `/confirm` and `/reschedule` pages**
- 6PM lockdown SMS sent links to `/confirm?e=eventId` and `/reschedule?e=eventId`
- These pages never existed — customers clicking links got 404
- Fix: Created `src/app/confirm/page.tsx`, `src/app/reschedule/page.tsx`, `src/app/api/confirm-action/route.ts`
- Updated lockdown function to include business ID in URLs: `?e=eventId&b=businessId`

**Bug 3: Google Connect button wrong redirect**
- Dashboard's `connect-google-button.tsx` redirected to `/api/auth/callback`
- That's the OAuth callback endpoint (expects `?code=` param) — not the initiation endpoint
- Fix: Changed redirect to `/app` (the setup flow)

**Bug 4: Credits never deducted**
- `deductCredit()` existed in `guard.ts` but was never called anywhere
- Users got unlimited free texts once they had >0 credits
- Fix: Added `await deductCredit(account.id)` after every successful SMS in all 3 Inngest jobs

**Bug 5: No customer sync from Google Calendar**
- `customers` table existed but nothing populated it
- Fix: Blast job upserts from past 30 days of events; lockdown job upserts from tomorrow's events

**Bug 6: AI blast generated unique text per contact**
- 1000 contacts = 1000 OpenAI API calls (slow + $0.50+/day)
- Fix: Moved AI call outside the loop — generates once, sends same message to all

### Phase 9: Discord Monitoring + Google Auth Fix (2026-07-12)

**Monitoring module (`src/lib/monitoring.ts`):**
- `alertDiscord()` — posts rich embed to Discord on function failure
  - Logs warning once if `DISCORD_WEBHOOK_URL` missing (doesn't crash)
  - Wraps Discord call in try/catch (429 rate limits, network errors don't crash caller)
  - Accepts optional `fetchFn` param for testing
  - Embed includes: Job name, Function ID, Time (ET), Error message, Event data keys only (no PII), Stack trace (truncated to 1500 chars)
- `logFailure()` — structured JSON to `console.error` with function_id, job_name, error details
- `truncate()` — safe string slicing
- `resetDiscordWarning()` — test helper

**Google auth fix (`src/lib/google.ts`):**
- `refreshGoogleToken` now **throws** instead of returning null
- Checks `res.ok` before parsing — surfaces Google's actual error (invalid_client, token_expired, etc.)
- Validates `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` exist before calling Google
- Return type changed from `string | null` to `string`
- Root cause of 401: env vars missing in Vercel production, or refresh token revoked

**Wiring:**
- All 3 `onFailure` hooks call `logFailure()` then `alertDiscord()`
- Functions extracted to `src/lib/monitoring.ts` for testability

**Test suite (`src/lib/__tests__/monitoring.test.ts`):**
- 16 tests, all passing
- Tests: truncate (4), getEventDataKeys (3), logFailure (2), alertDiscord (7)
- Covers: no env var, warning only once, correct embed structure, 429 rate limit, network error, long message truncation, missing stack trace

**Files added/modified:**
- `src/lib/monitoring.ts` — NEW
- `src/lib/__tests__/monitoring.test.ts` — NEW
- `src/lib/google.ts` — refreshGoogleToken throws on error
- `src/inngest/functions.ts` — imports from monitoring, all 3 onFailure hooks updated
- `src/app/api/client/lookup/route.ts` — NEW
- `src/app/confirm/page.tsx` — NEW
- `src/app/reschedule/page.tsx` — NEW
- `src/app/api/confirm-action/route.ts` — NEW
- `src/components/connect-google-button.tsx` — fixed redirect
- `vitest.config.ts` — NEW
- `package.json` — added vitest, test scripts

---

## 4. What's Next To Hit Deadline

### Immediate (before deploy):
1. **Set Vercel env vars** — `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `INNGEST_SIGNING_KEY`, `INNGEST_EVENT_KEY`
2. **Deploy to Vercel** — `vercel --prod`
3. **Connect Inngest** — sign up at app.inngest.com, link project
4. **Set Twilio webhook URL** — `{your-domain}/api/twilio/webhook`

### Hardening (before charging money):
5. **Shorten SMS links** — long URLs blow past 160 char SMS limit
6. **Add Google API retry logic** — no retries on failures yet
7. **Rotate Google Client Secret** — was shared in chat, needs rotation in Google Cloud Console

### Nice to have (for growth):
8. Dashboard could show today's open slots / appointment list
9. Landing page could use more social proof (testimonials, screenshots)
10. Add free trial with 100 starter credits

---

## 5. Known Bugs / Tech Debt
- ~~SMS links not shortened~~ — still needs fixing, could hit 160 char limit
- No Google API retry logic (3x retry needed per spec)
- Old `calendars` table in Supabase still exists but is unused
- Google Client Secret was shared in chat — needs rotation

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
- Monitoring: `/src/lib/monitoring.ts` - alertDiscord + logFailure, tested in `__tests__/monitoring.test.ts`
- Google auth: `/src/lib/google.ts` - refreshGoogleToken throws on failure, check res.ok

---

## 7. Project File Structure (Current)
```
showly/
├── src/
│   ├── middleware.ts                        # Clerk auth middleware (skips /dev, /demo)
│   ├── inngest/
│   │   └── functions.ts                    # 3 Inngest jobs + onFailure hooks
│   ├── lib/
│   │   ├── inngest.ts                      # Inngest client
│   │   ├── google.ts                       # Google Calendar helpers (throws on 401)
│   │   ├── message.ts                      # SMS send + MOCK_TWILIO check
│   │   ├── mock-sms.ts                     # Mock SMS logger (JSON file-based)
│   │   ├── guard.ts                        # TCPA + credit checks
│   │   ├── monitoring.ts                   # Discord alerts + structured logging
│   │   ├── supabase.ts                     # Supabase admin client
│   │   ├── stripe.ts                       # Stripe client
│   │   ├── openai.ts                       # OpenAI client
│   │   ├── twilio.ts                       # Twilio client (only when MOCK_TWILIO=false)
│   │   └── __tests__/
│   │       └── monitoring.test.ts          # 16 vitest tests
│   ├── components/
│   │   ├── status-toggle.tsx               # Cycling status toggle
│   │   ├── credit-lockout.tsx              # Lockout overlay + modal
│   │   ├── connect-google-button.tsx       # Google OAuth button (→ /app)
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
│       ├── confirm/page.tsx                # Customer confirm appointment
│       ├── reschedule/page.tsx             # Customer reschedule/cancel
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
│           ├── confirm-action/route.ts     # Confirm + reschedule actions
│           ├── client/lookup/route.ts      # Business name lookup for client page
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
│   ├── migration_008_customers_messages.sql # customers + message_log + attributions
│   └── RUN_ALL_MIGRATIONS.sql             # Bare minimum for mock mode
├── PROCESS.md                              # This file
├── vitest.config.ts                        # Vitest config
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
| `GOOGLE_CLIENT_ID` | **Set locally** | Add to Vercel before deploy |
| `GOOGLE_CLIENT_SECRET` | **Set locally** | Add to Vercel before deploy |
| `INNGEST_SIGNING_KEY` | **MISSING** | Get from app.inngest.com |
| `INNGEST_EVENT_KEY` | **MISSING** | Get from app.inngest.com |
| `DISCORD_WEBHOOK_URL` | Optional | Failure alerts to Discord |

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
# Source files: 48 (36 core + 6 mock/dev/demo + 4 new pages + monitoring)
# Tests: npm run test (16 tests, monitoring module)
```
