"use client";
import { useEffect, useRef } from "react";

const MIN = 50;
const MAX = 150;

type Line = { box: HTMLElement; letters: HTMLElement[]; now: number[]; base: number };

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
    const rows: Line[] = [...element.querySelectorAll<HTMLElement>("[data-line]")].map((box) => ({
      box,
      letters: [...box.children] as HTMLElement[],
      now: [],
      base: 100,
    }));
    let pointer: { x: number; y: number } | null = null;
    let frame = 0;
    let sweeping = 0;

    const setAll = (row: Line, value: number) => row.letters.forEach((letter) => (letter.style.fontStretch = `${value}%`));
    const widthAt = (row: Line, value: number) => {
      setAll(row, value);
      return row.letters.reduce((sum, letter) => sum + letter.getBoundingClientRect().width, 0);
    };

    // Finds the stretch at which each line exactly fills the column.
    const fit = () => {
      const target = element.clientWidth;
      for (const row of rows) {
        let [low, high] = [MIN, MAX];
        for (let i = 0; i < 7; i++) {
          const middle = (low + high) / 2;
          if (widthAt(row, middle) > target) high = middle;
          else low = middle;
        }
        row.base = low;
        row.now = row.letters.map(() => low);
        setAll(row, low);
      }
    };

    const draw = () => {
      frame = 0;
      let moving = false;
      const boxes = rows.map((row) => row.letters.map((letter) => letter.getBoundingClientRect()));
      rows.forEach((row, r) => {
        const reach = boxes[r][0].height * 0.95;
        const pull = boxes[r].map((box) => {
          if (!pointer) return 1;
          const distance = Math.hypot(box.left + box.width / 2 - pointer.x, (box.top + box.height / 2 - pointer.y) * 1.2);
          return 1 + 1.5 * Math.exp(-((distance / reach) ** 2));
        });
        const average = pull.reduce((a, b) => a + b, 0) / pull.length;
        row.letters.forEach((letter, i) => {
          const goal = Math.min(MAX, Math.max(MIN, (row.base * pull[i]) / average));
          const next = row.now[i] + (goal - row.now[i]) * 0.16;
          if (Math.abs(goal - next) > 0.15) moving = true;
          row.now[i] = next;
          letter.style.fontStretch = `${next.toFixed(1)}%`;
        });
      });
      if (moving || sweeping) wake();
    };
    const wake = () => void (frame ||= requestAnimationFrame(draw));

    const onMove = (event: PointerEvent) => {
      sweeping = 0;
      pointer = { x: event.clientX, y: event.clientY };
      wake();
    };
    const onLeave = () => {
      pointer = null;
      wake();
    };

    // One wave when it first comes into view, which is also how phones get to see it.
    const sweep = () => {
      const box = element.getBoundingClientRect();
      const start = performance.now();
      const step = (time: number) => {
        if (!sweeping) return;
        const progress = (time - start) / 1500;
        if (progress >= 1) {
          sweeping = 0;
          return onLeave();
        }
        pointer = { x: box.left + box.width * (progress * 1.3 - 0.15), y: element.getBoundingClientRect().top + box.height / 2 };
        wake();
        sweeping = requestAnimationFrame(step);
      };
      sweeping = requestAnimationFrame(step);
    };

    let width = 0;
    const resize = new ResizeObserver(() => {
      if (element.clientWidth === width) return;
      width = element.clientWidth;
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
