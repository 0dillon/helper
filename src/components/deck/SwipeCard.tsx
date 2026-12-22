"use client";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useRef, type ReactNode } from "react";
import { decideSwipe, type SwipeAction } from "@/lib/swipe";

const HINTS: { action: SwipeAction; label: string; place: string }[] = [
  { action: "skip", label: "Skip", place: "top-6 right-5" },
  { action: "full", label: "Pay in full", place: "top-6 left-5" },
  { action: "part", label: "Fund part", place: "bottom-8 left-1/2 -translate-x-1/2" },
];

type Props = {
  children: ReactNode;
  className?: string;
  /** Sideways only, so a card on a long page doesn't trap a thumb that is trying to scroll. */
  sidewaysOnly?: boolean;
  /** Return true to send the card away, or false to let it settle back in place. */
  onSwipe: (action: SwipeAction) => boolean;
  onGone: () => void;
};

export function SwipeCard({ children, className = "", sidewaysOnly = false, onSwipe, onGone }: Props) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const still = useReducedMotion();
  const rotate = useTransform(x, [-300, 300], still ? [0, 0] : [-12, 12]);
  const strength = {
    skip: useTransform(() => (Math.abs(x.get()) > Math.abs(y.get()) ? Math.min(Math.max(-x.get() / 110, 0), 1) : 0)),
    full: useTransform(() => (Math.abs(x.get()) > Math.abs(y.get()) ? Math.min(Math.max(x.get() / 110, 0), 1) : 0)),
    part: useTransform(() => (Math.abs(y.get()) >= Math.abs(x.get()) ? Math.min(Math.max(-y.get() / 110, 0), 1) : 0)),
  };
  const dragged = useRef(false);

  return (
    <motion.div
      className={`stock absolute inset-0 cursor-grab overflow-hidden select-none active:cursor-grabbing ${className}`}
      style={{ x, y, rotate }}
      drag={sidewaysOnly ? "x" : true}
      dragMomentum={false}
      onPointerDown={() => (dragged.current = false)}
      onDragStart={() => (dragged.current = true)}
      onClickCapture={(event) => {
        // Letting go of a drag over a link must not open it.
        if (dragged.current) event.preventDefault();
      }}
      onDragEnd={(_, info) => {
        const action = decideSwipe({ x: info.offset.x, y: info.offset.y, vx: info.velocity.x, vy: info.velocity.y });
        if (action && onSwipe(action)) {
          const away = action === "part" ? { value: y, to: -900 } : { value: x, to: action === "skip" ? -700 : 700 };
          animate(away.value, away.to, { duration: still ? 0 : 0.22, ease: "easeIn", onComplete: onGone });
        } else {
          const settle = still ? { duration: 0 } : { type: "spring" as const, stiffness: 420, damping: 34 };
          animate(x, 0, settle);
          animate(y, 0, settle);
        }
      }}
    >
      {children}
      {HINTS.map(({ action, label, place }) => (
        <motion.span key={action} aria-hidden style={{ opacity: strength[action] }} className={`btn btn--ink pointer-events-none absolute ${place}`}>
          {label}
        </motion.span>
      ))}
    </motion.div>
  );
}
