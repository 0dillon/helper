"use client";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";

/** Painted sunburst that turns as the page scrolls. Fills the nearest positioned parent; colour comes from the text colour. */
export function Rays({ className = "", at = "50% 50%" }: { className?: string; at?: string }) {
  const still = useReducedMotion();
  const { scrollY } = useScroll();
  const rotate = useTransform(scrollY, (y) => (still ? 0 : y * 0.02));
  const [left, top] = at.split(" ");
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 -z-10 overflow-clip ${className}`}>
      <motion.div style={{ rotate, left, top }} className="rays absolute -mt-[110vmax] -ml-[110vmax] size-[220vmax]" />
    </div>
  );
}
