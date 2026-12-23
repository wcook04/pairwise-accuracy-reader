// A player: the film rig's two characters (13-agent-characters/rig/agent-art.mjs), a round head for a person and a square one
// for the model, with its poses. The three people keep their hair and clothes on every page. The Chameleon has a chameleon's tail.
// Seated, the drawing stops at the edge of the table.
import { useEffect, useRef, useState } from "react";
import { reducedMotion } from "../theme";

interface Pose { head: number; eyeX: number; eyeY: number; elbow: readonly [number, number]; hand: readonly [number, number] }
export type PoseName = "idle" | "look" | "speak";
const POSES: Record<PoseName, Pose> = {
  idle: { head: 0, eyeX: 0, eyeY: 0, elbow: [20, 61], hand: [22, 73] },
  look: { head: 2, eyeX: 3, eyeY: 1.2, elbow: [20, 61], hand: [22, 73] },
  speak: { head: 2, eyeX: 3, eyeY: 0, elbow: [29, 51], hand: [42, 44] },
};
const mix = (a: Pose, b: Pose, t: number): Pose => {
  const at = (x: number, y: number) => x + (y - x) * t;
  return { head: at(a.head, b.head), eyeX: at(a.eyeX, b.eyeX), eyeY: at(a.eyeY, b.eyeY), elbow: [at(a.elbow[0], b.elbow[0]), at(a.elbow[1], b.elbow[1])], hand: [at(a.hand[0], b.hand[0]), at(a.hand[1], b.hand[1])] };
};

/** Hair, drawn over the head, and what is on the clothes. */
const LOOKS = [
  { hair: "M-17 19 C-20 4 -10 -3 1 -2 C13 -2 20 6 17 19 C15 13 12 9 6 8 C-1 12 -11 11 -14 11 C-16 13 -16.5 16 -17 19 Z", wear: "M-14.6 54 H14.6 M-14 60 H14 M-13.2 66 H13.2" },
  { hair: "M-6 -3 A6.4 6.4 0 1 1 6 -3 C14 -1 18.5 6 17 18 C13 8 6 5.5 0 5.5 C-6 5.5 -13 8 -17 18 C-18.5 6 -14 -1 -6 -3 Z", wear: "M-6 42.5 L0 51 L6 42.5" },
  { hair: "M-17 21 A5 5 0 0 1 -18 11 A6 6 0 0 1 -11 2 A6.5 6.5 0 0 1 0 -2 A6.5 6.5 0 0 1 11 2 A6 6 0 0 1 18 11 A5 5 0 0 1 17 21 C15.5 14 13 11 10 11 A5 5 0 0 1 2 9 A5 5 0 0 1 -7 10 C-13 11 -15.5 14 -17 21 Z", wear: "M0 43 V73 M4 52 h.01 M4 60 h.01" },
] as const;
const TAIL = "M-11 70 C-30 77 -42 66 -39 54 C-36 44 -23 45 -23 54 C-23 61 -32 61 -31.5 55";

export function Player({ model = false, pose, who, tail = false, seated = false }: { model?: boolean; pose: PoseName; who?: 0 | 1 | 2; tail?: boolean; seated?: boolean }) {
  const [now, setNow] = useState(POSES[pose]), held = useRef(now);
  useEffect(() => {
    const from = held.current, to = POSES[pose], began = performance.now(), time = reducedMotion() ? 0 : 320;
    let frame = requestAnimationFrame(function step(t) {
      const x = time ? Math.min(1, Math.max(0, (t - began) / time)) : 1;
      setNow((held.current = mix(from, to, 1 - (1 - x) ** 3)));
      if (x < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [pose]);
  return (
    <svg className="player" viewBox={seated ? "-46 -16 92 92" : "-46 -11 92 111"} data-who={who} data-seated={seated || undefined} aria-hidden="true">
      {tail && <path className="player__tail" pathLength="1" d={TAIL} />}
      {!seated && <path d="M-8 72 L-11 88 L-14 98.6 M8 72 L11 88 L14 98.6 M-20 98.6 H-10 M10 98.6 H20" />}
      <path d="M-13 48 L-20 61 L-22 73" />
      <path d={`M13 48 L${now.elbow.join(" ")} L${now.hand.join(" ")}`} />
      <path d="M0 35 V45" />
      <path className="player__body" d="M-13 44 Q0 40 13 44 Q16 46 15 51 L12 72 Q0 76 -12 72 L-15 51 Q-16 46 -13 44 Z" />
      {who !== undefined && <path className="player__wear" d={LOOKS[who].wear} />}
      <g transform={`translate(${now.head} 0)`}>
        {model ? <><path d="M0 1 V-5" /><circle className="player__eye" cy="-6.5" r="2.6" /><rect className="player__body" x="-19.6" y="1.4" width="39.2" height="33.2" rx="6.6" /><rect className="player__screen" x="-14.5" y="7" width="29" height="19.5" rx="3.5" /></> : <circle className="player__head" cy="18" r="16.6" />}
        {who !== undefined && <path className="player__hair" d={LOOKS[who].hair} />}
        <circle className="player__eye" cx={-5 + now.eyeX} cy={17 + now.eyeY} r="1.9" /><circle className="player__eye" cx={5 + now.eyeX} cy={17 + now.eyeY} r="1.9" />
        {!model && (pose === "speak" ? <ellipse className="player__eye" cx={now.eyeX} cy="25.5" rx="2.8" ry="2.2" /> : <path className="player__mouth" d={`M${now.eyeX - 3.5} 25 q3.5 2.6 7 0`} />)}
      </g>
    </svg>
  );
}
