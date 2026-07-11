"use client";

import { useUser } from "@clerk/nextjs";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CONFIG } from "@/app/config";

type Account = {
  id: string;
  email: string;
  business_name: string | null;
  business_type: string | null;
  google_refresh_token: string | null;
  twilio_phone: string | null;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  status: string | null;
  texts_sent: number;
};

export default function DashboardPage() {
  const { user, isLoaded } = useUser();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [account, setAccount] = useState<Account | null>(null);
  const legalError = searchParams.get("error") === "legal-disclaimer-required";
  const [businessName, setBusinessName] = useState("");
  const [businessType, setBusinessType] = useState<string>(CONFIG.INDUSTRIES[0]);
  const [legalAccepted, setLegalAccepted] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoaded) return;
    if (!user) {
      router.push("/");
      return;
    }
    fetch("/api/setup?check=1")
      .then((r) => r.json())
      .then((data) => {
        setAccount(data.account ?? null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [isLoaded, user, router]);

  if (!isLoaded || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-gray-400">Loading...</p>
      </div>
    );
  }

  const isConnected = account?.google_refresh_token;

  if (!isConnected) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
        <h1 className="text-3xl font-bold">2 clicks left</h1>
        <form
          action="/api/setup"
          method="POST"
          className="mt-8 flex w-full max-w-sm flex-col gap-4"
        >
          <input
            type="text"
            name="business_name"
            placeholder="Business name"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            required
            className="w-full rounded-xl border border-gray-300 px-4 py-3 text-center text-lg outline-none focus:border-black"
          />
          <select
            name="business_type"
            value={businessType}
            onChange={(e) => setBusinessType(e.target.value)}
            className="w-full rounded-xl border border-gray-300 px-4 py-3 text-center text-lg outline-none focus:border-black"
          >
            {CONFIG.INDUSTRIES.map((i) => (
              <option key={i}>{i}</option>
            ))}
          </select>
          {legalError && (
            <p className="text-sm font-medium text-red-500">
              You must accept the legal disclaimer to continue.
            </p>
          )}
          <label className="flex items-start gap-3 text-left text-sm text-gray-500">
            <input
              type="checkbox"
              name="legal_disclaimer"
              checked={legalAccepted}
              onChange={(e) => setLegalAccepted(e.target.checked)}
              required
              className="mt-0.5 h-4 w-4 rounded border-gray-300 text-black focus:ring-black"
            />
            <span>
              By connecting, I verify that all customer contacts imported have explicitly
              opted in to receive service communications and automated marketing promotions
              from this business entity. I understand that message and data rates may apply.
            </span>
          </label>
          <button
            type="submit"
            disabled={!legalAccepted}
            className="rounded-xl bg-black px-8 py-4 text-lg font-semibold text-white shadow-lg transition hover:bg-gray-800 active:scale-[0.98] disabled:opacity-30 disabled:cursor-not-allowed"
          >
            Connect Google Calendar
          </button>
        </form>
      </div>
    );
  }

  const saved = Math.floor((account?.texts_sent ?? 0) * 0.6 * 50);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <h1 className="text-3xl font-bold">Showly is on duty</h1>
      <p className="mt-4 text-lg text-gray-600">
        We text your clients 3 times daily. Do nothing.
      </p>
      <div className="mt-8 flex gap-8 text-center">
        <div>
          <p className="text-3xl font-bold">{account?.texts_sent ?? 0}</p>
          <p className="text-sm text-gray-400">Texts</p>
        </div>
        <div>
          <p className="text-3xl font-bold">
            {Math.floor((account?.texts_sent ?? 0) * 0.6)}
          </p>
          <p className="text-sm text-gray-400">Shows</p>
        </div>
        <div>
          <p className="text-3xl font-bold">${saved}</p>
          <p className="text-sm text-gray-400">Saved</p>
        </div>
      </div>
      <p className="mt-4 text-xs text-gray-400">
        {account?.twilio_phone ?? "Phone pending"}
      </p>
    </div>
  );
}
