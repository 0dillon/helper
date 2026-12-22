"use client";
import { useEffect, useRef, useState } from "react";
import { AmountSlider } from "@/components/motion/AmountSlider";
import { burst, tap } from "@/components/motion/burst";
import { formatNaira } from "@/lib/money";
import { Rays } from "./Rays";
import { Seal, Sticker } from "./Sticker";
import { SAMPLES, totalOf } from "./samples";

const TOTAL = totalOf(SAMPLES[0]);

function remark(share: number) {
  if (share >= 1) return "You carried the whole thing. Weldone!";
  if (share > 0.7) return "Almost there. Small push remains.";
  if (share > 0.4) return "Half of somebody's problem, gone.";
  if (share > 0.12) return "That's one line off the bill.";
  return "Small money is still money.";
}

export function GiveAny() {
  const [kobo, setKobo] = useState(6_000_00);
  const figure = useRef<HTMLParagraphElement>(null);
  const share = kobo / TOTAL;
  const complete = share >= 1;

  useEffect(() => {
    if (!complete) return;
    tap([20, 40, 30]);
    burst(figure.current, 50);
  }, [complete]);

  return (
    <section className="relative isolate overflow-clip bg-ink text-paper">
      <Rays className="text-paper/4" at="85% 30%" />
      <div className="container relative grid gap-8 py-24 lg:py-32">
        <Sticker tilt={-10} turns="rock" className="top-10 right-4 sm:right-16 lg:top-20">
          <Seal tone="danfo" className="size-28 sm:size-44"><span className="text-lg sm:text-2xl">Small<br />small</span></Seal>
        </Sticker>
        <h2 className="max-w-[12ch] text-danfo sm:max-w-none">Carry the part you can.</h2>
        <p ref={figure} className="display text-[clamp(3.5rem,15vw,13rem)] whitespace-nowrap transition-[font-stretch] duration-200" style={{ fontStretch: `${50 + share * 75}%` }}>
          {formatNaira(kobo)}
        </p>
        <AmountSlider label="Try an amount" kobo={kobo} min={100_00} max={TOTAL} onChange={setKobo} />
        <div className="flex flex-wrap justify-between gap-x-8 gap-y-2 sm:text-lg">
          <p aria-live="polite">{remark(share)}</p>
          <p>of a {formatNaira(TOTAL)} sample bill</p>
        </div>
      </div>
    </section>
  );
}
