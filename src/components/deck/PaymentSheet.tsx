"use client";
import { X } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { startChat } from "@/app/actions/chat";
import { fund } from "@/app/actions/requests";
import { FormError } from "@/components/forms";
import { MIN_PART_KOBO } from "@/lib/constants";
import { formatNaira, parseNaira } from "@/lib/money";
import type { FundResult } from "@/lib/payments";

/** crypto.randomUUID is missing on plain http, such as a phone testing over Wi-Fi. */
const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");

type Props = {
  request: { id: string; title: string; ownerName: string; amountKobo: number; fundedKobo: number };
  kind: "part" | "full";
  onClose: (result: FundResult | null) => void;
};

export function PaymentSheet({ request, kind, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const remaining = request.amountKobo - request.fundedKobo;
  const [amount, setAmount] = useState("");
  const [key] = useState(newKey);
  const [result, setResult] = useState<FundResult | null>(null);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    // Without this the browser focuses the close button.
    element?.querySelector<HTMLElement>(kind === "part" ? "#amount" : "#sheet-title")?.focus();
    return () => element?.close();
  }, [kind]);

  const kobo = kind === "full" ? remaining : parseNaira(amount);
  const quick = [0.1, 0.25, 0.5].map((share) => Math.round((remaining * share) / 100_00) * 100_00).filter((value, i, all) => value >= MIN_PART_KOBO && value < remaining && all.indexOf(value) === i);

  const pay = () => {
    if (!kobo) return setError("Enter an amount in naira, like 5,000.");
    setError(undefined);
    startTransition(async () => {
      try {
        const reply = await fund({ requestId: request.id, kind, amountKobo: kobo, idempotencyKey: key });
        if (reply.result) setResult(reply.result);
        else setError(reply.error);
      } catch {
        setError("We couldn't reach the server. Try again; you won't be counted twice.");
      }
    });
  };
  const chat = () =>
    startTransition(async () => {
      const reply = await startChat(result!.contributionId);
      if (reply?.error) setError(reply.error);
    });

  return (
    <dialog
      ref={dialog}
      className="sheet stock"
      aria-labelledby="sheet-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onClose(result);
      }}
      onClick={(event) => event.target === dialog.current && !pending && onClose(result)}
    >
      {result ? (
        <div className="grid gap-4" aria-live="polite">
          <p className="pressed justify-self-start text-3xl">{result.fullyFunded ? "Funded" : "Given"}</p>
          <h2 id="sheet-title" className="text-xl">You gave {formatNaira(result.amountKobo)}</h2>
          <p>
            {result.fullyFunded ? `That covers the rest of “${request.title}”. ` : `It goes towards “${request.title}”. `}
            Open a chat so {request.ownerName} can thank you? They&apos;ll see your first name. Otherwise you stay anonymous.
          </p>
          <p className="help">Demo: no real money moved.</p>
          <FormError message={error} />
          <div className="grid gap-3 sm:grid-cols-2">
            <button type="button" className="btn btn--ink" disabled={pending} aria-busy={pending} onClick={chat}>Open a chat</button>
            <button type="button" className="btn btn--card" disabled={pending} onClick={() => onClose(result)}>Stay anonymous</button>
          </div>
        </div>
      ) : (
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            pay();
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <h2 id="sheet-title" tabIndex={-1} className="text-xl outline-none">{kind === "full" ? "Pay in full" : "Fund part"}</h2>
            <button type="button" className="-mt-2 -mr-2 grid size-11 cursor-pointer place-items-center rounded-card border-0 bg-transparent" aria-label="Close" disabled={pending} onClick={() => onClose(null)}>
              <X size={20} aria-hidden />
            </button>
          </div>
          <p>{request.title}, for {request.ownerName}</p>
          {kind === "full" ? (
            <p className="text-3xl font-semibold tracking-display">{formatNaira(remaining)}</p>
          ) : (
            <div className="field">
              <label htmlFor="amount">Amount in naira</label>
              <input id="amount" className="input fig" inputMode="decimal" autoComplete="off" value={amount} onChange={(event) => setAmount(event.target.value)} aria-describedby="amount-help" />
              <p id="amount-help" className="help">{formatNaira(remaining)} is left. Give any part of it.</p>
              {quick.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {quick.map((value) => (
                    <button key={value} type="button" className="btn btn--card min-h-11 px-4" onClick={() => setAmount((value / 100).toLocaleString("en-NG"))}>
                      {formatNaira(value)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          <FormError message={error} />
          <button className="btn btn--ink" type="submit" disabled={pending} aria-busy={pending}>
            {pending ? "One moment…" : kobo ? `Pay ${formatNaira(kobo)} (demo)` : "Pay (demo)"}
          </button>
          <p className="help">This is a demo. No card is needed and no real money moves.</p>
        </form>
      )}
    </dialog>
  );
}
