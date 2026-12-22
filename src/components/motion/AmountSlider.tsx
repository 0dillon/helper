"use client";
import type { CSSProperties } from "react";
import { formatNaira } from "@/lib/money";

type Props = { kobo: number; max: number; min: number; onChange: (kobo: number) => void; label: string };

/** Drag to choose an amount. It moves in ₦100 steps, but the far end is always the exact total. */
export function AmountSlider({ kobo, max, min, onChange, label }: Props) {
  const steps = Math.max(1, Math.ceil(max / 100_00));
  return (
    <input
      type="range"
      className="give"
      aria-label={label}
      aria-valuetext={formatNaira(kobo)}
      min={0}
      max={steps}
      value={kobo >= max ? steps : Math.min(steps, Math.round(kobo / 100_00))}
      style={{ "--share": Math.min(1, kobo / max) } as CSSProperties}
      onChange={(event) => {
        const step = Number(event.target.value);
        onChange(step >= steps ? max : Math.max(min, step * 100_00));
      }}
    />
  );
}
