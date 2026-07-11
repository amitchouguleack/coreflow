"use client";

import { useFormState, useFormStatus } from "react-dom";
import { sendText } from "./actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full border-4 border-black bg-black px-6 py-4 text-sm font-bold text-white transition-colors duration-200 hover:bg-white hover:text-black disabled:opacity-50"
    >
      {pending ? "Sending..." : "Send Text"}
    </button>
  );
}

export function SendTextForm() {
  const [state, action] = useFormState(sendText, null);

  return (
    <form action={action} className="mt-6 space-y-4">
      <div>
        <label htmlFor="textContent" className="block text-sm font-bold text-black">
          Message
        </label>
        <textarea
          id="textContent"
          name="textContent"
          rows={3}
          required
          className="mt-2 w-full border-2 border-black bg-white px-4 py-3 text-sm outline-none placeholder:text-gray-400"
          placeholder="Your message..."
        />
      </div>
      <div>
        <label htmlFor="targetNumber" className="block text-sm font-bold text-black">
          Phone Number
        </label>
        <input
          id="targetNumber"
          name="targetNumber"
          type="tel"
          required
          className="mt-2 w-full border-2 border-black bg-white px-4 py-3 text-sm outline-none placeholder:text-gray-400"
          placeholder="+1XXXXXXXXXX"
        />
      </div>
      <SubmitButton />
      {state?.error && (
        <p className="text-sm text-gray-500">{state.error}</p>
      )}
      {state?.success && (
        <p className="text-sm text-gray-500">Sent!</p>
      )}
    </form>
  );
}
