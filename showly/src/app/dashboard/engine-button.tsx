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
        className="w-full border-4 border-black bg-black px-6 py-4 text-sm font-bold text-white transition-colors duration-200 hover:bg-white hover:text-black disabled:opacity-50"
      >
        {running ? "Running..." : "Run Engine"}
      </button>
      {result && (
        <p className="mt-3 text-sm text-gray-500">{result}</p>
      )}
    </div>
  );
}
