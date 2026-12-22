"use client";
import { ArrowRight, ArrowUp, Undo2, X } from "lucide-react";
import { animate, AnimatePresence, motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { skip, undo } from "@/app/actions/requests";
import type { RequestItem } from "@/lib/requests";
import type { SwipeAction } from "@/lib/swipe";
import { PaymentSheet } from "./PaymentSheet";
import { RequestCard } from "./RequestCard";
import { SwipeCard, useAnswerStrength } from "./SwipeCard";

/** Washes the whole screen with the colour of the answer you are dragging towards. */
function Wash({ strength, className }: { strength: MotionValue<number>; className: string }) {
  const opacity = useTransform(strength, [0, 1], [0, 0.9]);
  return <motion.div aria-hidden style={{ opacity }} className={`pointer-events-none fixed inset-0 -z-10 ${className}`} />;
}

export function SwipeDeck({ requests }: { requests: RequestItem[] }) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [lastSkipped, setLastSkipped] = useState<number | null>(null);
  const [returned, setReturned] = useState<string | null>(null);
  const [answer, setAnswer] = useState<SwipeAction>("skip");
  const [paying, setPaying] = useState<"part" | "full" | null>(null);
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState<Promise<unknown>>(Promise.resolve());
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const strength = useAnswerStrength(x, y);
  const current = requests[index];
  const finished = !current;

  // Wait for the last skip to be saved, or the next batch could include it again.
  useEffect(() => {
    if (!finished) return;
    let active = true;
    // The pause lets the last card leave the screen first.
    Promise.all([saving, new Promise((done) => setTimeout(done, 450))]).finally(() => active && router.refresh());
    return () => void (active = false);
  }, [finished, router, saving]);

  const leave = (how: SwipeAction) => {
    setAnswer(how);
    setReturned(null);
    setIndex((i) => i + 1);
    animate(x, 0, { duration: 0.35 });
    animate(y, 0, { duration: 0.35 });
  };
  const skipNow = () => {
    setError(undefined);
    setLastSkipped(index);
    setSaving(
      skip(current.id)
        .then((reply) => reply.error && setError(reply.error))
        .catch(() => setError("That skip wasn't saved, so you may see the card again.")),
    );
    leave("skip");
  };
  const goBack = () => {
    if (lastSkipped === null) return;
    const id = requests[lastSkipped].id;
    setSaving(saving.then(() => undo(id)).catch(() => {}));
    setReturned(id);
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

  return (
    <section aria-label="Requests to sponsor" className="mx-auto grid max-w-md gap-8">
      <Wash strength={strength.skip} className="bg-paper-3" />
      <Wash strength={strength.part} className="bg-part" />
      <Wash strength={strength.full} className="bg-give" />
      <div className="relative h-[min(35rem,calc(100dvh-16.5rem))] min-h-80">
        <AnimatePresence custom={answer}>
          {requests.slice(index, index + 3).map((request, depth) => (
            <SwipeCard
              key={request.id}
              depth={depth}
              returning={request.id === returned}
              onSwipe={(action) => (action === "skip" ? skipNow() : setPaying(action))}
              onDrag={(dx, dy) => {
                x.set(dx);
                y.set(dy);
              }}
            >
              <RequestCard request={request} />
            </SwipeCard>
          ))}
        </AnimatePresence>
        {finished && <p role="status" className="grid h-full place-items-center">Looking for more requests…</p>}
      </div>
      <div className="grid grid-cols-[auto_1fr_1fr_1.15fr] gap-2">
        <button type="button" className="btn btn--card px-3.5" aria-label="Undo skip" disabled={lastSkipped === null} onClick={goBack}><Undo2 size={18} className="nudge-back" aria-hidden /></button>
        <button type="button" className="btn btn--card px-2" disabled={finished} onClick={skipNow}><X size={18} className="nudge-back" aria-hidden />Skip</button>
        <button type="button" className="btn btn--card px-2" disabled={finished} onClick={() => setPaying("part")}><ArrowUp size={18} className="nudge-y" aria-hidden />Part</button>
        <button type="button" className="btn btn--ink px-2" disabled={finished} onClick={() => setPaying("full")}>Pay all<ArrowRight size={18} className="nudge-x" aria-hidden /></button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {paying && current && (
        <PaymentSheet
          key={`${current.id}-${paying}`}
          request={current}
          kind={paying}
          onClose={(result) => {
            setPaying(null);
            if (result) {
              setLastSkipped(null);
              leave(paying);
            }
          }}
        />
      )}
    </section>
  );
}
