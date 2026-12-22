"use client";
import { report } from "@/app/actions/chat";
import { REPORT_REASONS } from "@/lib/constants";
import { FormError, SubmitButton, useForm } from "./forms";

export function ReportForm({ target, label }: { target: { requestId: string } | { chatId: string }; label: string }) {
  const { state, pending, onSubmit } = useForm(report.bind(null, target));
  if (state.ok) return <p role="status">Thanks. An admin will look at it.</p>;
  return (
    <details>
      <summary className="link">{label}</summary>
      <form onSubmit={onSubmit} className="mt-2 grid max-w-sm gap-3">
        <div className="field">
          <label htmlFor="report-reason">What&apos;s wrong?</label>
          <select id="report-reason" name="reason" className="input" defaultValue="" required>
            <option value="" disabled>Choose one</option>
            {REPORT_REASONS.map((reason) => <option key={reason}>{reason}</option>)}
          </select>
        </div>
        <FormError message={state.error} />
        <SubmitButton pending={pending}>Send report</SubmitButton>
      </form>
    </details>
  );
}
