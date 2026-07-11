"use client";

import { useState } from "react";

interface ConnectGoogleButtonProps {
  connected?: boolean;
}

export function ConnectGoogleButton({ connected = false }: ConnectGoogleButtonProps) {
  const [loading, setLoading] = useState(false);

  function handleConnect() {
    setLoading(true);
    window.location.href = "/api/auth/callback";
  }

  if (connected) {
    return (
      <div className="flex items-center gap-3">
        <div className="h-3 w-3 rounded-full bg-black" />
        <span className="text-sm font-bold text-black">Google Calendar Connected</span>
      </div>
    );
  }

  return (
    <button
      onClick={handleConnect}
      disabled={loading}
      className="w-full border-4 border-black bg-black px-8 py-5 text-lg font-bold text-white transition-colors duration-200 hover:bg-white hover:text-black active:scale-[0.98] disabled:opacity-50"
    >
      {loading ? "Connecting..." : "Connect Google Calendar"}
    </button>
  );
}
