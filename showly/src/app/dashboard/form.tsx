"use client";

import { useFormState, useFormStatus } from "react-dom";
import { sendText } from "./actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-xl bg-black px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-gray-800 active:scale-[0.98] disabled:opacity-50"
    >
      {pending ? "Sending..." : "Send"}
    </button>
  );
}

export function SendTextForm() {
  const [state, action] = useFormState(sendText, null);

  return (
    <form action={action} className="mt-6 space-y-4">
      <div>
        <label htmlFor="textContent" className="block text-sm font-medium text-gray-700">
          Text Content
        </label>
        <textarea
          id="textContent"
          name="textContent"
          rows={3}
          required
          className="mt-1 w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-black"
          placeholder="Your message..."
        />
      </div>
      <div>
        <label htmlFor="targetNumber" className="block text-sm font-medium text-gray-700">
          Target Number
        </label>
        <input
          id="targetNumber"
          name="targetNumber"
          type="tel"
          required
          className="mt-1 w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-black"
          placeholder="+1XXXXXXXXXX"
        />
      </div>
      <SubmitButton />
      {state?.error && (
        <p className="text-sm text-red-500">{state.error}</p>
      )}
      {state?.success && (
        <p className="text-sm text-green-500">Saved!</p>
      )}
    </form>
  );
}
