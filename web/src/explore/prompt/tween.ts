// Numbers that travel from where they stand to where they belong, when a choice moves them.
import { useLayoutEffect, useRef, useState } from "react";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2);

/** `key` names what the numbers are about. Under another key they are different things, and stand in their places at once. */
export function useTween(to: readonly number[], key: string, ms = 480): readonly number[] {
  const now = useRef({ key, at: to });
  const [, draw] = useState(0);
  if (now.current.key !== key || now.current.at.length !== to.length) now.current = { key, at: to };
  const goal = to.join();
  useLayoutEffect(() => {
    const from = now.current.at;
    if (from.every((x, i) => x === to[i])) return;
    const settle = () => { now.current = { key, at: to }; draw((n) => n + 1); };
    if (still() || ms === 0) return settle();
    let frame = 0;
    const start = performance.now();
    const step = (time: number) => {
      const t = Math.max(0, (time - start) / ms);
      if (t >= 1) return settle();
      const k = ease(t);
      now.current = { key, at: from.map((x, i) => x + (to[i] - x) * k) };
      draw((n) => n + 1);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
    // `goal` stands for `to`, which is a new list at every drawing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goal, key, ms]);
  return now.current.at;
}
