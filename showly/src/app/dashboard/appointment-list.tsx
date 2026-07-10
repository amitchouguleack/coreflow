"use client";

import { useEffect, useState } from "react";

type Appointment = {
  id: string;
  summary: string;
  start: string;
  description: string;
};

export function AppointmentList() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/appointments")
      .then((r) => r.json())
      .then((data) => setAppointments(data.appointments || []))
      .finally(() => setLoading(false));
  }, []);

  async function toggleStatus(eventId: string, tag: string) {
    await fetch("/api/appointment/toggle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId, tag }),
    });
    setAppointments((prev) =>
      prev.map((a) => {
        if (a.id !== eventId) return a;
        const clean = a.summary.replace(/^\[?(CONFIRMED|CANCELED|ARRIVED)\]?\s*/i, "").trim();
        return { ...a, summary: tag === "[OPEN]" ? clean : `${tag} ${clean}` };
      })
    );
  }

  function getCurrentTag(summary: string): string {
    const match = summary.match(/^\[(CONFIRMED|CANCELED|ARRIVED)\]/);
    return match ? match[1] : "OPEN";
  }

  function formatTime(iso: string) {
    try {
      return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    } catch {
      return iso;
    }
  }

  if (loading) return <p className="mt-4 text-sm text-gray-400">Loading appointments...</p>;
  if (appointments.length === 0) return <p className="mt-4 text-sm text-gray-400">No appointments today.</p>;

  return (
    <div className="mt-4 space-y-3">
      {appointments.map((appt) => {
        const tag = getCurrentTag(appt.summary);
        const cleanSummary = appt.summary.replace(/^\[?(CONFIRMED|CANCELED|ARRIVED)\]?\s*/i, "").trim();

        return (
          <div key={appt.id} className="flex items-center justify-between rounded-xl border border-gray-200 p-4">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium truncate">{cleanSummary || appt.summary}</p>
              <p className="text-xs text-gray-400">{formatTime(appt.start)}</p>
            </div>
            <div className="ml-4 flex items-center gap-2">
              <span className={`text-xs font-semibold uppercase ${tag === "ARRIVED" ? "text-green-600" : tag === "CANCELED" ? "text-red-500" : "text-gray-400"}`}>
                {tag}
              </span>
              <div className="flex gap-1">
                {tag !== "ARRIVED" && (
                  <button
                    onClick={() => toggleStatus(appt.id, "[ARRIVED]")}
                    className="rounded-lg bg-green-100 px-3 py-1.5 text-xs font-medium text-green-700 transition hover:bg-green-200"
                  >
                    Arrived
                  </button>
                )}
                {tag !== "CANCELED" && (
                  <button
                    onClick={() => toggleStatus(appt.id, "[CANCELED]")}
                    className="rounded-lg bg-red-100 px-3 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-200"
                  >
                    Cancel
                  </button>
                )}
                {tag !== "OPEN" && (
                  <button
                    onClick={() => toggleStatus(appt.id, "[OPEN]")}
                    className="rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-600 transition hover:bg-gray-200"
                  >
                    Undo
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
