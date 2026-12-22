"use client";
import { motion, useAnimationControls, useReducedMotion, useScroll, useSpring, useTransform, useVelocity, type MotionValue } from "motion/react";
import { useRef } from "react";
import { burst, tap } from "@/components/motion/burst";

/** Two short notes, made on the spot so there is no sound file to load. */
function honk() {
  const audio = new AudioContext();
  for (const [start, length] of [[0, 0.13], [0.19, 0.3]]) {
    for (const pitch of [392, 494]) {
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.type = "square";
      tone.frequency.value = pitch;
      volume.gain.setValueAtTime(0.035, audio.currentTime + start);
      volume.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + start + length);
      tone.connect(volume).connect(audio.destination);
      tone.start(audio.currentTime + start);
      tone.stop(audio.currentTime + start + length);
    }
  }
  setTimeout(() => audio.close(), 800);
}

const LOAD = [
  { x: 62, tilt: -3, at: 0.1 },
  { x: 96, tilt: 4, at: 0.3 },
  { x: 76, tilt: 2, at: 0.5 },
  { x: 110, tilt: -5, at: 0.7 },
  { x: 90, tilt: -2, at: 0.88 },
];

function RoofBill({ progress, bill, index }: { progress: MotionValue<number>; bill: (typeof LOAD)[number]; index: number }) {
  const y = useTransform(progress, [bill.at - 0.04, bill.at], [-70, 0]);
  const opacity = useTransform(progress, [bill.at - 0.04, bill.at - 0.02], [0, 1]);
  return (
    <motion.g style={{ y, opacity }}>
      <g transform={`rotate(${bill.tilt} ${bill.x + 22} ${28 - index * 5})`}>
        <rect x={bill.x} y={24 - index * 5} width="46" height="8" rx="1.5" fill="var(--color-bill)" stroke="var(--color-ink)" strokeWidth="2.5" />
      </g>
    </motion.g>
  );
}

function Wheel({ x, turn }: { x: number; turn: MotionValue<number> }) {
  return (
    <motion.g style={{ rotate: turn, transformBox: "fill-box", transformOrigin: "center" }}>
      <circle cx={x} cy="104" r="16" fill="var(--color-ink)" />
      <circle cx={x} cy="104" r="8" fill="var(--color-paper-3)" />
      <path d={`M${x - 8} 104h16M${x} 96v16`} stroke="var(--color-ink)" strokeWidth="2.5" />
    </motion.g>
  );
}

/** Drives along the bottom of the page as you scroll, collecting bills on its roof. */
export function Danfo() {
  const bus = useRef<HTMLButtonElement>(null);
  const still = useReducedMotion();
  const hop = useAnimationControls();
  const { scrollYProgress, scrollY } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });
  const x = useTransform(progress, (p) => `calc(${still ? 0 : p.toFixed(4)} * (100vw - 100% - 2.5rem))`);
  const turn = useTransform(progress, [0, 1], [0, still ? 0 : 2600]);
  const speed = useSpring(useVelocity(scrollY), { stiffness: 200, damping: 30 });
  // Leans back when it pulls off and forward when it brakes.
  const lean = useTransform(speed, [-3000, 0, 3000], still ? [0, 0, 0] : [5, 0, -5]);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-(--z-sticky)">
      <motion.button
        ref={bus}
        type="button"
        aria-label="Honk the bus horn"
        style={{ x }}
        className="pointer-events-auto relative ml-3 block w-28 cursor-pointer border-0 bg-transparent p-0 sm:w-44"
        onClick={() => {
          honk();
          tap([30, 40, 60]);
          burst(bus.current, 16);
          if (!still) hop.start({ y: [0, -16, 0, -6, 0], transition: { duration: 0.5 } });
        }}
      >
        <motion.div animate={hop}>
          <svg viewBox="0 0 224 122" className="-mb-1 w-full overflow-visible">
            <motion.g style={{ rotate: lean, transformBox: "fill-box", transformOrigin: "50% 100%" }}>
              {LOAD.map((bill, i) => <RoofBill key={bill.at} progress={progress} bill={bill} index={i} />)}
              <path d="M40 36h122" stroke="var(--color-ink)" strokeWidth="4" strokeLinecap="round" />
              <path d="M22 38h142c14 0 22 6 28 17l9 17c9 2 15 7 15 16v10c0 4-2 6-6 6H16c-4 0-6-2-6-6V50c0-8 4-12 12-12z" fill="var(--color-danfo)" stroke="var(--color-ink)" strokeWidth="5" strokeLinejoin="round" />
              <g fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="4" strokeLinejoin="round">
                <rect x="20" y="47" width="34" height="22" rx="3" />
                <rect x="60" y="47" width="34" height="22" rx="3" />
                <rect x="100" y="47" width="34" height="22" rx="3" />
                <path d="M142 47h20c10 0 15 4 20 12l5 10h-45z" />
              </g>
              <path d="M12 79h203M12 87h203" stroke="var(--color-ink)" strokeWidth="4" />
              <path d="M97 72v30M137 72v30" stroke="var(--color-ink)" strokeWidth="2.5" />
              <circle cx="209" cy="94" r="4.5" fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="2.5" />
            </motion.g>
            <Wheel x={52} turn={turn} />
            <Wheel x={172} turn={turn} />
          </svg>
        </motion.div>
      </motion.button>
      <div className="road h-3.5" />
    </div>
  );
}
