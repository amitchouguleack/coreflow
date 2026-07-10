"use client";

import { useState } from "react";

export function EngineButton() {
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  async function handleRun() {
    setRunning(true);
    setResult(null);

    try {
      const res = await fetch("/api/engine", { method: "POST" });
      const data = await res.json();
      if (data.error) {
        setResult(`Error: ${data.error}`);
      } else if (data.processed === 0) {
        setResult(data.message || "No pending entries");
      } else {
        setResult(`Processed ${data.processed} entries`);
      }
    } catch {
      setResult("Error: request failed");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="mt-6">
      <button
        onClick={handleRun}
        disabled={running}
        className="rounded-xl bg-green-700 px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-green-600 active:scale-[0.98] disabled:opacity-50"
      >
        {running ? "Running..." : "Run Engine"}
      </button>
      {result && (
        <p className="mt-2 text-sm text-gray-500">{result}</p>
      )}
    </div>
  );
}
