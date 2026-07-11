"use client";

import { useState } from "react";

export function CreditGauge({
  balance,
  locked,
  pendingCount,
  showLockoutModal,
}: {
  balance: number;
  locked: boolean;
  pendingCount: number;
  showLockoutModal?: boolean;
}) {
  const [modalOpen, setModalOpen] = useState(!!showLockoutModal);

  async function topUp() {
    const res = await fetch("/api/stripe/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    const data = await res.json();
    if (data.url) window.location.href = data.url;
  }

  if (locked && showLockoutModal) {
    return (
      <>
        <div className="border-2 border-gray-300 bg-gray-100 p-6 text-center">
          <p className="text-lg font-black">No credits remaining.</p>
          <p className="mt-1 text-sm text-gray-500">Messaging is paused.</p>
        </div>

        {modalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
            onClick={() => setModalOpen(false)}
          >
            <div
              className="w-full max-w-md bg-white p-8 text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="text-3xl font-black">Top up required</h2>
              <p className="mt-4 text-sm text-gray-500">
                You need {pendingCount} credits but have {balance}. Buy 1,000 credits for $30 to resume.
              </p>
              <button
                onClick={topUp}
                className="mt-8 w-full border-4 border-black bg-black px-6 py-4 text-lg font-bold text-white transition-colors duration-200 hover:bg-white hover:text-black"
              >
                Top Up — $30
              </button>
              <button
                onClick={() => setModalOpen(false)}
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

  return (
    <div className="flex items-center justify-between">
      <div>
        <p className="text-5xl font-black">{balance}</p>
        <p className="mt-1 text-sm font-bold uppercase tracking-widest text-gray-400">Credits</p>
      </div>
      <button
        onClick={topUp}
        className="border-2 border-black px-6 py-3 text-sm font-bold text-black transition-colors duration-200 hover:bg-black hover:text-white"
      >
        Top Up
      </button>
    </div>
  );
}
