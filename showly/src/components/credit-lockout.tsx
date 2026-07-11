"use client";

import { useState, useEffect } from "react";

interface CreditLockoutProps {
  balance: number;
  unsentCount?: number;
  todayRevenue?: number;
}

export function CreditLockout({ balance, unsentCount = 0, todayRevenue = 0 }: CreditLockoutProps) {
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (balance <= 0) setShowModal(true);
  }, [balance]);

  async function topUp() {
    setLoading(true);
    const res = await fetch("/api/stripe/checkout", { method: "POST" });
    const data = await res.json();
    if (data.url) window.location.href = data.url;
    setLoading(false);
  }

  if (balance > 0) return null;

  return (
    <>
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-white px-6">
        <div className="text-center">
          <h1 className="text-6xl font-black sm:text-8xl">No credits.</h1>
          <p className="mt-6 text-xl text-gray-500">
            {unsentCount > 0
              ? `${unsentCount} messages queued. Your blast is paused.`
              : "Your messaging is paused."}
          </p>
          {todayRevenue > 0 && (
            <p className="mt-3 text-lg text-gray-500">
              Your blast already drove{" "}
              <span className="font-bold text-green-600">
                ${todayRevenue.toFixed(2)}
              </span>{" "}
              in bookings today.
            </p>
          )}
          <button
            onClick={topUp}
            disabled={loading}
            className="mt-10 w-full max-w-md border-4 border-black bg-black px-12 py-6 text-xl font-bold text-white transition-colors duration-200 hover:bg-white hover:text-black active:scale-[0.98] disabled:opacity-50"
          >
            {loading ? "Redirecting..." : "Get 1,000 Credits for $30"}
          </button>
        </div>
      </div>

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          onClick={() => setShowModal(false)}
        >
          <div
            className="w-full max-w-md bg-white p-8 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-4xl font-black">Top up</h2>
            <p className="mt-4 text-lg text-gray-500">
              1,000 credits for $30. No subscription.
            </p>
            <button
              onClick={topUp}
              disabled={loading}
              className="mt-8 w-full border-4 border-black bg-black px-6 py-4 text-lg font-bold text-white transition-colors duration-200 hover:bg-white hover:text-black disabled:opacity-50"
            >
              {loading ? "Redirecting..." : "Buy Credits"}
            </button>
            <button
              onClick={() => setShowModal(false)}
              className="mt-3 w-full px-6 py-3 text-sm font-bold text-gray-400 transition-colors duration-200 hover:text-black"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
    </>
  );
}
