"use client";
import { useEffect, useRef } from "react";

const MIN = 50;
const MAX = 150;
const STEP = 10;
const STOPS = Array.from({ length: (MAX - MIN) / STEP + 1 }, (_, i) => MIN + i * STEP);

type Letter = { element: HTMLElement; space: boolean; /** Its width at each of STOPS. */ widths: number[]; /** Its centre when nothing is stretching it. */ x: number };
type Line = { letters: Letter[]; base: number; y: number; height: number };

const clamp = (value: number) => Math.min(MAX, Math.max(MIN, value));

function widthAt(letter: Letter, stretch: number) {
  const place = (stretch - MIN) / STEP;
  const i = Math.min(STOPS.length - 2, Math.floor(place));
  return letter.widths[i] + (letter.widths[i + 1] - letter.widths[i]) * (place - i);
}

/** Scales the wanted stretches up or down together until the line is exactly as wide as the column. */
function fill(letters: Letter[], wanted: number[], width: number) {
  let [low, high] = [0.2, 5];
  for (let i = 0; i < 22; i++) {
    const scale = (low + high) / 2;
    if (letters.reduce((sum, letter, l) => sum + widthAt(letter, clamp(wanted[l] * scale)), 0) > width) high = scale;
    else low = scale;
  }
  return wanted.map((stretch) => clamp(stretch * low));
}

/**
 * Lines of lettering that always fill their column. Letters near the pointer stretch
 * and the rest of the line squeezes to make room.
 */
export function Stretch({ lines, className = "", as: Tag = "p" }: { lines: { text: string; stretch: number }[]; className?: string; as?: "h1" | "h2" | "p" }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const boxes = [...element.querySelectorAll<HTMLElement>("[data-line]")];
    let lines: Line[] = [];
    let width = 0;

    // The mouse (or the opening wave) is chased smoothly. Letters are then placed from their resting
    // positions, never from where they are now, so they can't chase themselves.
    const goal = { x: 0, y: 0, pull: 0 };
    const now = { x: 0, y: 0, pull: 0 };
    let frame = 0;
    let sweeping = 0;

    const fit = () => {
      width = element.clientWidth;
      const all = boxes.map((box) => ([...box.children] as HTMLElement[]).map((letter): Letter => ({ element: letter, space: letter.textContent === " ", widths: [], x: 0 })));
      for (const stop of STOPS) {
        all.flat().forEach((letter) => (letter.element.style.fontStretch = `${stop}%`));
        all.flat().forEach((letter) => letter.widths.push(letter.element.getBoundingClientRect().width));
      }
      const top = element.getBoundingClientRect().top;
      lines = all.map((letters, l) => {
        const [base] = fill(letters, letters.map(() => 100), width);
        let x = 0;
        for (const letter of letters) {
          const size = widthAt(letter, base);
          letter.x = x + size / 2;
          x += size;
        }
        const box = boxes[l].getBoundingClientRect();
        return { letters, base, y: box.top - top + box.height / 2, height: box.height };
      });
      place();
    };

    const place = () => {
      for (const line of lines) {
        const near = Math.exp(-(((now.y - line.y) / (line.height * 0.8)) ** 2)) * now.pull * 0.65;
        const wanted = line.letters.map((letter) => line.base * (letter.space ? 1 : 1 + near * Math.exp(-(((now.x - letter.x) / (line.height * 1.1)) ** 2))));
        fill(line.letters, wanted, width).forEach((stretch, i) => (line.letters[i].element.style.fontStretch = `${stretch.toFixed(2)}%`));
      }
    };

    const draw = () => {
      frame = 0;
      now.x += (goal.x - now.x) * 0.14;
      now.y += (goal.y - now.y) * 0.14;
      now.pull += (goal.pull - now.pull) * 0.1;
      const settled = Math.abs(goal.x - now.x) + Math.abs(goal.y - now.y) < 0.5 && Math.abs(goal.pull - now.pull) < 0.002;
      if (settled) Object.assign(now, goal);
      place();
      if (!settled) wake();
    };
    const wake = () => void (frame ||= requestAnimationFrame(draw));
    const follow = (x: number, y: number) => {
      // Coming in fresh, start where the pointer is instead of sliding across from the last place.
      if (now.pull < 0.02) Object.assign(now, { x, y });
      Object.assign(goal, { x, y, pull: 1 });
      wake();
    };

    const onMove = (event: PointerEvent) => {
      sweeping = 0;
      const box = element.getBoundingClientRect();
      follow(event.clientX - box.left, event.clientY - box.top);
    };
    const onLeave = () => {
      goal.pull = 0;
      wake();
    };

    // One wave when it first comes into view, which is also how phones get to see it.
    const sweep = () => {
      const start = performance.now();
      const step = (time: number) => {
        if (!sweeping) return;
        const progress = (time - start) / 1500;
        if (progress >= 1) {
          sweeping = 0;
          return onLeave();
        }
        follow(width * (progress * 1.3 - 0.15), element.clientHeight / 2);
        sweeping = requestAnimationFrame(step);
      };
      sweeping = requestAnimationFrame(step);
    };

    const resize = new ResizeObserver(() => {
      if (element.clientWidth === width) return;
      fit();
    });
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        sweep();
      },
      { threshold: 0.6 },
    );
    let active = true;
    document.fonts.ready.then(() => {
      if (!active) return;
      resize.observe(element);
      if (still) return;
      seen.observe(element);
      element.addEventListener("pointermove", onMove);
      element.addEventListener("pointerleave", onLeave);
    });
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      cancelAnimationFrame(sweeping);
      sweeping = 0;
      resize.disconnect();
      seen.disconnect();
      element.removeEventListener("pointermove", onMove);
      element.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <Tag ref={root as never} className={`display max-w-none ${className}`}>
      <span className="visually-hidden">{lines.map((line) => line.text).join(" ")}</span>
      {lines.map(({ text, stretch }) => (
        <span key={text} data-line aria-hidden className="block whitespace-nowrap">
          {[...text].map((letter, i) => (
            // Any transition here, even an instant one, would make fit() measure old widths.
            <span key={i} className="inline-block whitespace-pre transition-none" style={{ fontStretch: `${stretch}%` }}>{letter}</span>
          ))}
        </span>
      ))}
    </Tag>
  );
}
