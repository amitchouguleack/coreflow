"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function ClientCheckInPage() {
  const { businessId } = useParams<{ businessId: string }>();
  const [businessName, setBusinessName] = useState("");
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState<"form" | "arrived" | "opted_out" | "error">("form");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    fetch(`/api/client/lookup?id=${businessId}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.business) setBusinessName(data.business.business_name || "the business");
      })
      .catch(() => setBusinessName("the business"));
  }, [businessId]);

  async function handleCheckIn() {
    if (!phone.trim()) return;
    const res = await fetch("/api/client/arrive", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ businessId, phone: phone.trim() }),
    });
    if (res.ok) {
      setStatus("arrived");
    } else {
      const data = await res.json();
      setErrorMsg(data.error || "Something went wrong");
      setStatus("error");
    }
  }

  async function handleOptOut() {
    if (!phone.trim()) return;
    const res = await fetch("/api/client/optout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ businessId, phone: phone.trim() }),
    });
    if (res.ok) {
      setStatus("opted_out");
    } else {
      const data = await res.json();
      setErrorMsg(data.error || "Something went wrong");
      setStatus("error");
    }
  }

  if (status === "arrived") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <div className="text-6xl">&#10003;</div>
        <h1 className="mt-6 text-3xl font-bold">You&apos;re checked in!</h1>
        <p className="mt-2 text-lg text-gray-500">
          Make yourself comfortable. {businessName} has been notified.
        </p>
      </div>
    );
  }

  if (status === "opted_out") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <h1 className="text-3xl font-bold">You&apos;ve been opted out</h1>
        <p className="mt-2 text-lg text-gray-500">
          You will no longer receive text messages from {businessName}.
        </p>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <h1 className="text-3xl font-bold text-red-600">Something went wrong</h1>
        <p className="mt-2 text-gray-500">{errorMsg}</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <h1 className="text-3xl font-bold">{businessName}</h1>
      <p className="mt-2 text-gray-500">Enter your phone number to check in or opt out.</p>

      <input
        type="tel"
        placeholder="+1XXXXXXXXXX"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        className="mt-8 w-full max-w-xs rounded-xl border border-gray-300 px-4 py-3 text-center text-lg outline-none focus:border-black"
      />

      <div className="mt-6 flex gap-4">
        <button
          onClick={handleCheckIn}
          disabled={!phone.trim()}
          className="rounded-xl bg-black px-8 py-3 text-lg font-semibold text-white shadow-lg transition hover:bg-gray-800 active:scale-[0.98] disabled:opacity-50"
        >
          Tap to Check In
        </button>
        <button
          onClick={handleOptOut}
          disabled={!phone.trim()}
          className="rounded-xl border border-gray-300 px-8 py-3 text-lg font-semibold text-gray-500 transition hover:border-red-400 hover:text-red-500 disabled:opacity-50"
        >
          Opt Out
        </button>
      </div>

      <p className="mt-8 text-xs text-gray-400">Powered by Showly</p>
    </div>
  );
}
