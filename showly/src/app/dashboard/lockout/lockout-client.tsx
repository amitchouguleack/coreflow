"use client";

import { useState } from "react";

interface LockoutClientProps {
  businessName: string;
  creditBalance: number;
  unsentCount: number;
  todayRevenue: number;
}

export function LockoutClient({
  businessName,
  unsentCount,
  todayRevenue,
}: LockoutClientProps) {
  const [loading, setLoading] = useState(false);

  async function handleTopUp() {
    setLoading(true);
    const res = await fetch("/api/stripe/checkout", { method: "POST" });
    const data = await res.json();
    if (data.url) window.location.href = data.url;
    setLoading(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white px-6">
      <div className="max-w-lg text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-gray-400">
          {businessName}
        </p>
        <h1 className="mt-6 text-5xl font-black sm:text-7xl">Credit limit hit.</h1>

        <p className="mt-6 text-xl text-gray-600">
          Your 8:00 AM deal blast hit your limit.
          {unsentCount > 0 && (
            <>
              {" "}
              <span className="font-bold text-black">
                {unsentCount} messages queued.
              </span>
            </>
          )}
        </p>

        {todayRevenue > 0 && (
          <p className="mt-4 text-lg text-gray-500">
            Your blast already drove{" "}
            <span className="font-bold text-green-600">
              ${todayRevenue.toFixed(2)}
            </span>{" "}
            in bookings today.
          </p>
        )}

        <button
          onClick={handleTopUp}
          disabled={loading}
          className="mt-10 w-full max-w-md border-4 border-black bg-black px-12 py-6 text-xl font-bold text-white transition-colors duration-200 hover:bg-white hover:text-black active:scale-[0.98] disabled:opacity-50"
        >
          {loading ? "Redirecting..." : "Buy 1,000 more credits for $30"}
        </button>

        <a
          href="/dashboard"
          className="mt-6 block text-sm font-bold text-gray-400 underline transition-colors hover:text-black"
        >
          Back to dashboard
        </a>
      </div>
    </div>
  );
}
