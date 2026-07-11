import { UserButton } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { getDb } from "@/lib/supabase";
import { SendTextForm } from "./form";
import { EngineButton } from "./engine-button";
import { StatsGrid } from "@/components/stats-grid";
import { StatusToggle } from "@/components/status-toggle";
import { CreditLockout } from "@/components/credit-lockout";
import { ConnectGoogleButton } from "@/components/connect-google-button";

export default async function DashboardPage() {
  const { userId } = auth();

  let totalTextsSent = 0;
  let totalShowsSaved = 0;
  let businessName = "";
  let creditBalance = 0;
  let calendarConnected = false;

  if (userId) {
    const supabase = getDb();
    const { data } = await supabase
      .from("accounts")
      .select("total_texts_sent, total_shows_saved, business_name, credit_balance, google_access_token")
      .eq("id", userId)
      .single();

    if (data) {
      totalTextsSent = data.total_texts_sent ?? 0;
      totalShowsSaved = data.total_shows_saved ?? 0;
      businessName = data.business_name ?? "Your Business";
      creditBalance = data.credit_balance ?? 0;
      calendarConnected = !!data.google_access_token;
    }
  }

  let unsentCount = 0;
  let todayRevenue = 0;

  if (userId) {
    const supabase = getDb();

    const { count } = await supabase
      .from("message_log")
      .select("id", { count: "exact", head: true })
      .eq("business_id", userId)
      .eq("status", "queued");
    unsentCount = count ?? 0;

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const { data: attr } = await supabase
      .from("attributions")
      .select("revenue")
      .eq("business_id", userId)
      .gte("created_at", todayStart.toISOString());
    todayRevenue = (attr || []).reduce(
      (sum, row) => sum + ((row as Record<string, unknown>).revenue as number || 0),
      0
    );
  }

  const isLocked = creditBalance <= 0;

  return (
    <>
      {isLocked && (
        <CreditLockout
          balance={creditBalance}
          unsentCount={unsentCount}
          todayRevenue={todayRevenue}
        />
      )}

      <div className="mx-auto max-w-2xl px-6 py-16">
        <div className="flex items-center justify-between">
          <h1 className="text-4xl font-black tracking-tight sm:text-5xl">{businessName}</h1>
          <UserButton />
        </div>

        {!calendarConnected && (
          <section className="mt-12">
            <ConnectGoogleButton />
          </section>
        )}
        {calendarConnected && (
          <div className="mt-12 flex items-center gap-3">
            <div className="h-3 w-3 rounded-full bg-green-600" />
            <span className="text-sm font-bold">Calendar connected</span>
          </div>
        )}

        <section className="mt-16 border-t-2 border-black pt-12">
          <h2 className="text-3xl font-black sm:text-4xl">Your numbers.</h2>
          <div className="mt-8">
            <StatsGrid textsSent={totalTextsSent} showsSaved={totalShowsSaved} credits={creditBalance} />
          </div>
        </section>

        <section className="mt-16 border-t-2 border-black pt-12">
          <h2 className="text-3xl font-black sm:text-4xl">Today</h2>
          <p className="mt-2 text-sm text-gray-400">Tap status to cycle: Open &rarr; Confirmed &rarr; Canceled &rarr; Arrived</p>
          <div className="mt-6">
            <StatusToggle />
          </div>
        </section>

        {!isLocked && (
          <>
            <section className="mt-16 border-t-2 border-black pt-12">
              <h2 className="text-3xl font-black sm:text-4xl">Send a text</h2>
              <SendTextForm />
            </section>

            <section className="mt-16 border-t-2 border-black pt-12">
              <h2 className="text-3xl font-black sm:text-4xl">Run engine</h2>
              <p className="mt-2 text-sm text-gray-400">Process pending calendar entries.</p>
              <EngineButton />
            </section>
          </>
        )}

        {!isLocked && (
          <section className="mt-16 border-t-2 border-black pt-12">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-5xl font-black">{creditBalance}</p>
                <p className="mt-1 text-sm font-bold uppercase tracking-widest text-gray-400">Credits</p>
              </div>
              <a
                href="#"
                onClick={async (e) => {
                  e.preventDefault();
                  const res = await fetch("/api/stripe/checkout", { method: "POST" });
                  const data = await res.json();
                  if (data.url) window.location.href = data.url;
                }}
                className="border-2 border-black px-6 py-3 text-sm font-bold text-black transition-colors duration-200 hover:bg-black hover:text-white"
              >
                Top Up
              </a>
            </div>
          </section>
        )}

        <footer className="mt-24 border-t-2 border-black pt-8">
          <p className="text-xs text-gray-400">Your data updates in real time.</p>
        </footer>
      </div>
    </>
  );
}
