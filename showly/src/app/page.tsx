import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";
import { TermsModal } from "./terms-modal";

/* ─── NAV ────────────────────────────────────────────── */
function Nav() {
  return (
    <nav className="flex items-center justify-between">
      <p className="text-xl font-black tracking-tight">Showly</p>
      <div className="flex items-center gap-4">
        <SignedOut>
          <SignInButton mode="modal">
            <button className="border-2 border-black px-6 py-3 text-sm font-bold text-black transition-colors duration-200 hover:bg-black hover:text-white">
              Sign In
            </button>
          </SignInButton>
        </SignedOut>
        <SignedIn>
          <UserButton />
        </SignedIn>
      </div>
    </nav>
  );
}

/* ─── HERO ───────────────────────────────────────────── */
function Hero() {
  return (
    <section className="py-24">
      <p className="text-sm font-bold uppercase tracking-widest text-gray-400">
        Autopilot receptionist for any service business
      </p>
      <h1 className="mt-4 text-5xl font-black leading-[0.95] tracking-tight sm:text-7xl lg:text-8xl">
        Your clients no-show. You lose money.
      </h1>
      <p className="mt-8 max-w-2xl text-xl text-gray-600 sm:text-2xl">
        Showly connects to your Google Calendar and automatically texts your clients to confirm appointments, fill empty slots, and remind them before they arrive. No hiring. No phone tag. No lost revenue.
      </p>
      <div className="mt-12">
        <SignInButton mode="modal">
          <button className="border-4 border-black bg-black px-12 py-6 text-xl font-bold text-white transition-colors duration-200 hover:bg-white hover:text-black active:scale-[0.98]">
            Get Started Free
          </button>
        </SignInButton>
        <p className="mt-4 text-xs text-gray-400">No credit card. Cancel anytime.</p>
      </div>
    </section>
  );
}

/* ─── HOW IT WORKS ────────────────────────────────────── */
function Features() {
  const items = [
    {
      number: "01",
      title: "Connect your calendar",
      text: "Sign up and link Google Calendar. Takes 60 seconds. Works with any appointment-based business.",
    },
    {
      number: "02",
      title: "Showly texts for you",
      text: "Every morning at 8AM, we blast deals to fill empty slots. Every evening at 6PM, we confirm tomorrow's clients. Every hour, we remind them before they arrive.",
    },
    {
      number: "03",
      title: "Clients check in with one tap",
      text: "They get a text with a link. Tap Check In. Done. Your calendar updates in real time. No more phone tag.",
    },
  ];

  return (
    <section className="border-t-2 border-black py-24">
      <h2 className="text-5xl font-black tracking-tight sm:text-7xl">3 steps.</h2>
      <div className="mt-16 space-y-16">
        {items.map((item) => (
          <div key={item.number} className="flex flex-col gap-4 sm:flex-row sm:items-baseline sm:gap-8">
            <span className="text-sm font-bold text-gray-400">{item.number}</span>
            <div>
              <h3 className="text-3xl font-black sm:text-4xl">{item.title}</h3>
              <p className="mt-3 text-lg text-gray-600">{item.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ─── WHAT SHOWLY SENDS ──────────────────────────────── */
function DailyTexts() {
  const texts = [
    {
      time: "8:00 AM",
      title: "Deal blast",
      description: "Sends discounts to every past client to fill today's empty slots.",
      color: "text-blue-600",
    },
    {
      time: "6:00 PM",
      title: "Night-before lockdown",
      description: "Texts tomorrow's booked clients with Confirm or Reschedule links.",
      color: "text-orange-600",
    },
    {
      time: "Every hour",
      title: "1-hour reminder",
      description: "Day-of check-in text so clients arrive on time.",
      color: "text-green-600",
    },
  ];

  return (
    <section className="border-t-2 border-black py-24">
      <h2 className="text-5xl font-black tracking-tight sm:text-7xl">3 texts a day. Fully automated.</h2>
      <div className="mt-16 space-y-12">
        {texts.map((t) => (
          <div key={t.time} className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:gap-8">
            <span className={`text-sm font-bold ${t.color}`}>{t.time}</span>
            <div>
              <h3 className="text-2xl font-black sm:text-3xl">{t.title}</h3>
              <p className="mt-2 text-lg text-gray-600">{t.description}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ─── INDUSTRIES ──────────────────────────────────────── */
function Industries() {
  const list = [
    "Hair Salons", "Barbershops", "Nail Salons", "Massage & Spas",
    "Dental Offices", "Auto Repair", "Pet Grooming", "Medical / Med-Spas",
    "Waxing Centers", "Legal Offices", "Any appointment business",
  ];

  return (
    <section className="border-t-2 border-black py-24">
      <h2 className="text-5xl font-black tracking-tight sm:text-7xl">Built for any service business.</h2>
      <div className="mt-12 flex flex-wrap gap-3">
        {list.map((industry) => (
          <span
            key={industry}
            className="border-2 border-black px-4 py-2 text-sm font-bold"
          >
            {industry}
          </span>
        ))}
      </div>
    </section>
  );
}

/* ─── PROOF ──────────────────────────────────────────── */
function Proof() {
  return (
    <section className="border-t-2 border-black py-24">
      <h2 className="text-5xl font-black tracking-tight sm:text-7xl">The numbers.</h2>
      <p className="mt-4 text-xl text-gray-600">Average revenue recovered per month by businesses like yours.</p>
      <div className="mt-16 grid grid-cols-1 gap-12 sm:grid-cols-2">
        <div>
          <p className="text-6xl font-black">$1,000+</p>
          <p className="mt-2 text-sm font-bold uppercase tracking-widest text-gray-400">Barber Shops / mo</p>
        </div>
        <div>
          <p className="text-6xl font-black">$2,000+</p>
          <p className="mt-2 text-sm font-bold uppercase tracking-widest text-gray-400">Salons / mo</p>
        </div>
        <div>
          <p className="text-6xl font-black">$2,800+</p>
          <p className="mt-2 text-sm font-bold uppercase tracking-widest text-gray-400">Massage / Spa / mo</p>
        </div>
        <div>
          <p className="text-6xl font-black">$4,000+</p>
          <p className="mt-2 text-sm font-bold uppercase tracking-widest text-gray-400">Med Spas / mo</p>
        </div>
      </div>
    </section>
  );
}

/* ─── PRICING ────────────────────────────────────────── */
function Pricing() {
  return (
    <section className="border-t-2 border-black py-24">
      <h2 className="text-5xl font-black tracking-tight sm:text-7xl">One price. No surprises.</h2>
      <p className="mt-6 max-w-xl text-xl text-gray-600">
        No subscriptions. No contracts. No monthly fees. Pay for credits when you need them.
      </p>
      <div className="mt-16">
        <p className="text-sm font-bold uppercase tracking-widest text-gray-400">Credit Top-Up</p>
        <p className="mt-4 text-8xl font-black">$30</p>
        <p className="mt-3 text-xl text-gray-600">1,000 credits = 1,000 texts</p>
      </div>
    </section>
  );
}

/* ─── FOOTER ─────────────────────────────────────────── */
function Footer() {
  return (
    <footer className="border-t-2 border-black py-12">
      <p className="text-xs text-gray-400">
        Showly is an automated communication assistant. Financial recovery depends on individual business usage and client communication habits. Not a financial guarantee.
      </p>
      <p className="mt-4">
        <TermsModal />
      </p>
    </footer>
  );
}

/* ─── PAGE ───────────────────────────────────────────── */
export default function LandingPage() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-8 opacity-0 animate-fadeIn">
      <Nav />
      <main>
        <Hero />
        <Features />
        <DailyTexts />
        <Industries />
        <Proof />
        <Pricing />
      </main>
      <Footer />
    </div>
  );
}
