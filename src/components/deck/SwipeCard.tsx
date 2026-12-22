"use client";
import { animate, motion, useMotionTemplate, useMotionValue, useMotionValueEvent, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";
import { useRef, type ReactNode } from "react";
import { tap } from "@/components/motion/burst";
import { decideSwipe, type SwipeAction } from "@/lib/swipe";

const HINTS: { action: SwipeAction; label: string; className: string; tilt: number }[] = [
  { action: "skip", label: "Skip", className: "top-8 right-5 text-ink", tilt: 12 },
  { action: "full", label: "Pay it all", className: "top-8 left-5 text-give", tilt: -12 },
  { action: "part", label: "Pay part", className: "bottom-24 left-1/2 -translate-x-1/2 text-part", tilt: -4 },
];

const AWAY = {
  skip: { x: -760, y: 60, rotate: -28 },
  full: { x: 760, y: 60, rotate: 28 },
  part: { x: 0, y: -900, rotate: 8 },
};
const PILE = [
  { y: 0, rotate: 0, scale: 1 },
  { y: 12, rotate: 2.6, scale: 0.97 },
  { y: 22, rotate: -2.4, scale: 0.94 },
];

/** How far a drag has gone towards each answer, from 0 to 1. */
export function useAnswerStrength(x: MotionValue<number>, y: MotionValue<number>) {
  const towards = (sideways: boolean, amount: () => number) => () =>
    Math.abs(x.get()) > Math.abs(y.get()) === sideways ? Math.min(Math.max(amount() / 110, 0), 1) : 0;
  return {
    skip: useTransform(towards(true, () => -x.get())),
    full: useTransform(towards(true, () => x.get())),
    part: useTransform(towards(false, () => -y.get())),
  };
}

function Hint({ strength, hint }: { strength: MotionValue<number>; hint: (typeof HINTS)[number] }) {
  const scale = useTransform(strength, [0, 1], [1.7, 1]);
  return (
    <motion.span aria-hidden style={{ opacity: strength, scale, rotate: hint.tilt }} className={`stamp pointer-events-none absolute bg-bill/90 text-3xl ${hint.className}`}>
      {hint.label}
    </motion.span>
  );
}

type Props = {
  children: ReactNode;
  /** 0 is the top card. */
  depth: number;
  /** Set when a card is coming back, so it returns from the side it left by. */
  returning?: boolean;
  /** Sideways only, so a card on a long page doesn't trap a thumb that is trying to scroll. */
  sidewaysOnly?: boolean;
  onSwipe: (action: SwipeAction) => void;
  onDrag?: (x: number, y: number) => void;
};

/** Must be a direct, keyed child of AnimatePresence, whose `custom` is the answer the card leaves with. */
export function SwipeCard({ children, depth, returning = false, sidewaysOnly = false, onSwipe, onDrag }: Props) {
  const still = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const lean = useTransform(x, [-300, 300], still ? [0, 0] : [-14, 14]);
  const strength = useAnswerStrength(x, y);

  // Where the mouse is over the card, from -0.5 to 0.5, so the paper tips towards it.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const soft = { stiffness: 220, damping: 22 };
  const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-9, 9]), soft);
  const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [7, -7]), soft);
  const sheen = useMotionTemplate`translateX(${useSpring(useTransform(px, [-0.5, 0.5], [-60, 60]), soft)}%)`;

  const dragged = useRef(false);
  const armed = useRef<SwipeAction | null>(null);
  const report = () => {
    onDrag?.(x.get(), y.get());
    const now = decideSwipe({ x: x.get(), y: y.get(), vx: 0, vy: 0 });
    if (now && now !== armed.current) tap();
    armed.current = now;
  };
  useMotionValueEvent(x, "change", report);
  useMotionValueEvent(y, "change", report);

  return (
    <motion.div
      className="absolute inset-0"
      style={{ zIndex: 3 - depth, pointerEvents: depth === 0 ? "auto" : "none" }}
      inert={depth > 0}
      initial={still ? { opacity: 0 } : returning ? { ...AWAY.skip, opacity: 1 } : { opacity: 0, y: 90, rotate: -8, scale: 0.86 }}
      animate={{ opacity: 1, x: 0, ...PILE[depth] }}
      variants={{
        away: (answer: SwipeAction) =>
          still ? { opacity: 0, transition: { duration: 0.15 } } : { ...AWAY[answer], zIndex: 9, transition: { duration: 0.42, ease: [0.4, 0, 0.8, 0.6], zIndex: { duration: 0 } } },
      }}
      exit="away"
      transition={still ? { duration: 0.15 } : { type: "spring", stiffness: 300, damping: 26 }}
    >
      <motion.div
        className="lifted size-full cursor-grab select-none active:cursor-grabbing"
        style={{ x, y, rotate: lean }}
        drag={sidewaysOnly ? "x" : true}
        dragMomentum={false}
        whileDrag={still ? undefined : { scale: 1.03 }}
        onPointerDown={() => (dragged.current = false)}
        onDragStart={() => (dragged.current = true)}
        onClickCapture={(event) => {
          // Letting go of a drag over a link must not open it.
          if (dragged.current) event.preventDefault();
        }}
        onPointerMove={(event) => {
          if (still || event.pointerType !== "mouse") return;
          const box = event.currentTarget.getBoundingClientRect();
          px.set((event.clientX - box.left) / box.width - 0.5);
          py.set((event.clientY - box.top) / box.height - 0.5);
        }}
        onPointerLeave={() => {
          px.set(0);
          py.set(0);
        }}
        onDragEnd={(_, info) => {
          const action = decideSwipe({ x: info.offset.x, y: info.offset.y, vx: info.velocity.x, vy: info.velocity.y });
          if (action) onSwipe(action);
          if (action === "skip") return; // it is already on its way out
          const settle = still ? { duration: 0 } : { type: "spring" as const, stiffness: 380, damping: 24 };
          animate(x, 0, settle);
          animate(y, 0, settle);
        }}
      >
        <motion.div className="bill relative size-full overflow-hidden" style={{ rotateX, rotateY, transformPerspective: 900 }}>
          {children}
          <motion.span aria-hidden className="sheen pointer-events-none absolute -inset-x-1/2 inset-y-0" style={{ transform: sheen }} />
          {HINTS.map((hint) => <Hint key={hint.action} hint={hint} strength={strength[hint.action]} />)}
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
