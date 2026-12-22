"use client";
import { ArrowRight, ArrowUp, Undo2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { skip, undo } from "@/app/actions/requests";
import type { RequestItem } from "@/lib/requests";
import { PaymentSheet } from "./PaymentSheet";
import { RequestCard } from "./RequestCard";
import { SwipeCard } from "./SwipeCard";

export function SwipeDeck({ requests }: { requests: RequestItem[] }) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [lastSkipped, setLastSkipped] = useState<number | null>(null);
  const [paying, setPaying] = useState<"part" | "full" | null>(null);
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState<Promise<unknown>>(Promise.resolve());
  const current = requests[index];
  const finished = !current;

  // Wait for the last skip to be saved, or the next batch could include it again.
  useEffect(() => {
    if (!finished) return;
    let active = true;
    saving.finally(() => active && router.refresh());
    return () => void (active = false);
  }, [finished, router, saving]);

  const recordSkip = () => {
    setError(undefined);
    setLastSkipped(index);
    const request = skip(current.id)
      .then((reply) => reply.error && setError(reply.error))
      .catch(() => setError("That skip wasn't saved, so you may see the card again."));
    setSaving(request);
  };
  const next = () => setIndex((i) => i + 1);
  const skipNow = () => {
    recordSkip();
    next();
  };
  const goBack = () => {
    if (lastSkipped === null) return;
    const id = requests[lastSkipped].id;
    setSaving(saving.then(() => undo(id)).catch(() => {}));
    setIndex(lastSkipped);
    setLastSkipped(null);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!current || paying || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "ArrowLeft") skipNow();
      else if (event.key === "ArrowUp") setPaying("part");
      else if (event.key === "ArrowRight") setPaying("full");
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (finished) return <p role="status" className="help py-16 text-center">Looking for more requests…</p>;

  return (
    <section aria-label="Requests to sponsor" className="mx-auto grid max-w-md gap-7">
      <div className="relative h-[min(34rem,calc(100dvh-16.25rem))] min-h-80">
        {requests.slice(index, index + 3).map((request, depth) => (
          <div key={request.id} className="absolute inset-0" style={{ zIndex: 3 - depth, transform: `translateY(${depth * 8}px) rotate(${[0, 1.6, -1.4][depth]}deg)` }} inert={depth > 0}>
            <SwipeCard
              onSwipe={(action) => {
                if (action === "skip") {
                  recordSkip();
                  return true;
                }
                setPaying(action);
                return false;
              }}
              onGone={next}
            >
              <RequestCard request={request} />
            </SwipeCard>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-[auto_1fr_1fr_1fr] gap-2">
        <button type="button" className="btn btn--card px-3" aria-label="Undo skip" disabled={lastSkipped === null} onClick={goBack}><Undo2 size={18} aria-hidden /></button>
        <button type="button" className="btn btn--card px-2" onClick={skipNow}><X size={18} aria-hidden />Skip</button>
        <button type="button" className="btn btn--card px-2" onClick={() => setPaying("part")}><ArrowUp size={18} aria-hidden />Part</button>
        <button type="button" className="btn btn--ink px-2" onClick={() => setPaying("full")}><ArrowRight size={18} aria-hidden />In full</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {paying && (
        <PaymentSheet
          key={`${current.id}-${paying}`}
          request={current}
          kind={paying}
          onClose={(result) => {
            setPaying(null);
            if (result) {
              setLastSkipped(null);
              next();
            }
          }}
        />
      )}
    </section>
  );
}
