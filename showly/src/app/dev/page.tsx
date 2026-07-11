"use client";

import { useState, useEffect } from "react";

type DevStats = {
  smsCount: number;
  stats: { total: number; clicked: number; revenue: number };
  accountCredits: number;
  customerCount: number;
};

export default function DevDashboard() {
  const [devStats, setDevStats] = useState<DevStats>({ smsCount: 0, stats: { total: 0, clicked: 0, revenue: 0 }, accountCredits: 0, customerCount: 0 });
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);

  async function refresh() {
    try {
      const res = await fetch("/api/dev/simulate");
      const data = await res.json();
      setDevStats(data);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 3000);
    return () => clearInterval(interval);
  }, []);

  async function run(action: string) {
    setActionLoading(action);
    setResult(null);
    const res = await fetch("/api/dev/simulate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await res.json();
    if (data.error) {
      setResult(`ERROR: ${data.error}`);
    } else if (data.locked) {
      setResult(`LOCKOUT: ${data.message}`);
    } else {
      setResult(`${action}: sent ${data.sent} SMS. Credits left: ${data.creditBalance ?? "n/a"}`);
    }
    setActionLoading(null);
    refresh();
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black">Showly Dev Dashboard</h1>
            <p className="text-sm text-gray-500">Test everything locally. $0 spent.</p>
          </div>
          <div className="flex gap-3">
            <a href="/dev/sms-log" className="rounded border border-black px-4 py-2 text-sm font-bold hover:bg-black hover:text-white">
              SMS Log
            </a>
            <a href="/demo" className="rounded bg-black px-4 py-2 text-sm font-bold text-white hover:bg-gray-800">
              Sales Demo
            </a>
          </div>
        </div>

        {/* Status Cards */}
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-lg border-2 border-black bg-white p-4">
            <p className="text-2xl font-black">{devStats.customerCount}</p>
            <p className="text-xs font-bold uppercase tracking-widest text-gray-400">Customers</p>
          </div>
          <div className="rounded-lg border-2 border-black bg-white p-4">
            <p className="text-2xl font-black">{devStats.accountCredits}</p>
            <p className="text-xs font-bold uppercase tracking-widest text-gray-400">Credits</p>
          </div>
          <div className="rounded-lg border-2 border-black bg-white p-4">
            <p className="text-2xl font-black">{devStats.stats.total}</p>
            <p className="text-xs font-bold uppercase tracking-widest text-gray-400">SMS Sent</p>
          </div>
          <div className="rounded-lg border-2 border-green-600 bg-green-50 p-4">
            <p className="text-2xl font-black text-green-600">${devStats.stats.revenue}</p>
            <p className="text-xs font-bold uppercase tracking-widest text-gray-400">Revenue Sim</p>
          </div>
        </div>

        {/* Result Banner */}
        {result && (
          <div className={`mt-6 rounded-lg border-2 p-4 text-sm font-bold ${
            result.startsWith("ERROR") || result.startsWith("LOCKOUT")
              ? "border-red-300 bg-red-50 text-red-700"
              : "border-green-300 bg-green-50 text-green-700"
          }`}>
            {result}
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-8 space-y-4">
          <h2 className="text-xl font-black">Trigger Jobs</h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              onClick={() => run("trigger-blast")}
              disabled={!!actionLoading}
              className="rounded-lg border-4 border-black bg-yellow-400 p-6 text-left transition-all hover:bg-yellow-300 active:scale-[0.98] disabled:opacity-50"
            >
              <p className="text-lg font-black">8AM Deal Blast</p>
              <p className="mt-1 text-sm text-gray-700">
                Sends to ALL {devStats.customerCount} customers. Uses credits.
              </p>
              {actionLoading === "trigger-blast" && <p className="mt-2 text-xs font-bold">Sending...</p>}
            </button>

            <button
              onClick={() => run("trigger-lockdown")}
              disabled={!!actionLoading}
              className="rounded-lg border-4 border-black bg-blue-400 p-6 text-left transition-all hover:bg-blue-300 active:scale-[0.98] disabled:opacity-50"
            >
              <p className="text-lg font-black">6PM Lockdown</p>
              <p className="mt-1 text-sm text-gray-700">
                Texts 5 clients about tomorrow&apos;s appointments.
              </p>
              {actionLoading === "trigger-lockdown" && <p className="mt-2 text-xs font-bold">Sending...</p>}
            </button>

            <button
              onClick={() => run("trigger-reminder")}
              disabled={!!actionLoading}
              className="rounded-lg border-4 border-black bg-purple-400 p-6 text-left transition-all hover:bg-purple-300 active:scale-[0.98] disabled:opacity-50"
            >
              <p className="text-lg font-black">1-Hour Reminder</p>
              <p className="mt-1 text-sm text-gray-700">
                Texts 3 clients about upcoming appointments.
              </p>
              {actionLoading === "trigger-reminder" && <p className="mt-2 text-xs font-bold">Sending...</p>}
            </button>

            <button
              onClick={() => run("simulate-lockout")}
              disabled={!!actionLoading}
              className="rounded-lg border-4 border-red-500 bg-red-100 p-6 text-left transition-all hover:bg-red-200 active:scale-[0.98] disabled:opacity-50"
            >
              <p className="text-lg font-black text-red-700">Simulate Lockout</p>
              <p className="mt-1 text-sm text-red-600">
                Sets credits to 0. Shows lockout screen.
              </p>
              {actionLoading === "simulate-lockout" && <p className="mt-2 text-xs font-bold">Setting...</p>}
            </button>

            <button
              onClick={() => run("reset-credits")}
              disabled={!!actionLoading}
              className="rounded-lg border-2 border-gray-300 bg-white p-6 text-left transition-all hover:border-black active:scale-[0.98] disabled:opacity-50"
            >
              <p className="text-lg font-black">Reset Credits to 1,000</p>
              <p className="mt-1 text-sm text-gray-500">
                Reset for testing.
              </p>
            </button>
          </div>
        </div>

        {/* Revenue Math */}
        <div className="mt-12 rounded-lg border-2 border-black bg-white p-6">
          <h2 className="text-xl font-black">Revenue Math</h2>
          <div className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span>SMS sent (mock)</span>
              <span className="font-bold">{devStats.stats.total}</span>
            </div>
            <div className="flex justify-between">
              <span>Check-in clicks</span>
              <span className="font-bold text-green-600">{devStats.stats.clicked}</span>
            </div>
            <div className="flex justify-between">
              <span>Simulated revenue (clicks × $50 avg)</span>
              <span className="font-bold text-green-600">${devStats.stats.revenue}</span>
            </div>
            <div className="mt-3 border-t pt-3">
              <div className="flex justify-between">
                <span>TWILIO COST (at $0.008/SMS)</span>
                <span className="font-bold">${(devStats.stats.total * 0.008).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>SHOWLY REVENUE (at $0.03/SMS)</span>
                <span className="font-bold text-green-600">${(devStats.stats.total * 0.03).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>GROSS MARGIN</span>
                <span className="font-bold">{devStats.stats.total > 0 ? "73%" : "—"}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Links */}
        <div className="mt-8 text-center text-sm text-gray-400">
          <p>
            SMS Log: <a href="/dev/sms-log" className="underline hover:text-black">/dev/sms-log</a>
            {" · "}
            Sales Demo: <a href="/demo" className="underline hover:text-black">/demo</a>
            {" · "}
            Client Page: <a href="/c/seed-glam-studio-001" className="underline hover:text-black">/c/seed-glam-studio-001</a>
          </p>
        </div>
      </div>
    </div>
  );
}
