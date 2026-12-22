"use client";
import { useEffect, useRef, useState } from "react";
import { AmountSlider } from "@/components/motion/AmountSlider";
import { burst, tap } from "@/components/motion/burst";
import { formatNaira } from "@/lib/money";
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
    <section className="bg-ink text-paper">
      <div className="container grid gap-8 py-24 lg:py-32">
        <h2 className="max-w-none text-danfo">Carry the part you can.</h2>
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
