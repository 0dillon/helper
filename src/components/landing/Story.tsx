"use client";
import { motion, useMotionTemplate, useMotionValueEvent, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";
import { formatNaira } from "@/lib/money";
import { BillFace } from "./BillFace";
import { Rays } from "./Rays";
import { Plate, Seal, Slogan, Sticker } from "./Sticker";
import { SAMPLES, totalOf } from "./samples";

const BILL = SAMPLES[3];
const TOTAL = totalOf(BILL);
const STEPS = [
  { title: "You post it.", detail: "The bill, the amount, and why it matters. It goes live straight away." },
  { title: "People pick it.", detail: "One person can cover it all, or a few can each take a piece." },
  { title: "It's done.", detail: "Once the last naira is in, the bill gets its stamp and leaves the deck." },
  { title: "You say thanks.", detail: "If a sponsor opens a chat, you can tell them what it changed." },
];
const STICKERS = [
  <Slogan key="post" tone="part">Fresh bill</Slogan>,
  <Seal key="pick" tone="danfo"><span className="text-2xl">Pick<br />am</span></Seal>,
  <Plate key="done" code="NO DULL" />,
  <Slogan key="thanks" tone="give">God bless</Slogan>,
];
const GIFTS = [
  { kobo: 5_000_00, at: 0.3, className: "-left-3 top-[34%] sm:-left-24", tilt: -9, from: -500 },
  { kobo: 10_000_00, at: 0.38, className: "-right-3 top-[48%] sm:-right-10", tilt: 7, from: 500 },
  { kobo: 7_500_00, at: 0.46, className: "-left-2 top-[62%] sm:-left-28", tilt: 5, from: -500 },
];

function Caption({ progress, index }: { progress: MotionValue<number>; index: number }) {
  const start = index * 0.25;
  const first = index === 0;
  const last = index === STEPS.length - 1;
  const range = [start - 0.01, start + 0.025, start + 0.2, start + 0.23];
  const opacity = useTransform(progress, range, [first ? 1 : 0, 1, 1, last ? 1 : 0]);
  const y = useTransform(progress, range, [first ? 0 : 60, 0, 0, last ? 0 : -60]);
  const fontStretch = useTransform(progress, [start - 0.03, start + 0.12], ["55%", "105%"]);
  return (
    <motion.div style={{ opacity, y }} className="absolute inset-x-0 top-0 lg:top-1/2 lg:-mt-24">
      <motion.h3 style={{ fontStretch }} className="max-w-none text-[clamp(1.75rem,9.6vw,4.5rem)] whitespace-nowrap lg:text-[clamp(3rem,5.4vw,5.6rem)]">{STEPS[index].title}</motion.h3>
      <p className="mt-3 max-w-[30ch] sm:text-xl">{STEPS[index].detail}</p>
      {/* Big screens have room under the words. */}
      <Sticker tilt={index % 2 ? 9 : -7} className="top-[calc(100%+2.5rem)] left-1 hidden lg:block">{STICKERS[index]}</Sticker>
    </motion.div>
  );
}

function Gift({ progress, gift }: { progress: MotionValue<number>; gift: (typeof GIFTS)[number] }) {
  const range = [gift.at - 0.05, gift.at];
  const x = useTransform(progress, range, [gift.from, 0]);
  const rotate = useTransform(progress, range, [gift.tilt * 6, gift.tilt]);
  const opacity = useTransform(progress, [gift.at - 0.05, gift.at - 0.03, 0.53, 0.57], [0, 1, 1, 0]);
  return (
    <motion.span style={{ x, rotate, opacity }} className={`fig absolute z-(--z-raised) rounded-card bg-danfo px-4 py-2.5 text-xl text-ink lg:text-2xl ${gift.className}`}>
      +{formatNaira(gift.kobo)}
    </motion.span>
  );
}

function Pinned() {
  const track = useRef<HTMLDivElement>(null);
  const left = useRef<HTMLSpanElement>(null);
  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
  const progress = useSpring(scrollYProgress, { stiffness: 160, damping: 30, restDelta: 0.0005 });

  const printed = useTransform(progress, [0, 0.2], ["-72%", "0%"]);
  const funded = useTransform(progress, [0.25, 0.3, 0.33, 0.38, 0.41, 0.46], [0, 5, 5, 15, 15, 22.5]);
  const filled = useTransform(funded, [0, 22.5], [0, 1]);
  const stampScale = useTransform(progress, [0.52, 0.57], [3.2, 1]);
  const stampOpacity = useTransform(progress, [0.52, 0.54], [0, 1]);
  const jolt = useTransform(progress, [0.56, 0.575, 0.6], [0, -3, 0]);
  const flip = useTransform(progress, [0.75, 0.88], [0, 180]);
  // Each step floods the stage with its own colour. The tokens are read from the page, so they stay in one place.
  const flood = [0.22, 0.27, 0.51, 0.56, 0.73, 0.8];
  const blue = useTransform(progress, flood.slice(0, 2), ["circle(0% at 72% 50%)", "circle(140% at 72% 50%)"]);
  const green = useTransform(progress, flood.slice(2, 4), ["circle(0% at 72% 50%)", "circle(140% at 72% 50%)"]);
  const yellow = useTransform(progress, flood.slice(4, 6), ["circle(0% at 72% 50%)", "circle(140% at 72% 50%)"]);
  const light = useTransform(progress, [0.225, 0.26, 0.745, 0.775], [0, 1, 1, 0]);
  const text = useMotionTemplate`color-mix(in oklab, var(--color-paper) calc(${light} * 100%), var(--color-ink))`;
  const slot = useTransform(progress, [0.2, 0.26], [1, 0]);
  useMotionValueEvent(funded, "change", (value) => {
    if (left.current) left.current.textContent = formatNaira(TOTAL - Math.round(value * 10) * 100_00);
  });

  return (
    <div ref={track} className="relative h-[420vh] motion-reduce:hidden">
      <div className="sticky top-0 isolate h-dvh overflow-clip">
        <motion.div aria-hidden style={{ clipPath: blue }} className="absolute inset-0 -z-10 bg-part" />
        <motion.div aria-hidden style={{ clipPath: green }} className="absolute inset-0 -z-10 bg-give" />
        <motion.div aria-hidden style={{ clipPath: yellow }} className="absolute inset-0 -z-10 bg-danfo" />
        <Rays className="text-ink/7" at="72% 50%" />
        <div className="container grid h-full grid-rows-[11rem_1fr] pt-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:grid-rows-1 lg:items-center lg:pt-0">
          <motion.div style={{ color: text }} className="relative lg:h-full">
            {STEPS.map((step, i) => <Caption key={step.title} progress={progress} index={i} />)}
          </motion.div>
          <div className="relative mx-auto h-[27rem] w-[min(21rem,82%)] lg:h-[32rem] lg:w-[25rem] [perspective:1400px]">
            <motion.div aria-hidden style={{ scaleX: slot, opacity: slot }} className="absolute -inset-x-6 -top-3 z-(--z-raised) h-5 rounded-pill bg-ink" />
            <div className="h-full [clip-path:inset(0_-50vw_-20vh_-50vw)]">
              <motion.div style={{ y: printed, rotate: jolt, rotateY: flip }} className="relative size-full [transform-style:preserve-3d]">
                <div className="absolute inset-0 [backface-visibility:hidden]">
                  <div className="lifted h-full">
                    <div className="bill h-full">
                      <BillFace bill={BILL}>
                        <div className="mt-2 grid gap-1.5">
                          <div className="meter"><motion.span style={{ scaleX: filled, animation: "none", transition: "none" }} /></div>
                          <p className="help"><span ref={left}>{formatNaira(TOTAL)}</span> to go</p>
                        </div>
                      </BillFace>
                    </div>
                  </div>
                  <motion.span style={{ scale: stampScale, opacity: stampOpacity, rotate: -10 }} className="stamp absolute top-[63%] right-4 lg:top-[59%] bg-bill/90 text-5xl text-give">Funded</motion.span>
                </div>
                <div className="absolute inset-0 [transform:rotateY(180deg)] [backface-visibility:hidden]">
                  <div className="lifted h-full">
                    <div className="bill flex h-full flex-col justify-between p-7 pb-10">
                      <p className="display text-3xl leading-[1.02]" style={{ fontStretch: "84%" }}>Gen is back on. I did four heads last night and closed at eleven. God bless you.</p>
                      <p className="help">A sample thank-you message</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
            {GIFTS.map((gift) => <Gift key={gift.at} progress={progress} gift={gift} />)}
          </div>
        </div>
      </div>
    </div>
  );
}

export function Story() {
  return (
    <section aria-label="How a bill gets paid" className="bg-paper">
      <Pinned />
      {/* The same story without scrolling effects. */}
      <ol className="container m-0 hidden list-none gap-10 py-20 motion-reduce:grid sm:grid-cols-2">
        {STEPS.map((step) => (
          <li key={step.title}>
            <h3 className="text-4xl">{step.title}</h3>
            <p className="mt-3">{step.detail}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
