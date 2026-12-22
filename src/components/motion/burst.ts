const COLOURS = ["--color-bill", "--color-danfo", "--color-give", "--color-part", "--color-ink"];

/** Throws punched-out bits of paper from the middle of an element. Purely decorative. */
export function burst(from: Element | null, count = 34) {
  if (!from || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  // An open dialog sits above everything else on the page, so the bits have to be inside it.
  const layer = from.closest("dialog") ?? document.body;
  const { left, top, width, height } = from.getBoundingClientRect();
  for (let i = 0; i < count; i++) {
    const bit = document.createElement("i");
    const size = 6 + Math.random() * 9;
    Object.assign(bit.style, {
      position: "fixed", pointerEvents: "none", zIndex: "var(--z-tooltip)",
      left: `${left + width / 2}px`, top: `${top + height / 2}px`,
      width: `${size}px`, height: `${i % 3 ? size : size * 2}px`,
      borderRadius: i % 3 ? "50%" : "2px", background: `var(${COLOURS[i % COLOURS.length]})`,
    });
    layer.append(bit);
    const angle = Math.random() * Math.PI * 2;
    const reach = 90 + Math.random() * 210;
    const x = Math.cos(angle) * reach;
    const y = Math.sin(angle) * reach - 90;
    const spin = Math.random() * 900 - 450;
    bit
      .animate(
        [
          { transform: "translate(-50%, -50%) scale(0.3)", opacity: 1, easing: "cubic-bezier(0.1, 0.8, 0.3, 1)" },
          { transform: `translate(${x}px, ${y}px) rotate(${spin}deg)`, opacity: 1, offset: 0.4, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)" },
          { transform: `translate(${x * 1.25}px, ${y + 420}px) rotate(${spin * 2}deg)`, opacity: 0 },
        ],
        { duration: 1300 + Math.random() * 700 },
      )
      .finished.catch(() => {})
      .finally(() => bit.remove());
  }
}

/** A short tap on phones that support it. */
export const tap = (ms: number | number[] = 8) => void navigator.vibrate?.(ms);
