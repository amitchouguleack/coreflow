import { UserButton } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { getDb } from "@/lib/supabase";
import { SendTextForm } from "./form";
import { EngineButton } from "./engine-button";
import ProfileCard from "@/components/profile-card";
import { ProfileTest } from "./profile-test";
import { CreditGauge } from "./credit-gauge";
import { AppointmentList } from "./appointment-list";

export default async function DashboardPage() {
  const { userId } = auth();

  let totalTextsSent = 0;
  let totalShowsSaved = 0;
  let totalRevenueSaved = 0;
  let businessName = "";
  let creditBalance = 0;

  if (userId) {
    const supabase = getDb();
    const { data } = await supabase
      .from("accounts")
      .select("total_texts_sent, total_shows_saved, total_revenue_saved, business_name, credit_balance")
      .eq("id", userId)
      .single();

    if (data) {
      totalTextsSent = data.total_texts_sent ?? 0;
      totalShowsSaved = data.total_shows_saved ?? 0;
      totalRevenueSaved = data.total_revenue_saved ?? 0;
      businessName = data.business_name ?? "Your Business";
      creditBalance = data.credit_balance ?? 0;
    }
  }

  const isLocked = creditBalance <= 0;

  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {businessName}
          </h1>
          <p className="mt-1 text-gray-500">Dashboard</p>
        </div>
        <UserButton />
      </div>

      {isLocked && (
        <div className="mt-6 rounded-2xl border-2 border-red-400 bg-red-50 p-6 text-center">
          <p className="text-lg font-bold text-red-700">Hard Lockout — No Credits Remaining</p>
          <p className="mt-1 text-sm text-red-500">Messaging is paused. Purchase credits to resume.</p>
        </div>
      )}

      <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 p-6 text-center">
          <p className="text-4xl font-bold">{totalTextsSent}</p>
          <p className="mt-1 text-sm text-gray-400">Texts Sent</p>
        </div>
        <div className="rounded-2xl border border-gray-200 p-6 text-center">
          <p className="text-4xl font-bold">{totalShowsSaved}</p>
          <p className="mt-1 text-sm text-gray-400">Shows Saved</p>
        </div>
        <div className="rounded-2xl border border-gray-200 p-6 text-center">
          <p className="text-4xl font-bold">${totalRevenueSaved}</p>
          <p className="mt-1 text-sm text-gray-400">Revenue Saved</p>
        </div>
        <CreditGauge balance={creditBalance} locked={isLocked} />
      </div>

      <section className="mt-16">
        <ProfileCard />
        <ProfileTest />
      </section>

      <section className="mt-16">
        <h2 className="text-xl font-semibold">Today&apos;s Appointments</h2>
        <p className="mt-1 text-sm text-gray-400">Undo or toggle appointment status.</p>
        <AppointmentList />
      </section>

      {!isLocked && (
        <>
          <section className="mt-16">
            <h2 className="text-xl font-semibold">Send a Text</h2>
            <p className="mt-1 text-sm text-gray-400">Type your message and target phone number below.</p>
            <SendTextForm />
          </section>

          <section className="mt-16">
            <h2 className="text-xl font-semibold">Showly Engine</h2>
            <p className="mt-1 text-sm text-gray-400">Process pending calendar entries — sends via Twilio and marks as done.</p>
            <EngineButton />
          </section>
        </>
      )}

      <p className="mt-16 text-center text-xs text-gray-400">
        Your data updates in real time as Showly processes your appointments.
      </p>
    </div>
  );
}
