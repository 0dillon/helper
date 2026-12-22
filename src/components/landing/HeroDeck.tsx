"use client";
import { ArrowRight, ArrowUp, X } from "lucide-react";
import { AnimatePresence } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { SwipeCard } from "@/components/deck/SwipeCard";
import { burst, tap } from "@/components/motion/burst";
import { RollingNaira } from "@/components/motion/RollingNaira";
import type { SwipeAction } from "@/lib/swipe";
import { BillFace } from "./BillFace";
import { SAMPLES, totalOf } from "./samples";

/** The real deck, with sample bills, so visitors can use the product before signing up. */
export function HeroDeck() {
  const [index, setIndex] = useState(0);
  const [stamped, setStamped] = useState<"part" | "full" | null>(null);
  const [leaving, setLeaving] = useState<SwipeAction>("skip");
  const [covered, setCovered] = useState(0);
  const stamp = useRef<HTMLSpanElement>(null);

  const answer = (action: SwipeAction) => {
    if (stamped) return;
    setLeaving(action);
    if (action === "skip") return setIndex((i) => i + 1);
    const total = totalOf(SAMPLES[index % SAMPLES.length]);
    setCovered((sum) => sum + (action === "full" ? total : total / 2));
    setStamped(action);
  };

  useEffect(() => {
    if (!stamped) return;
    const land = setTimeout(() => {
      tap(20);
      burst(stamp.current, stamped === "full" ? 40 : 20);
    }, 290);
    const next = setTimeout(() => {
      setStamped(null);
      setIndex((i) => i + 1);
    }, 1350);
    return () => {
      clearTimeout(land);
      clearTimeout(next);
    };
  }, [stamped]);

  return (
    <div className="mx-auto w-full max-w-[23rem]">
      <div className="relative h-[25rem]">
        <AnimatePresence custom={leaving}>
          {[0, 1, 2].map((depth) => (
            <SwipeCard key={index + depth} depth={depth} sidewaysOnly onSwipe={answer}>
              <BillFace bill={SAMPLES[(index + depth) % SAMPLES.length]}>
                <div className="h-0 text-right">
                  {depth === 0 && stamped && (
                    <span ref={stamp} className={`stamp stamp--slam relative -top-3 -rotate-8 bg-bill/90 text-4xl ${stamped === "full" ? "text-give" : "text-part"}`}>
                      {stamped === "full" ? "Funded" : "Half paid"}
                    </span>
                  )}
                </div>
              </BillFace>
            </SwipeCard>
          ))}
        </AnimatePresence>
      </div>
      <div className="relative z-(--z-raised) mt-9 grid grid-cols-3 gap-2">
        <button type="button" className="btn btn--card px-2" onClick={() => answer("skip")}><X size={18} className="nudge-back" aria-hidden />Skip</button>
        <button type="button" className="btn btn--card px-2" onClick={() => answer("part")}><ArrowUp size={18} className="nudge-y" aria-hidden />Half</button>
        <button type="button" className="btn btn--card px-2" onClick={() => answer("full")}>All<ArrowRight size={18} className="nudge-x" aria-hidden /></button>
      </div>
      <p className="mt-4 text-center text-sm" aria-live="polite">
        {covered === 0 ? "Go on, swipe one. These are samples." : <>You&apos;ve picked <RollingNaira kobo={covered} from={0} className="fig" /> of sample bills.</>}
      </p>
    </div>
  );
}
