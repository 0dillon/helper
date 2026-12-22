"use client";
import { ArrowRight, ArrowUp, X } from "lucide-react";
import { useState } from "react";
import { formatNaira } from "@/lib/money";
import type { SwipeAction } from "@/lib/swipe";
import { SwipeCard } from "./SwipeCard";

const SAMPLES = [
  { title: "Exam registration", issuer: "Example Secondary School", lines: [["Registration", 18_000_00], ["Practical fee", 7_500_00]], reason: "Registration closes this month and I'm the first in my family to sit it." },
  { title: "Prepaid meter top-up", issuer: "Example Electric", lines: [["Units", 14_000_00], ["Service charge", 1_000_00]], reason: "My tailoring machines have been off since Monday. Orders are waiting." },
  { title: "New glasses", issuer: "Example Eye Clinic", lines: [["Lenses", 22_000_00], ["Frame", 9_000_00]], reason: "I drive for a living and mine broke last week." },
] as { title: string; issuer: string; lines: [string, number][]; reason: string }[];

export function SampleDeck() {
  const [index, setIndex] = useState(0);
  const [given, setGiven] = useState<"part" | "full" | null>(null);

  const next = () => {
    setGiven(null);
    setIndex((i) => i + 1);
  };
  const answer = (action: SwipeAction) => (action === "skip" || given === "full" ? next() : setGiven(action));

  return (
    <div className="mx-auto w-full max-w-sm">
      <div className="relative h-96 sm:h-[26rem]" aria-live="polite">
        {[0, 1, 2].map((depth) => {
          const sample = SAMPLES[(index + depth) % SAMPLES.length];
          const total = sample.lines.reduce((sum, [, kobo]) => sum + kobo, 0);
          const stamp = depth === 0 && given;
          return (
            <div key={index + depth} className="absolute inset-0" style={{ zIndex: 3 - depth, transform: `translate(${depth * 6}px, ${depth * 7}px) rotate(${[-1.5, 2.5, 5][depth]}deg)` }} inert={depth > 0}>
              <SwipeCard
                sidewaysOnly
                onSwipe={(action) => {
                  if (action === "skip" || given === "full") return true;
                  setGiven(action);
                  return false;
                }}
                onGone={next}
              >
                <div className="flex h-full flex-col p-6">
                  <p className="help">{sample.issuer}, sample bill</p>
                  <p className="mt-1 text-xl leading-tight font-semibold tracking-display">{sample.title}</p>
                  <dl className="mt-5 mb-0 border-t border-ink">
                    {[...sample.lines, ["Total", total] as [string, number]].map(([label, kobo]) => (
                      <div key={label} className={`flex justify-between border-b border-rule py-2.5 ${label === "Total" ? "font-semibold" : ""}`}>
                        <dt>{label}</dt>
                        <dd className="fig m-0">{formatNaira(kobo)}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-2 h-10 text-right">
                    {stamp && <span className="pressed text-2xl">{stamp === "full" ? "Funded" : "Part funded"}</span>}
                  </div>
                  <p className="mt-auto leading-snug">{sample.reason}</p>
                </div>
              </SwipeCard>
            </div>
          );
        })}
      </div>
      <div className="relative z-(--z-raised) mt-8 grid grid-cols-3 gap-2">
        <button type="button" className="btn btn--card px-2" onClick={() => answer("skip")}><X size={18} aria-hidden />Skip</button>
        <button type="button" className="btn btn--card px-2" onClick={() => answer("part")}><ArrowUp size={18} aria-hidden />Part</button>
        <button type="button" className="btn btn--card px-2" onClick={() => answer("full")}><ArrowRight size={18} aria-hidden />In full</button>
      </div>
    </div>
  );
}
