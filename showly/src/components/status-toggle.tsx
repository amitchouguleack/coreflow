"use client";

import { useEffect, useState } from "react";

type Status = "OPEN" | "CONFIRMED" | "CANCELED" | "ARRIVED";

type Appointment = {
  id: string;
  summary: string;
  start: string;
};

const STATUS_CYCLE: Status[] = ["OPEN", "CONFIRMED", "CANCELED", "ARRIVED"];

function nextStatus(current: Status): Status {
  const idx = STATUS_CYCLE.indexOf(current);
  return STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
}

function getStatusColor(status: Status): string {
  switch (status) {
    case "ARRIVED": return "bg-green-600 text-white";
    case "CONFIRMED": return "bg-blue-600 text-white";
    case "CANCELED": return "bg-red-100 text-red-700";
    case "OPEN": return "bg-gray-100 text-gray-500";
  }
}

function getStatusLabel(status: Status): string {
  switch (status) {
    case "ARRIVED": return "Arrived";
    case "CONFIRMED": return "Confirmed";
    case "CANCELED": return "Canceled";
    case "OPEN": return "Open";
  }
}

export function StatusToggle() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/appointments")
      .then((r) => r.json())
      .then((data) => setAppointments(data.appointments || []))
      .finally(() => setLoading(false));
  }, []);

  function getCurrentStatus(summary: string): Status {
    const match = summary.match(/^\[(CONFIRMED|CANCELED|ARRIVED)\]/);
    return match ? (match[1] as Status) : "OPEN";
  }

  function getCleanName(summary: string): string {
    return summary.replace(/^\[?(CONFIRMED|CANCELED|ARRIVED|REMIND)\]?\s*/i, "").trim();
  }

  function formatTime(iso: string) {
    try {
      return new Date(iso).toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
      });
    } catch {
      return iso;
    }
  }

  async function toggle(eventId: string, currentStatus: Status) {
    const newStatus = nextStatus(currentStatus);
    const tag = newStatus === "OPEN" ? "[OPEN]" : `[${newStatus}]`;

    setToggling(eventId);
    await fetch("/api/appointment/toggle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId, tag }),
    });

    setAppointments((prev) =>
      prev.map((a) => {
        if (a.id !== eventId) return a;
        const clean = getCleanName(a.summary);
        return { ...a, summary: tag === "[OPEN]" ? clean : `${tag} ${clean}` };
      })
    );
    setToggling(null);
  }

  if (loading) return <p className="text-sm text-gray-400">Loading...</p>;
  if (appointments.length === 0)
    return <p className="text-sm text-gray-400">No appointments today.</p>;

  return (
    <div className="space-y-3">
      {appointments.map((appt) => {
        const status = getCurrentStatus(appt.summary);
        const name = getCleanName(appt.summary);
        const isToggling = toggling === appt.id;

        return (
          <div
            key={appt.id}
            className="flex items-center justify-between rounded-lg border-2 border-gray-100 px-4 py-3 transition-colors hover:border-gray-200"
          >
            <div className="flex-1">
              <p className="text-sm font-bold">{name}</p>
              <p className="text-xs text-gray-400">{formatTime(appt.start)}</p>
            </div>

            <button
              onClick={() => toggle(appt.id, status)}
              disabled={isToggling}
              className={`ml-4 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold transition-all duration-200 active:scale-95 disabled:opacity-50 ${getStatusColor(status)}`}
            >
              <span
                className={`inline-block h-2 w-2 rounded-full ${
                  status === "ARRIVED"
                    ? "bg-green-300"
                    : status === "CONFIRMED"
                    ? "bg-blue-300"
                    : status === "CANCELED"
                    ? "bg-red-300"
                    : "bg-gray-300"
                }`}
              />
              {getStatusLabel(status)}
              <svg
                className="h-3 w-3 opacity-50"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          </div>
        );
      })}
    </div>
  );
}
