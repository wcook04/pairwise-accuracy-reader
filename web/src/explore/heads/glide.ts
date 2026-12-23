// A number that travels to its new value, so that a mark, the wire to it and the space round them move together.
import { useEffect, useRef, useState } from "react";
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
export function useGlide(to: number, ms = 450): number {
  const [at, setAt] = useState(to);
  const now = useRef(to);
  useEffect(() => {
    const from = now.current;
    if (from === to) return;
    let frame = 0;
    const start = performance.now(), long = still() ? 0 : ms;
    const step = (t: number) => {
      const part = long ? Math.min(1, Math.max(0, (t - start) / long)) : 1;
      now.current = part === 1 ? to : from + (to - from) * ease(part);
      setAt(now.current);
      if (part < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [to, ms]);
  return at;
}
/** One rem in CSS pixels: drawings are measured in it, so that they grow with the type. */
export const remOf = (): number => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
