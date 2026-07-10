"use client";

const CREDIT_PACKS = [
  { credits: 50, label: "50 Credits — $20" },
  { credits: 200, label: "200 Credits — $50" },
  { credits: 500, label: "500 Credits — $100" },
];

export function CreditGauge({ balance, locked }: { balance: number; locked: boolean }) {
  async function buyCredits(credits: number) {
    const res = await fetch("/api/stripe/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ credits }),
    });
    const data = await res.json();
    if (data.url) window.location.href = data.url;
  }

  return (
    <div className={`rounded-2xl border p-6 text-center ${locked ? "border-red-400 bg-red-50" : "border-gray-200"}`}>
      <p className="text-4xl font-bold">{balance}</p>
      <p className="mt-1 text-sm text-gray-400">Credits</p>
      <div className="mt-4 space-y-2">
        {CREDIT_PACKS.map((pack) => (
          <button
            key={pack.credits}
            onClick={() => buyCredits(pack.credits)}
            className="w-full rounded-lg bg-black px-4 py-2 text-xs font-semibold text-white transition hover:bg-gray-800 active:scale-[0.98]"
          >
            {pack.label}
          </button>
        ))}
      </div>
    </div>
  );
}
