// The sixteen answers of one prompt as bars of probability, in the model's order. A change to the scores moves each bar to its new
// place and length. An outline keeps the length it had, and a line joins the place it had to the place it has.
import { AxisX, linear, tip, useSize } from "../../chart";
import { pct, placesOf } from "./calc";
import { useTween } from "./tween";
import "./ranked.css";

export type Part = "target" | "rival" | "third" | "other";
export interface RankedProps {
  /** What the sixteen are, so that bars of one board travel and those of another do not. */
  board: string;
  names: readonly string[];
  p: readonly number[];
  z: readonly number[];
  /** The same before the change, if there is one to show. */
  was?: { p: readonly number[]; z: readonly number[] };
  part(i: number): Part;
  /** What stands after the percentage. */
  tag(i: number): string;
  /** The names of the two states over the columns of places; without them there are no lines between places. */
  states?: [was: string, now: string];
  lit?: number;
  onPoint?(i?: number): void;
  ms?: number;
  /** The axis, in words. */
  title: string;
}
const TICKS = [0, 0.25, 0.5, 0.75, 1];

export function Ranked({ board, names, p, z, was, part, tag, states, lit, onPoint, ms, title }: RankedProps) {
  const [box, { w, h }] = useSize();
  const places = placesOf(z), old = placesOf(was?.z ?? z);
  const tiny = w < 420, lines = !!was && !!states && !tiny;
  const n = names.length;
  const now = useTween([...places, ...p, ...(was?.p ?? p), lines ? 1 : 0], board, ms);
  const open = now[3 * n];
  const top = 20, foot = 42, rowH = (h - top - foot) / n, fs = Math.max(13, Math.min(18, rowH * 0.62));
  const slim = w < 640;
  const gap = open * (slim ? 62 : 78);
  const nameAt = gap + fs * 1.75, x0 = nameAt + Math.max(...names.map((s) => s.length)) * fs * 0.485 + 12;
  const x = linear([0, 1], [x0, slim ? w - 14 : w - fs * 10.5]);
  const y = (at: number) => top + (at + 0.5) * rowH;
  return (
    <div ref={box} className="ranked" onPointerLeave={() => { tip.hide(); onPoint?.(); }}>
      {w > 0 && rowH > 0 && (
        <svg width={w} height={h} role="img" aria-label={names.map((s, i) => [places[i], `${places[i] + 1}. ${s}, ${pct(p[i])}`] as const).sort((a, b) => a[0] - b[0]).map((e) => e[1]).join("; ")}>
          <AxisX scale={x} ticks={tiny ? [0, 0.5, 1] : TICKS} format={(t) => `${100 * t}%`} title={title} y={h - foot} x0={x0} x1={x(1)} grid={top} />
          <text className="ranked__head" x={gap} y={13}>{lines ? states[1] : "Rank"}</text>
          {open > 0.02 && states && <g opacity={open}>
            <text className="ranked__head" x={0} y={13} >{states[0]}</text>
            {names.map((name, i) => {
              const a = y(old[i]), b = y(now[i]), from = fs * 1.45, to = gap - 3, mid = (from + to) / 2;
              return <g key={name}>
                <text className="ranked__n" x={fs * 1.1} y={a} dy="0.35em" textAnchor="end" style={{ fontSize: fs }}>{old[i] + 1}</text>
                {to > from && <path className="ranked__line" data-part={part(i)} data-moved={old[i] !== places[i] || undefined} d={`M${from} ${a}C${mid} ${a} ${mid} ${b} ${to} ${b}`} />}
              </g>;
            })}
          </g>}
          {names.map((name, i) => [name, i] as const).sort((a, b) => +(part(a[1]) !== "other") - +(part(b[1]) !== "other")).map(([name, i]) => {
            const kind = part(i), q = now[n + i], before = now[2 * n + i], far = Math.max(q, was ? before : 0), bar = rowH * 0.62;
            const words = tag(i);
            const value = was && kind !== "other" && !slim ? `${pct(was.p[i])} → ${pct(p[i])}` : pct(p[i]);
            // The words stand after the bar and its outline. Without room there, they stand inside the bar, clear of the outline;
            // without room there either, the percentage stands alone.
            const long = (n: number) => n * fs * 0.51, end = x(far) + 8, room = long(value.length + words.length + 1), clear = was && before < q ? x(before) : x0;
            const after = end + room <= w, inside = !after && (x(q) - 7 - room > clear || end + long(value.length) > w && x(q) - 7 - long(value.length) > clear);
            const bare = !after && !(inside && x(q) - 7 - room > clear), at = inside ? x(q) - 7 : end + long(value.length) > w ? x(q) + 8 : end;
            return (
              <g key={name} className="ranked__row" data-part={kind} data-lit={lit === i || undefined} transform={`translate(0 ${y(now[i])})`}
                onPointerMove={(e) => { onPoint?.(i); tip.show(e, <><b>{name}</b><br />{pct(p[i])}, {places[i] + 1} of 16{was && <><br />Before the change: {pct(was.p[i])}, {old[i] + 1} of 16</>}</>); }}>
                <rect className="ranked__hit" x={gap} y={-rowH / 2} width={w - gap} height={rowH} />
                <text className="ranked__n" x={gap + fs * 1.1} dy="0.35em" textAnchor="end" style={{ fontSize: fs }}>{places[i] + 1}</text>
                <text className="ranked__name" x={nameAt} dy="0.35em" style={{ fontSize: fs }}>{name}</text>
                <rect className="ranked__bar" x={x0} y={-bar / 2} width={Math.max(1.5, x(q) - x0)} height={bar} rx={2} />
                {was && <rect className="ranked__was" x={x0} y={-bar / 2} width={Math.max(0.5, x(before) - x0)} height={bar} rx={2} />}
                <text className="ranked__value" data-inside={inside || undefined} x={at} dy="0.35em" textAnchor={inside ? "end" : "start"} style={{ fontSize: fs }}>
                  {value}{words && !bare && <tspan dx={fs * 0.5}>{words}</tspan>}
                </text>
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
