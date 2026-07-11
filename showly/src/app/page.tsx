import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";
import { TermsModal } from "./terms-modal";

/* ─── NAV ────────────────────────────────────────────── */
function Nav() {
  return (
    <nav className="flex items-center justify-end gap-4">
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
    </nav>
  );
}

/* ─── HERO ───────────────────────────────────────────── */
function Hero() {
  return (
    <section className="py-24">
      <h1 className="text-5xl font-black leading-[0.95] tracking-tight sm:text-7xl lg:text-8xl">
        US businesses lose $150B/year when clients don&apos;t show.
      </h1>
      <p className="mt-8 max-w-2xl text-xl text-gray-600 sm:text-2xl">
        We help you recover lost revenue and fill your schedule — otherwise, don&apos;t pay.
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

/* ─── FEATURES ───────────────────────────────────────── */
function Features() {
  const items = [
    { number: "01", title: "Connect", text: "Link your Google Calendar in 60 seconds." },
    { number: "02", title: "Automate", text: "We send personal, human-sounding reminders for you." },
    { number: "03", title: "Recover", text: "Clients confirm, and you stop losing money." },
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

/* ─── PROOF ──────────────────────────────────────────── */
function Proof() {
  return (
    <section className="border-t-2 border-black py-24">
      <h2 className="text-5xl font-black tracking-tight sm:text-7xl">The numbers.</h2>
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
          <p className="mt-2 text-sm font-bold uppercase tracking-widest text-gray-400">Massage / mo</p>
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
      <h2 className="text-5xl font-black tracking-tight sm:text-7xl">One price.</h2>
      <p className="mt-6 max-w-xl text-xl text-gray-600">
        No subscriptions. No contracts. Pay once, use anytime.
      </p>
      <div className="mt-16">
        <p className="text-sm font-bold uppercase tracking-widest text-gray-400">Credit Top-Up</p>
        <p className="mt-4 text-8xl font-black">$30</p>
        <p className="mt-3 text-xl text-gray-600">1,000 credits</p>
      </div>
    </section>
  );
}

/* ─── FOOTER ─────────────────────────────────────────── */
function Footer() {
  return (
    <footer className="border-t-2 border-black py-12">
      <p className="text-xs text-gray-400">
        No support. No calls. Cancel anytime. Showly handles it.
      </p>
      <p className="mt-2 text-xs text-gray-400">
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
        <Proof />
        <Pricing />
      </main>
      <Footer />
    </div>
  );
}
