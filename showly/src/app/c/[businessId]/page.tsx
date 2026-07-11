"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function ClientCheckInPage() {
  const { businessId } = useParams<{ businessId: string }>();
  const searchParams = useSearchParams();
  const cid = searchParams.get("cid");
  const phone = searchParams.get("phone");

  const [businessName, setBusinessName] = useState("");
  const [lookupPhone, setLookupPhone] = useState("");
  const [status, setStatus] = useState<"form" | "checked-in" | "opted-out" | "loading" | "error">(
    cid || phone ? "loading" : "form"
  );
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    fetch(`/api/client/lookup?id=${businessId}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.business) setBusinessName(data.business.business_name || "the business");
      })
      .catch(() => setBusinessName("the business"));
  }, [businessId]);

  useEffect(() => {
    if ((cid || phone) && status === "loading") {
      setLookupPhone(phone || "");
      setStatus("form");
    }
  }, [cid, phone, status]);

  async function handleCheckIn() {
    const phoneToUse = lookupPhone || phone;
    if (!phoneToUse && !cid) return;

    setStatus("loading");
    const res = await fetch("/api/checkin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ businessId, cid, phone: phoneToUse }),
    });
    if (res.ok) {
      setStatus("checked-in");
    } else {
      const data = await res.json();
      setErrorMsg(data.error || "Something went wrong");
      setStatus("error");
    }
  }

  async function handleOptOut() {
    const phoneToUse = lookupPhone || phone;
    if (!phoneToUse && !cid) return;

    setStatus("loading");
    const res = await fetch("/api/optout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ businessId, cid, phone: phoneToUse }),
    });
    if (res.ok) {
      setStatus("opted-out");
    } else {
      const data = await res.json();
      setErrorMsg(data.error || "Something went wrong");
      setStatus("error");
    }
  }

  if (status === "checked-in") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <div className="text-8xl text-green-600">&#10003;</div>
        <h1 className="mt-8 text-5xl font-black">You&apos;re in.</h1>
        <p className="mt-4 text-xl text-gray-500">
          {businessName} has been notified.
        </p>
      </div>
    );
  }

  if (status === "opted-out") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <div className="text-8xl text-red-600">&#10007;</div>
        <h1 className="mt-8 text-5xl font-black">Done.</h1>
        <p className="mt-4 text-xl text-gray-500">
          You won&apos;t receive messages from {businessName} anymore.
        </p>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <h1 className="text-5xl font-black">Oops.</h1>
        <p className="mt-4 text-xl text-gray-500">{errorMsg}</p>
        <button
          onClick={() => setStatus("form")}
          className="mt-8 border-4 border-black px-8 py-4 text-lg font-bold"
        >
          Try Again
        </button>
      </div>
    );
  }

  const hasIdentity = !!(cid || phone);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <h1 className="text-5xl font-black">{businessName}</h1>
      <p className="mt-4 text-xl text-gray-500">
        {hasIdentity ? "Tap below." : "Enter your phone number to continue."}
      </p>

      {!hasIdentity && (
        <input
          type="tel"
          placeholder="Your phone number"
          value={lookupPhone}
          onChange={(e) => setLookupPhone(e.target.value)}
          className="mt-10 w-full max-w-sm border-4 border-black bg-white px-6 py-4 text-center text-xl font-bold outline-none placeholder:text-gray-400"
        />
      )}

      <div className="mt-8 flex w-full max-w-sm flex-col gap-4">
        <button
          onClick={handleCheckIn}
          disabled={!hasIdentity && !lookupPhone.trim()}
          className="w-full rounded-2xl bg-green-600 px-8 py-10 text-3xl font-black text-white transition-all duration-200 hover:bg-green-700 active:scale-[0.98] disabled:opacity-30 shadow-lg"
        >
          &#x1F7E2; Tap to Check In
        </button>
        <button
          onClick={handleOptOut}
          disabled={!hasIdentity && !lookupPhone.trim()}
          className="w-full rounded-2xl bg-red-600 px-8 py-10 text-3xl font-black text-white transition-all duration-200 hover:bg-red-700 active:scale-[0.98] disabled:opacity-30 shadow-lg"
        >
          &#x1F6D1; Opt Out / STOP
        </button>
      </div>

      <p className="mt-12 text-xs text-gray-400">Powered by Showly</p>
    </div>
  );
}
