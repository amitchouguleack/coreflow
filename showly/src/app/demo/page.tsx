"use client";

import { useState, useEffect } from "react";

type DemoData = {
  businessName: string;
  credits: number;
  totalCustomers: number;
  totalSmsSent: number;
  todayRevenue: number;
  todayCheckins: number;
  unsentCount: number;
};

export default function DemoPage() {
  const [data, setData] = useState<DemoData>({
    businessName: "Glam Studio",
    credits: 0,
    totalCustomers: 1500,
    totalSmsSent: 0,
    todayRevenue: 0,
    todayCheckins: 0,
    unsentCount: 0,
  });
  const [showLockout, setShowLockout] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    fetch("/api/dev/simulate")
      .then((r) => r.json())
      .then((d) => {
        setData({
          businessName: "Glam Studio",
          credits: d.accountCredits ?? 0,
          totalCustomers: d.customerCount ?? 1500,
          totalSmsSent: d.stats?.total ?? 0,
          todayRevenue: d.stats?.revenue ?? 0,
          todayCheckins: d.stats?.clicked ?? 0,
          unsentCount: d.customerCount ?? 1500,
        });
      })
      .catch(() => {});
  }, []);

  // Auto-advance steps for recording
  useEffect(() => {
    if (step === 0) {
      const t = setTimeout(() => setStep(1), 2000);
      return () => clearTimeout(t);
    }
    if (step === 1) {
      const t = setTimeout(() => {
        setShowLockout(true);
        setStep(2);
      }, 3000);
      return () => clearTimeout(t);
    }
  }, [step]);

  return (
    <div className="min-h-screen bg-white">
      {/* Step 0: Hero */}
      {step === 0 && (
        <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center animate-fadeIn">
          <p className="text-sm font-bold uppercase tracking-widest text-gray-400">
            Showly Demo — Screen Record This
          </p>
          <h1 className="mt-6 text-5xl font-black sm:text-7xl">
            {data.businessName}
          </h1>
          <p className="mt-4 text-xl text-gray-500">
            {data.totalCustomers.toLocaleString()} clients. Zero no-shows.
          </p>
        </div>
      )}

      {/* Step 1: Stats fly in */}
      {step === 1 && !showLockout && (
        <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center animate-fadeIn">
          <p className="text-sm font-bold uppercase tracking-widest text-gray-400">
            {data.businessName}
          </p>
          <div className="mt-12 grid grid-cols-2 gap-12 text-center">
            <div>
              <p className="text-6xl font-black sm:text-8xl">{data.totalCustomers.toLocaleString()}</p>
              <p className="mt-2 text-sm font-bold uppercase tracking-widest text-gray-400">Clients texted</p>
            </div>
            <div>
              <p className="text-6xl font-black sm:text-8xl">{data.totalSmsSent}</p>
              <p className="mt-2 text-sm font-bold uppercase tracking-widest text-gray-400">SMS sent</p>
            </div>
          </div>
        </div>
      )}

      {/* Step 2: Lockout screen */}
      {showLockout && (
        <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center animate-fadeIn">
          <p className="text-sm font-bold uppercase tracking-widest text-gray-400">
            {data.businessName}
          </p>
          <h1 className="mt-8 text-6xl font-black sm:text-8xl">Credit limit hit.</h1>

          <p className="mt-8 max-w-lg text-2xl text-gray-600">
            Your 8:00 AM deal blast hit your limit.
            <br />
            <span className="font-bold text-black">
              {data.totalCustomers.toLocaleString()} messages queued.
            </span>
          </p>

          {data.todayRevenue > 0 && (
            <p className="mt-6 text-xl text-gray-500">
              Your blast already drove{" "}
              <span className="font-bold text-green-600">
                ${data.todayRevenue.toLocaleString()}
              </span>{" "}
              in bookings today.
            </p>
          )}

          <div className="mt-12 w-full max-w-md">
            <button className="w-full rounded-2xl border-4 border-black bg-black px-12 py-8 text-2xl font-bold text-white transition-colors hover:bg-white hover:text-black">
              Buy 1,000 more credits for $30
            </button>
          </div>

          <p className="mt-8 max-w-lg text-lg text-gray-400">
            1,500 clients × 30 days = 45,000 SMS/mo
            <br />
            = 45 credit refills = <span className="font-bold text-black">$1,350/mo</span>
          </p>
        </div>
      )}

      {/* Controls (hidden when recording) */}
      <div className="fixed bottom-0 left-0 right-0 border-t border-gray-200 bg-white p-4">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <div className="flex gap-2">
            <button
              onClick={() => { setStep(0); setShowLockout(false); }}
              className="rounded border border-gray-300 px-3 py-1.5 text-xs font-bold hover:border-black"
            >
              Reset
            </button>
            <button
              onClick={() => { setStep(1); setShowLockout(false); }}
              className="rounded border border-gray-300 px-3 py-1.5 text-xs font-bold hover:border-black"
            >
              Stats
            </button>
            <button
              onClick={() => { setShowLockout(true); setStep(2); }}
              className="rounded border border-gray-300 px-3 py-1.5 text-xs font-bold hover:border-black"
            >
              Lockout
            </button>
          </div>
          <a href="/dev" className="text-xs font-bold text-gray-400 underline hover:text-black">
            Dev Dashboard
          </a>
        </div>
      </div>
    </div>
  );
}
