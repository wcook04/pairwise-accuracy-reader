// A player at the table: the film rig's two characters (13-agent-characters/rig/agent-art.mjs), a round head for a person
// and a square one for the model, with its poses. The drawing is 100 units high.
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

export function Player({ model = false, pose }: { model?: boolean; pose: PoseName }) {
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
    <svg className="player" viewBox="-46 0 92 100" aria-hidden="true">
      <path d="M-8 72 L-11 88 L-14 98.6 M8 72 L11 88 L14 98.6 M-20 98.6 H-10 M10 98.6 H20" />
      <path d="M-13 48 L-20 61 L-22 73" />
      <path d={`M13 48 L${now.elbow.join(" ")} L${now.hand.join(" ")}`} />
      <path d="M0 35 V45" />
      <path className="player__body" d="M-13 44 Q0 40 13 44 Q16 46 15 51 L12 72 Q0 76 -12 72 L-15 51 Q-16 46 -13 44 Z" />
      <g transform={`translate(${now.head} 0)`}>
        {model ? <rect className="player__body" x="-19.6" y="1.4" width="39.2" height="33.2" rx="6.6" /> : <circle className="player__body" cy="18" r="16.6" />}
        <circle className="player__eye" cx={-5 + now.eyeX} cy={17 + now.eyeY} r="1.9" /><circle className="player__eye" cx={5 + now.eyeX} cy={17 + now.eyeY} r="1.9" />
      </g>
    </svg>
  );
}
