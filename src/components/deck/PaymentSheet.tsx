"use client";
import { X } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { startChat } from "@/app/actions/chat";
import { fund } from "@/app/actions/requests";
import { FormError } from "@/components/forms";
import { AmountSlider } from "@/components/motion/AmountSlider";
import { burst, tap } from "@/components/motion/burst";
import { RollingNaira } from "@/components/motion/RollingNaira";
import { MIN_PART_KOBO } from "@/lib/constants";
import { formatNaira, parseNaira } from "@/lib/money";
import type { FundResult } from "@/lib/payments";

/** crypto.randomUUID is missing on plain http, such as a phone testing over Wi-Fi. */
const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
const typed = (kobo: number) => (kobo / 100).toLocaleString("en-NG");

type Props = {
  request: { id: string; title: string; ownerName: string; amountKobo: number; fundedKobo: number };
  kind: "part" | "full";
  onClose: (result: FundResult | null) => void;
};

export function PaymentSheet({ request, kind, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const stamp = useRef<HTMLParagraphElement>(null);
  const remaining = request.amountKobo - request.fundedKobo;
  const smallest = Math.min(MIN_PART_KOBO, remaining);
  // Starts at about a quarter, in round hundreds.
  const [amount, setAmount] = useState(() => typed(Math.max(smallest, Math.round(remaining / 4 / 100_00) * 100_00)));
  const [key] = useState(newKey);
  const [result, setResult] = useState<FundResult | null>(null);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    // Without this the browser focuses the close button.
    element?.querySelector<HTMLElement>("#sheet-title")?.focus();
    return () => element?.close();
  }, []);

  useEffect(() => {
    if (!result) return;
    // Timed to the moment the stamp lands.
    const timer = setTimeout(() => {
      tap([20, 40, 30]);
      burst(stamp.current, result.fullyFunded ? 48 : 26);
    }, 290);
    return () => clearTimeout(timer);
  }, [result]);

  const kobo = kind === "full" ? remaining : parseNaira(amount);
  const share = Math.min(1, (kobo ?? 0) / remaining);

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
      className="sheet"
      aria-labelledby="sheet-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onClose(result);
      }}
      onClick={(event) => event.target === dialog.current && !pending && onClose(result)}
    >
      {result ? (
        <div className="grid gap-4" aria-live="polite">
          <div className="lifted">
            <div className="bill grid gap-3 p-6 pb-10">
              <p className="help">{request.title}</p>
              <h2 id="sheet-title" className="text-lg">You gave<br /><RollingNaira kobo={result.amountKobo} from={0} className="fig text-3xl" /></h2>
              <p ref={stamp} className="stamp stamp--slam -mt-2 -rotate-6 justify-self-end text-4xl text-give">{result.fullyFunded ? "Funded" : "Part paid"}</p>
            </div>
          </div>
          <p>
            {result.fullyFunded && "That covers the rest of the bill. "}
            Open a chat so {request.ownerName} can thank you? They&apos;ll see your first name. Otherwise you stay anonymous.
          </p>
          <FormError message={error} />
          <div className="grid grid-cols-2 gap-3">
            <button type="button" className="btn btn--card px-3" disabled={pending} onClick={() => onClose(result)}>Stay anonymous</button>
            <button type="button" className="btn btn--ink px-3" disabled={pending} aria-busy={pending} onClick={chat}>Open a chat</button>
          </div>
          <p className="help">Demo: no real money moved.</p>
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
            <div>
              <h2 id="sheet-title" tabIndex={-1} className="text-2xl outline-none">{kind === "full" ? "Pay it all" : "Pay part"}</h2>
              <p className="help mt-1.5">{request.title}, for {request.ownerName}</p>
            </div>
            <button type="button" className="-mt-2 -mr-2 grid size-11 cursor-pointer place-items-center rounded-card border-0 bg-transparent transition-transform duration-300 hover:rotate-90" aria-label="Close" disabled={pending} onClick={() => onClose(null)}>
              <X size={22} aria-hidden />
            </button>
          </div>
          {/* The figure gets wider the more you give. */}
          <p className="display overflow-hidden text-5xl whitespace-nowrap transition-[font-stretch] duration-300" style={{ fontStretch: `${60 + share * (remaining >= 1_000_000_00 ? 20 : 55)}%` }}>
            {formatNaira(kobo ?? 0)}
          </p>
          {kind === "part" && (
            <>
              <AmountSlider label="Amount to give" kobo={kobo ?? 0} min={smallest} max={remaining} onChange={(value) => setAmount(typed(value))} />
              <div className="field">
                <label htmlFor="amount">Or type it, in naira</label>
                <input id="amount" className="input fig" inputMode="decimal" autoComplete="off" value={amount} onChange={(event) => setAmount(event.target.value)} aria-describedby="amount-help" />
                <p id="amount-help" className="help">
                  {!kobo ? "Any amount helps." : kobo < remaining ? `Leaves ${formatNaira(remaining - kobo)} for someone else to pick.` : kobo === remaining ? "That covers everything left." : `Only ${formatNaira(remaining)} is left.`}
                </p>
              </div>
            </>
          )}
          <FormError message={error} />
          <button className="btn btn--big btn--ink" type="submit" disabled={pending} aria-busy={pending}>
            {pending ? "One moment…" : kobo ? `Pay ${formatNaira(kobo)}` : "Pay"}
          </button>
          <p className="help">This is a demo. No card is needed and no real money moves.</p>
        </form>
      )}
    </dialog>
  );
}
