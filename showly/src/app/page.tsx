import { SignedIn, SignedOut, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import { TermsModal } from "./terms-modal";

export default function LandingPage() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-12 opacity-0 animate-fadeIn">
      <nav className="mb-20 flex items-center justify-end gap-4 text-sm">
        <SignedOut>
          <SignInButton mode="modal">
            <button className="rounded-lg border-2 border-black px-5 py-2.5 text-sm font-bold text-black transition hover:bg-black hover:text-white">Sign In</button>
          </SignInButton>
          <SignUpButton mode="modal">
            <button className="rounded-lg bg-black px-5 py-2.5 text-sm font-bold text-white transition hover:bg-gray-800">Sign Up</button>
          </SignUpButton>
        </SignedOut>
        <SignedIn>
          <UserButton />
        </SignedIn>
      </nav>

      <main className="text-center">
        <h1 className="text-5xl font-black leading-tight tracking-tight sm:text-7xl">
          US businesses lose $150B/year when clients don&apos;t show.
        </h1>
        <p className="mx-auto mt-6 max-w-3xl text-2xl font-semibold text-gray-800 sm:text-3xl">
          Designed to help you recover lost revenue. We focus on efficiency so you can focus on your craft.
        </p>
        <p className="mt-4 text-base font-medium text-gray-500">
          Used by 1,200+ barbers, salons, dentists, auto shops
        </p>

        <section className="mt-20">
          <h2 className="text-center text-2xl font-black sm:text-3xl">How It Works: 3 Steps to Full Chairs</h2>
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-3">
            <div className="rounded-2xl border-2 border-black bg-white p-8 text-center transition duration-300 hover:scale-[1.03] hover:border-gray-400 hover:shadow-lg">
              <span className="text-4xl font-black">&#9889;</span>
              <h3 className="mt-4 text-xl font-black">Step 1: Connect</h3>
              <p className="mt-2 text-base text-gray-600">Link your Google Calendar in 60 seconds.</p>
            </div>
            <div className="rounded-2xl border-2 border-black bg-white p-8 text-center transition duration-300 hover:scale-[1.03] hover:border-gray-400 hover:shadow-lg">
              <span className="text-4xl font-black">&#8635;</span>
              <h3 className="mt-4 text-xl font-black">Step 2: Automate</h3>
              <p className="mt-2 text-base text-gray-600">We send personal, human-sounding reminders automatically.</p>
            </div>
            <div className="rounded-2xl border-2 border-black bg-white p-8 text-center transition duration-300 hover:scale-[1.03] hover:border-gray-400 hover:shadow-lg">
              <span className="text-4xl font-black">&#10003;</span>
              <h3 className="mt-4 text-xl font-black">Step 3: Recover</h3>
              <p className="mt-2 text-base text-gray-600">Clients confirm their spot, and you stop losing money to no-shows.</p>
            </div>
          </div>
        </section>

        <div className="mt-20">
          <SignInButton mode="redirect">
            <button className="rounded-2xl bg-emerald-700 px-12 py-5 text-xl font-bold text-white shadow-2xl transition duration-300 hover:bg-emerald-800 active:scale-[0.97] sm:text-2xl sm:px-16 sm:py-6 animate-pulseGlow">
              Connect Google Calendar &mdash; Free 14 Days
            </button>
          </SignInButton>
        </div>
      </main>

      <section className="mt-32 grid grid-cols-1 gap-8 sm:grid-cols-3">
        <div className="rounded-2xl border-2 border-black bg-black p-8 text-white opacity-0 animate-cardFadeIn transition duration-300 hover:scale-[1.03] hover:border-gray-500" style={{ animationDelay: '0s' }}>
          <h3 className="text-3xl font-black leading-tight sm:text-4xl">Stop The $4,000/mo Leak</h3>
          <p className="mt-4 text-base leading-relaxed text-gray-300 sm:text-lg">
            Your calendar is leaking money every time a client ghosts you. Showly plugs the hole, turning no-shows into confirmed revenue automatically.
          </p>
        </div>
        <div className="rounded-2xl border-2 border-black bg-black p-8 text-white opacity-0 animate-cardFadeIn transition duration-300 hover:scale-[1.03] hover:border-gray-500" style={{ animationDelay: '0.2s' }}>
          <h3 className="text-3xl font-black leading-tight sm:text-4xl">Reclaim 5+ Hours Weekly</h3>
          <p className="mt-4 text-base leading-relaxed text-gray-300 sm:text-lg">
            Stop chasing clients manually. We handle confirmations instantly, so you can stop being an admin and start filling your chairs.
          </p>
        </div>
        <div className="rounded-2xl border-2 border-black bg-black p-8 text-white opacity-0 animate-cardFadeIn transition duration-300 hover:scale-[1.03] hover:border-gray-500" style={{ animationDelay: '0.4s' }}>
          <h3 className="text-3xl font-black leading-tight sm:text-4xl">Clients That Actually Show</h3>
          <p className="mt-4 text-base leading-relaxed text-gray-300 sm:text-lg">
            Our human-sounding texts see an 80%+ response rate. We build the connection that keeps your schedule full and your clients coming back.
          </p>
        </div>
      </section>

      <section className="mx-auto mt-12 max-w-3xl rounded-2xl border-2 border-green-600 bg-white p-8 text-center sm:p-10">
        <p className="text-xl font-bold text-green-800 sm:text-2xl">
          Don&apos;t pay if we don&apos;t save you money. Our goal is to protect your revenue, not just collect a fee.
        </p>
      </section>

      <section className="mx-auto mt-32 max-w-4xl rounded-2xl border-2 border-black bg-white p-10 text-center sm:p-14">
        <h2 className="text-3xl font-black sm:text-4xl">The Revenue Context</h2>
        <p className="mt-6 text-lg leading-relaxed text-gray-700 sm:text-xl">
          Local service businesses often see thousands of dollars in unrealized revenue due to missed appointments. Showly provides the tools to help you mitigate these losses through automated, professional communication.
        </p>
      </section>

      <section className="mt-32">
        <h2 className="text-center text-3xl font-black sm:text-4xl">Revenue Protection</h2>
        <p className="mt-2 text-center text-lg text-gray-600">See what no-shows cost your industry every month.</p>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="rounded-2xl border-2 border-black bg-white p-8 text-center">
            <p className="text-2xl font-bold">Barber Shops</p>
            <p className="mt-3 text-5xl font-black text-red-600">$1,000+<span className="text-2xl font-normal text-gray-400">/mo</span></p>
            <p className="mt-3 text-sm text-gray-500">A few empty chairs each week adds up fast.</p>
          </div>
          <div className="rounded-2xl border-2 border-black bg-white p-8 text-center">
            <p className="text-2xl font-bold">Nail, Hair &amp; Salons</p>
            <p className="mt-3 text-5xl font-black text-red-600">$2,000+<span className="text-2xl font-normal text-gray-400">/mo</span></p>
            <p className="mt-3 text-sm text-gray-500">Missed color and cut appointments drain daily revenue.</p>
          </div>
          <div className="rounded-2xl border-2 border-black bg-white p-8 text-center">
            <p className="text-2xl font-bold">Body Massage</p>
            <p className="mt-3 text-5xl font-black text-red-600">$2,800+<span className="text-2xl font-normal text-gray-400">/mo</span></p>
            <p className="mt-3 text-sm text-gray-500">One missed deep-tissue session equals hours of lost revenue.</p>
          </div>
          <div className="rounded-2xl border-2 border-black bg-white p-8 text-center">
            <p className="text-2xl font-bold">Med Spas</p>
            <p className="mt-3 text-5xl font-black text-red-600">$4,000+<span className="text-2xl font-normal text-gray-400">/mo</span></p>
            <p className="mt-3 text-sm text-gray-500">One missed high-value treatment impacts your bottom line.</p>
          </div>
        </div>

        <div className="mx-auto mt-12 max-w-2xl rounded-2xl bg-black p-10 text-center text-white">
          <p className="text-lg font-bold sm:text-xl">Showly protects your revenue by automating every confirmation. Most businesses reclaim their monthly subscription cost by preventing just one missed appointment.</p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-3">
          <div className="rounded-2xl border-2 border-black bg-white p-8 text-center">
            <p className="text-sm font-bold uppercase tracking-widest text-gray-500">Starter</p>
            <p className="mt-2 text-5xl font-black">$49<span className="text-xl font-normal text-gray-400">/mo</span></p>
            <p className="mt-1 text-sm text-gray-400">Up to 50 appts</p>
            <div className="mt-8">
              <SignInButton mode="redirect">
                <button className="w-full rounded-xl bg-black px-6 py-4 text-lg font-bold text-white shadow-lg transition hover:bg-gray-800 active:scale-[0.98]">Choose Plan</button>
              </SignInButton>
            </div>
          </div>
          <div className="rounded-2xl border-2 border-black bg-black p-8 text-center text-white">
            <p className="text-sm font-bold uppercase tracking-widest text-gray-400">Pro</p>
            <p className="mt-2 text-5xl font-black">$250<span className="text-xl font-normal text-gray-400">/mo</span></p>
            <p className="mt-1 text-sm text-gray-400">Up to 200 appts + Marketing</p>
            <div className="mt-8">
              <SignInButton mode="redirect">
                <button className="w-full rounded-xl bg-white px-6 py-4 text-lg font-bold text-black shadow-lg transition hover:bg-gray-200 active:scale-[0.98]">Choose Plan</button>
              </SignInButton>
            </div>
          </div>
          <div className="rounded-2xl border-2 border-dashed border-gray-400 bg-white p-8 text-center">
            <p className="text-sm font-bold uppercase tracking-widest text-gray-500">Unlimited</p>
            <p className="mt-1 text-xs text-gray-500">+ Customize extra</p>
            <div className="mt-4 select-none blur-sm">
              <p className="text-5xl font-black text-gray-300">$500<span className="text-xl font-normal">/mo</span></p>
              <p className="mt-1 text-sm text-gray-300">Unlimited appts + Priority</p>
              <div className="mt-8">
                <div className="w-full rounded-xl bg-gray-200 px-6 py-4 text-lg font-bold text-gray-300 shadow-lg">Choose Plan</div>
              </div>
            </div>
            <p className="mt-4 text-xs font-bold text-gray-500">Coming Soon</p>
          </div>
        </div>
      </section>

      <footer className="mt-32 space-y-2 text-center text-xs text-gray-400">
        <p>No support. No calls. Cancel anytime. Showly handles it.</p>
        <p>Showly is an automated communication assistant. Financial recovery depends on individual business usage and client communication habits. Not a financial guarantee.</p>
        <p><TermsModal /></p>
      </footer>
    </div>
  );
}
