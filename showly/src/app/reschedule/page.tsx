"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function ReschedulePage() {
  const searchParams = useSearchParams();
  const eventId = searchParams.get("e");
  const businessId = searchParams.get("b");
  const [status, setStatus] = useState<"loading" | "done" | "error">("loading");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!eventId || !businessId) {
      setStatus("error");
      setMsg("Invalid link.");
      return;
    }

    fetch("/api/confirm-action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId, businessId, action: "reschedule" }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.ok) {
          setStatus("done");
          setMsg("Your slot has been released. Contact the business to rebook.");
        } else {
          setStatus("error");
          setMsg(data.error || "Something went wrong.");
        }
      })
      .catch(() => {
        setStatus("error");
        setMsg("Network error. Try again.");
      });
  }, [eventId, businessId]);

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-gray-400">Processing...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <div className={`text-8xl ${status === "done" ? "text-orange-600" : "text-red-600"}`}>
        {status === "done" ? "\u21BA" : "\u2717"}
      </div>
      <h1 className="mt-8 text-5xl font-black">{status === "done" ? "Rescheduled" : "Oops."}</h1>
      <p className="mt-4 text-xl text-gray-500">{msg}</p>
      <p className="mt-12 text-xs text-gray-400">Powered by Showly</p>
    </div>
  );
}
