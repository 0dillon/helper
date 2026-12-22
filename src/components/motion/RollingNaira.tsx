"use client";
import { useMotionValueEvent, useReducedMotion, useSpring } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { formatNaira } from "@/lib/money";

/** Counts to each new amount. `from` makes it count up when it first appears. */
export function RollingNaira({ kobo, from, className }: { kobo: number; from?: number; className?: string }) {
  const text = useRef<HTMLSpanElement>(null);
  const still = useReducedMotion();
  const [first] = useState(from ?? kobo);
  const spring = useSpring(first, { stiffness: 130, damping: 24 });
  useEffect(() => {
    if (still) spring.jump(kobo);
    else spring.set(kobo);
  }, [kobo, spring, still]);
  useMotionValueEvent(spring, "change", (value) => {
    // Whole naira while it moves, then the exact amount.
    if (text.current) text.current.textContent = formatNaira(Math.abs(value - kobo) < 100 ? kobo : Math.round(value / 100) * 100);
  });
  return (
    <span className={className}>
      <span className="visually-hidden">{formatNaira(kobo)}</span>
      <span ref={text} aria-hidden>{formatNaira(first)}</span>
    </span>
  );
}
