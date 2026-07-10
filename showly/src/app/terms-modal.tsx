"use client";

import { useState } from "react";
import { CONFIG } from "./config";

export function TermsModal() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="underline hover:text-gray-600 transition"
      >
        Terms & Conditions
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="relative max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-8 text-left shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold">Terms & Conditions</h2>
              <button
                onClick={() => setOpen(false)}
                className="text-gray-400 hover:text-gray-700 transition text-xl leading-none"
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            <p className="mb-6 text-sm text-gray-400">Last updated: July 2026</p>

            <div className="space-y-5 text-sm leading-relaxed text-gray-600">
              <section>
                <h3 className="mb-1 font-semibold text-gray-900">1. Service</h3>
                <p>{CONFIG.APP_NAME} provides automated SMS appointment reminders and marketing messages via Google Calendar integration. You grant us access to read your calendar events solely to send reminders on your behalf.</p>
              </section>
              <section>
                <h3 className="mb-1 font-semibold text-gray-900">2. Billing</h3>
                <p>Subscription is ${CONFIG.PRICE}/month. You get a {CONFIG.TRIAL_DAYS}-day free trial. If you cancel during the trial, you pay nothing. After the trial, you are charged automatically each month. Cancel anytime and you won&apos;t be charged again. No refunds for partial months.</p>
              </section>
              <section>
                <h3 className="mb-1 font-semibold text-gray-900">3. Cancellation</h3>
                <p>You can cancel from your account dashboard or by emailing us. Your access continues until the end of the current billing period. We do not prorate refunds.</p>
              </section>
              <section>
                <h3 className="mb-1 font-semibold text-gray-900">4. Your Content</h3>
                <p>You own all data you enter (client names, phone numbers, appointment details). We only use it to deliver the service. We do not sell or share your data with third parties.</p>
              </section>
              <section>
                <h3 className="mb-1 font-semibold text-gray-900">5. Compliance</h3>
                <p>You are responsible for ensuring your clients have consented to receive automated text messages. {CONFIG.APP_NAME} provides opt-out (STOP) functionality on every message to help you stay compliant with TCPA and similar regulations.</p>
              </section>
              <section>
                <h3 className="mb-1 font-semibold text-gray-900">6. Limitation of Liability</h3>
                <p>{CONFIG.APP_NAME} is provided &ldquo;as is&rdquo; without warranty. We are not liable for missed appointments, SMS delivery failures, or any indirect damages. Our total liability is capped at the amount you paid us in the prior 12 months.</p>
              </section>
              <section>
                <h3 className="mb-1 font-semibold text-gray-900">7. Changes</h3>
                <p>We may update these terms. We&apos;ll notify you by email if we do. Continued use after changes means you accept the new terms.</p>
              </section>
              <section>
                <h3 className="mb-1 font-semibold text-gray-900">8. Contact</h3>
                <p>Questions? Email us at support@showly.app.</p>
              </section>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
