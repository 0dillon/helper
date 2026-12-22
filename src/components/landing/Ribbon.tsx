"use client";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { useRef } from "react";

const BILLS = ["School fees", "Light bill", "House rent", "Hospital", "Gen repair", "Foodstuff", "New glasses", "Textbooks"];

/** Slides only while the page scrolls, so it never moves on its own. */
export function Ribbon() {
  const box = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: box, offset: ["start end", "end start"] });
  const x = useTransform(useSpring(scrollYProgress, { stiffness: 90, damping: 22 }), [0, 1], still ? ["-8%", "-8%"] : ["0%", "-42%"]);
  return (
    <div ref={box} className="relative z-(--z-base) -mx-4 -rotate-2 overflow-hidden bg-ink py-3 text-danfo" aria-label={`People post ${BILLS.join(", ").toLowerCase()} and more`} role="img">
      <div className="border-y-[5px] border-danfo py-3">
        <motion.div style={{ x }} className="display flex w-max gap-10 text-4xl whitespace-nowrap sm:text-6xl">
          {[...BILLS, ...BILLS].map((bill, i) => <span key={i} style={{ fontStretch: i % 2 ? "62%" : "130%" }}>{bill}</span>)}
        </motion.div>
      </div>
    </div>
  );
}
