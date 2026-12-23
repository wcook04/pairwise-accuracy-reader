// A step acted out: one sentence at a time above a drawing that changes with it. It plays once when it comes into sight, one
// scene at a time down the page, and every beat can be reached by hand.
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { reducedMotion } from "../theme";
import "./round.css";

export interface Beat { says: ReactNode; ms: number }

/** The scene that is playing now. The others wait for it to finish, to be paused or to leave the window. */
let playingNow: object | null = null;
const listeners = new Set<() => void>();
const give = (scene: object | null) => { playingNow = scene; listeners.forEach((f) => f()); };
const listen = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

export function Scene({ kind, beats, stage, children }: { kind: string; beats: readonly Beat[]; stage?: RefObject<HTMLDivElement | null>; children: (beat: number, forward: boolean) => ReactNode }) {
  const own = useRef<HTMLDivElement>(null), box = stage ?? own, [me] = useState(() => ({}));
  const [beat, setBeat] = useState(0), [wants, setWants] = useState(() => !reducedMotion()), [seen, setSeen] = useState(false), [forward, setForward] = useState(true);
  const holder = useSyncExternalStore(listen, () => playingNow), playing = holder === me, last = beats.length - 1;

  useEffect(() => {
    const eye = new IntersectionObserver(([e]) => { if (e.intersectionRatio >= 0.6) setSeen(true); else if (e.intersectionRatio < 0.25) setSeen(false); }, { threshold: [0.25, 0.6] });
    eye.observe(box.current!);
    return () => { eye.disconnect(); if (playingNow === me) give(null); };
  }, [box, me]);
  useEffect(() => {
    if (playing && !(wants && seen)) give(null);
    else if (!holder && playingNow === null && wants && seen) give(me);
  }, [holder, playing, wants, seen, me]);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => { if (beat < last) { setForward(true); setBeat(beat + 1); } else setWants(false); }, beat < last ? beats[beat].ms : 1200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, beat]);

  // A scene never gets shorter from one sentence to the next, so the page under it stays where it is.
  const tall = useRef({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const el = box.current!, t = tall.current;
    if (t.width !== innerWidth) { tall.current = { width: innerWidth, height: 0 }; el.style.minHeight = ""; }
    tall.current.height = Math.max(tall.current.height, el.offsetHeight); el.style.minHeight = `${tall.current.height}px`;
  }, [beat, box]);

  const go = (to: number) => { setWants(false); setForward(to > beat); setBeat(to); };
  const press = () => {
    if (playing) return setWants(false);
    if (beat === last) { setForward(false); setBeat(0); }
    setSeen(true); setWants(true); give(me);
  };
  return (
    <div className={`round round--${kind}`} ref={box} data-beat={beat}>
      <div className="round__says"><p aria-live={playing ? "off" : "polite"}>{beats[beat].says}</p>{beats.map((b, i) => <p key={i} className="round__ghost" aria-hidden="true">{b.says}</p>)}</div>
      {children(beat, forward)}
      <div className="round__keys">
        <button type="button" className="control" onClick={press}>{playing ? "Pause" : beat === last ? "Play again" : "Play"}</button>
        <button type="button" className="control control--plain" disabled={beat === 0} onClick={() => go(beat - 1)}>Back</button>
        <button type="button" className="control control--plain" disabled={beat === last} onClick={() => go(beat + 1)}>Next</button>
        <span className="round__count">{beat + 1} of {beats.length}</span>
      </div>
    </div>
  );
}

/** Runs once each time the scene moves on by one beat, after the new beat is drawn. What it returns undoes it. */
export function useStepForward(beat: number, act: () => (() => void) | void) {
  const before = useRef(0);
  useLayoutEffect(() => {
    const on = beat === before.current + 1; before.current = beat;
    if (on && !reducedMotion()) return act();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [beat]);
}

/** Carries a copy of some words from one thing to another. */
export function fly(stage: HTMLElement, words: string, from: Element, to: Element, wait = 0) {
  const s = stage.getBoundingClientRect(), a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), mark = document.createElement("span");
  mark.className = "round__flying"; mark.textContent = words; mark.ariaHidden = "true"; stage.append(mark);
  const at = (r: DOMRect) => `translate(${r.x + r.width / 2 - s.x}px, ${r.y + r.height / 2 - s.y}px) translate(-50%, -50%)`;
  const move = mark.animate([{ transform: at(a), opacity: 0 }, { transform: at(a), opacity: 1, offset: 0.12 }, { transform: at(b), opacity: 1, offset: 0.88 }, { transform: at(b), opacity: 0 }], { duration: 900, delay: wait, easing: "cubic-bezier(0.45, 0, 0.2, 1)", fill: "both" });
  move.finished.then(() => mark.remove(), () => mark.remove());
  return () => { move.cancel(); mark.remove(); };
}
