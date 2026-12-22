"use client";
import { startTransition, useActionState, useState, type FormEvent, type ReactNode } from "react";
import type { FormState } from "@/lib/errors";

type Action = (state: FormState, form: FormData) => Promise<FormState>;

/** Submits without the browser clearing the fields, so an error never wipes what was typed. */
export function useForm(action: Action) {
  const [state, dispatch, pending] = useActionState(action, {});
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    startTransition(() => dispatch(form));
  };
  return { state, pending, onSubmit };
}

export function FormError({ message }: { message?: string }) {
  return (
    <p className="error" role="alert">
      {message}
    </p>
  );
}

export function SubmitButton({ pending, children }: { pending: boolean; children: ReactNode }) {
  return (
    <button className="btn btn--ink" type="submit" disabled={pending} aria-busy={pending}>
      {pending ? "One moment…" : children}
    </button>
  );
}

type ActionButtonProps = { action: () => Promise<FormState>; children: ReactNode; confirm?: string; className?: string };

/** Runs an action on click. With `confirm`, a second click on a clear question is needed first. */
export function ActionButton({ action, children, confirm, className = "btn btn--card" }: ActionButtonProps) {
  const [asking, setAsking] = useState(false);
  const [state, dispatch, pending] = useActionState(async () => {
    const result = await action();
    setAsking(false);
    return result;
  }, {} as FormState);
  const run = () => startTransition(() => dispatch());

  if (asking)
    return (
      <div className="grid gap-2" role="group" aria-label={confirm}>
        <p className="help">{confirm}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn--ink" disabled={pending} aria-busy={pending} onClick={run} autoFocus>
            Yes, {typeof children === "string" ? children.toLowerCase() : children}
          </button>
          <button type="button" className="btn btn--card" disabled={pending} onClick={() => setAsking(false)}>
            Cancel
          </button>
        </div>
      </div>
    );
  return (
    <div>
      <button type="button" className={className} disabled={pending} aria-busy={pending} onClick={confirm ? () => setAsking(true) : run}>
        {children}
      </button>
      {state.error && <FormError message={state.error} />}
    </div>
  );
}
