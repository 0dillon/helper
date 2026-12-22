"use client";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import type { ReactNode } from "react";

type Props = { children: ReactNode; className?: string; tilt?: number; /** Moves with the scroll: all the way round, or rocking so words stay readable. */ turns?: "round" | "rock" };

/** Slapped on when it comes into view. With a mouse you can pick it up and stick it somewhere else. */
export function Sticker({ children, className = "", tilt = 0, turns }: Props) {
  const still = useReducedMotion();
  const { scrollY } = useScroll();
  const spin = useTransform(scrollY, (y) => (!turns || still ? 0 : turns === "round" ? y * 0.12 : Math.sin(y / 220) * 16));
  return (
    <motion.div
      aria-hidden
      drag
      dragMomentum={false}
      initial={still ? false : { opacity: 0, scale: 2.2, rotate: tilt - 25 }}
      whileInView={{ opacity: 1, scale: 1, rotate: tilt }}
      viewport={{ once: true, amount: 0.5 }}
      transition={{ type: "spring", stiffness: 420, damping: 22 }}
      whileHover={still ? undefined : { scale: 1.08, rotate: tilt + 5 }}
      whileDrag={{ scale: 1.16, rotate: tilt - 6, zIndex: 50 }}
      className={`sticker absolute z-(--z-raised) w-max cursor-grab select-none active:cursor-grabbing pointer-coarse:pointer-events-none ${className}`}
    >
      <motion.div style={{ rotate: spin }}>{children}</motion.div>
    </motion.div>
  );
}

const TONES = { ink: "bg-ink text-danfo", part: "bg-part text-paper", give: "bg-give text-paper", danfo: "bg-danfo text-ink" };

/** A slogan, like the ones across the back of a bus. */
export function Slogan({ children, tone = "ink" }: { children: ReactNode; tone?: keyof typeof TONES }) {
  return <span className={`display block rounded-[10px] border-4 border-bill px-4 pt-2.5 pb-2 text-2xl leading-none [font-stretch:105%] sm:text-3xl ${TONES[tone]}`}>{children}</span>;
}

/** A number plate. */
export function Plate({ code }: { code: string }) {
  return (
    <span className="block rounded-[10px] border-4 border-bill bg-bill">
      <span className="block rounded-[6px] border-2 border-part px-3 pt-1 pb-1.5 text-center leading-none text-part">
        <span className="text-xs font-semibold">Lagos</span>
        <span className="display block text-2xl [font-stretch:92%] sm:text-3xl">{code}</span>
      </span>
    </span>
  );
}

function points(count: number, outer: number, inner: number) {
  return Array.from({ length: count * 2 }, (_, i) => {
    const angle = (i * Math.PI) / count;
    const radius = i % 2 ? inner : outer;
    return `${(60 + radius * Math.sin(angle)).toFixed(1)},${(60 - radius * Math.cos(angle)).toFixed(1)}`;
  }).join(" ");
}
const EDGE = points(16, 59, 50);
const FACE = points(16, 53, 45);

/** A jagged round seal with a naira sign or a short word in it. */
export function Seal({ children, tone = "part", className = "size-28 sm:size-36" }: { children: ReactNode; tone?: keyof typeof TONES; className?: string }) {
  const [, text] = TONES[tone].split(" ");
  return (
    <span className={`relative grid place-items-center ${text} ${className}`}>
      <svg viewBox="0 0 120 120" className="absolute inset-0 -z-10 size-full">
        <polygon points={EDGE} fill="var(--color-bill)" />
        <polygon points={FACE} fill={`var(--color-${tone})`} />
        <circle cx="60" cy="60" r="37" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" />
      </svg>
      <span className="display text-center leading-[0.9]">{children}</span>
    </span>
  );
}
