import { useEffect, useReducer, useRef } from "react";
/** True for the moment after `key` changes, so that marks travel when the data change and never when the window does. */
export function useMoving(key: string, ms = 650): boolean {
  const was = useRef(key), until = useRef(0), [, again] = useReducer((n: number) => n + 1, 0);
  if (was.current !== key) { was.current = key; until.current = performance.now() + ms; }
  useEffect(() => {
    const left = until.current - performance.now();
    if (left <= 0) return;
    const timer = setTimeout(again, left + 20);
    return () => clearTimeout(timer);
  }, [key]);
  return performance.now() < until.current;
}
/** The size of the page's type, which grows with the window. */
export const rem = (): number => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
