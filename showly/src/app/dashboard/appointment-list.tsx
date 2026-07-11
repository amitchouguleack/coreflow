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

  if (loading) return <p className="mt-4 text-sm text-gray-400">Loading...</p>;
  if (appointments.length === 0) return <p className="mt-4 text-sm text-gray-400">No appointments today.</p>;

  return (
    <div className="mt-6 space-y-4">
      {appointments.map((appt) => {
        const tag = getCurrentTag(appt.summary);
        const cleanSummary = appt.summary.replace(/^\[?(CONFIRMED|CANCELED|ARRIVED)\]?\s*/i, "").trim();

        return (
          <div key={appt.id} className="flex items-center justify-between border-b-2 border-black pb-4">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">{cleanSummary || appt.summary}</p>
              <p className="text-xs text-gray-400">{formatTime(appt.start)}</p>
            </div>
            <div className="ml-4 flex items-center gap-2">
              <span className={`text-xs font-bold uppercase ${tag === "ARRIVED" ? "text-black" : "text-gray-400"}`}>
                {tag}
              </span>
              <div className="flex gap-1">
                {tag !== "ARRIVED" && (
                  <button
                    onClick={() => toggleStatus(appt.id, "[ARRIVED]")}
                    className="border border-black px-3 py-1 text-xs font-bold text-black transition-colors duration-200 hover:bg-black hover:text-white"
                  >
                    Arrived
                  </button>
                )}
                {tag !== "CANCELED" && (
                  <button
                    onClick={() => toggleStatus(appt.id, "[CANCELED]")}
                    className="border border-gray-300 px-3 py-1 text-xs font-bold text-gray-400 transition-colors duration-200 hover:border-black hover:text-black"
                  >
                    Cancel
                  </button>
                )}
                {tag !== "OPEN" && (
                  <button
                    onClick={() => toggleStatus(appt.id, "[OPEN]")}
                    className="border border-gray-300 px-3 py-1 text-xs font-bold text-gray-400 transition-colors duration-200 hover:border-black hover:text-black"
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
