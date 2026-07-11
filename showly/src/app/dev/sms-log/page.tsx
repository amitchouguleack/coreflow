"use client";

import { useState, useEffect } from "react";

type SmsEntry = {
  id: string;
  to: string;
  from: string;
  body: string;
  timestamp: string;
  clicked: boolean;
  clickedAt: string | null;
  type: string;
  customerName?: string;
};

type Stats = {
  total: number;
  clicked: number;
  revenue: number;
};

export default function SmsLogPage() {
  const [log, setLog] = useState<SmsEntry[]>([]);
  const [stats, setStats] = useState<Stats>({ total: 0, clicked: 0, revenue: 0 });
  const [loading, setLoading] = useState(true);

  async function refresh() {
    const res = await fetch("/api/dev/sms-log");
    const data = await res.json();
    setLog(data.log || []);
    setStats(data.stats || { total: 0, clicked: 0, revenue: 0 });
    setLoading(false);
  }

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 2000);
    return () => clearInterval(interval);
  }, []);

  async function simulateClick(id: string) {
    await fetch("/api/dev/sms-log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "click", id }),
    });
    refresh();
  }

  async function clearLog() {
    await fetch("/api/dev/sms-log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "clear" }),
    });
    refresh();
  }

  function getTypeColor(type: string) {
    switch (type) {
      case "blast": return "bg-yellow-100 text-yellow-800 border-yellow-300";
      case "lockdown": return "bg-blue-100 text-blue-800 border-blue-300";
      case "reminder": return "bg-purple-100 text-purple-800 border-purple-300";
      default: return "bg-gray-100 text-gray-800 border-gray-300";
    }
  }

  function formatTime(ts: string) {
    return new Date(ts).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
    });
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black">SMS Log</h1>
            <p className="text-sm text-gray-500">Mock mode — no real SMS sent. Click buttons to simulate.</p>
          </div>
          <a href="/dev" className="text-sm font-bold text-gray-500 underline hover:text-black">
            Back to Dev Dashboard
          </a>
        </div>

        {/* Stats Bar */}
        <div className="mt-6 grid grid-cols-3 gap-4">
          <div className="rounded-lg border-2 border-black bg-white p-4 text-center">
            <p className="text-3xl font-black">{stats.total}</p>
            <p className="text-xs font-bold uppercase tracking-widest text-gray-400">SMS Sent</p>
          </div>
          <div className="rounded-lg border-2 border-green-600 bg-green-50 p-4 text-center">
            <p className="text-3xl font-black text-green-600">{stats.clicked}</p>
            <p className="text-xs font-bold uppercase tracking-widest text-gray-400">Check-ins</p>
          </div>
          <div className="rounded-lg border-2 border-black bg-black p-4 text-center">
            <p className="text-3xl font-black text-white">${stats.revenue}</p>
            <p className="text-xs font-bold uppercase tracking-widest text-gray-400 text-gray-300">Revenue Sim</p>
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            onClick={clearLog}
            className="rounded border border-red-300 px-4 py-2 text-xs font-bold text-red-600 hover:bg-red-50"
          >
            Clear Log
          </button>
        </div>

        {/* SMS List */}
        {loading ? (
          <p className="mt-8 text-center text-gray-400">Loading...</p>
        ) : log.length === 0 ? (
          <div className="mt-16 text-center">
            <p className="text-xl text-gray-400">No SMS sent yet.</p>
            <p className="mt-2 text-sm text-gray-400">
              Go to <a href="/dev" className="underline">/dev</a> and trigger a blast.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {log.map((entry) => (
              <div
                key={entry.id}
                className={`rounded-lg border-2 bg-white p-4 transition-all ${
                  entry.clicked ? "border-green-500 bg-green-50" : "border-gray-200"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full border px-2 py-0.5 text-xs font-bold ${getTypeColor(entry.type)}`}>
                        {entry.type}
                      </span>
                      <span className="text-xs text-gray-400">{formatTime(entry.timestamp)}</span>
                      {entry.clicked && (
                        <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-700">
                          CLICKED
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm font-bold">
                      {entry.customerName || "Customer"} → {entry.to}
                    </p>
                    <p className="mt-2 whitespace-pre-wrap rounded bg-gray-50 p-3 text-sm text-gray-700">
                      {entry.body}
                    </p>
                  </div>
                </div>
                {!entry.clicked && entry.body.includes("Check In") && (
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => simulateClick(entry.id)}
                      className="rounded-lg bg-green-600 px-6 py-3 text-sm font-bold text-white hover:bg-green-700 active:scale-95"
                    >
                      🟢 Simulate Check In Click
                    </button>
                  </div>
                )}
                {!entry.clicked && entry.body.includes("Confirm") && (
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => simulateClick(entry.id)}
                      className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-700 active:scale-95"
                    >
                      ✅ Simulate Confirm Click
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
