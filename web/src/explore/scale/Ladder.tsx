// The log probabilities of the leading answers, one to a line, highest first. The pairwise margin is drawn as a length: two
// plumb lines go down from the target and the rival, and the distance between them is written at the foot.
import { AxisX, fmt, linear, ticks, tip, useSize } from "../../chart";
import { pct, placesOf } from "../prompt/calc";
import { useTween } from "../prompt/tween";
import type { Part } from "../prompt/Ranked";

export interface LadderProps {
  /** Names the question, so that the lines of one question travel and those of another do not. */
  board: string;
  names: readonly string[];
  was: readonly number[];
  now: readonly number[];
  p: readonly number[];
  target: number;
  rival: number;
  third: number;
  /** The largest number the scores can be multiplied by, so that the axis keeps its length. */
  most: number;
  title: string;
  rows?: number;
}

export function Ladder({ board, names, was, now, p, target, rival, third, most, title, rows = 8 }: LadderProps) {
  const [box, { w, h }] = useSize();
  const order = placesOf(was), must = [target, rival, third];
  // The same answers stand here whatever is changed: these three, and the most probable others as measured.
  const shown = names.map((_, i) => i).sort((a, b) => +must.includes(b) - +must.includes(a) || order[a] - order[b]).slice(0, rows);
  const top = placesOf(now).indexOf(0);
  const at = useTween(placesOf(shown.map((i) => now[i])), board, 380);
  const moved = (i: number) => Math.abs(now[i] - was[i]) > 1e-9;
  const margin = now[target] - now[rival], before = was[target] - was[rival];
  const slim = w < 640, fs = Math.max(14, Math.min(20, h / 27));
  const head = fs * 1.5, foot = 46, band = fs * 2.9, rowH = (h - head - foot - band) / shown.length;
  const small = 0.8125 * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
  // Wide enough for the longest name and for the words under it, whichever is wider.
  const left = Math.max(Math.max(...shown.map((i) => names[i].length)) * fs * 0.5 + fs, rowH > 31 ? small * 10.6 : 0), right = w - fs * 4.6;
  const lo = -Math.max(8, 1.04 * most * Math.max(-was[target], -was[rival])), hi = Math.max(0.4, Math.max(...now) + 0.4);
  const x = linear([lo, hi], [left + 14, right]), y = (n: number) => head + (n + 0.5) * rowH, floor = left + 14;
  const line = h - foot - band + fs * 1.05;
  const part = (i: number): Part => (i === target ? "target" : i === rival ? "rival" : i === third || i === top ? "third" : "other");
  const say = `Pairwise margin ${fmt(margin)}`, also = Math.abs(margin - before) > 1e-9 ? `, measured ${fmt(before)}` : "";
  const a = Math.max(floor, x(now[rival])), b = Math.max(floor, x(now[target])), room = (say.length + also.length) * fs * 0.52;
  // The words stand under the length they measure, and stay inside the drawing.
  const words = Math.max(room / 2, Math.min(w - room / 2, (a + b) / 2));
  const role = (i: number) => [i === target && "target", i === rival && "rival", i === top && "model’s answer"].filter(Boolean).join(", ");
  return (
    <div ref={box} className="ladder" onPointerLeave={() => tip.hide()}>
      {w > 0 && rowH > 0 && (
        <svg width={w} height={h} role="img" aria-label={`${shown.map((i) => `${names[i]} ${fmt(now[i])}`).join("; ")}. ${say} nats.`}>
          <AxisX scale={x} ticks={ticks([lo, hi], slim ? 4 : 8)} format={(t) => fmt(t, t % 1 ? 1 : 0)} title={title} y={h - foot + 2} x0={floor} x1={right} grid={head} />
          <text className="ladder__head" x={w} y={fs * 0.8} textAnchor="end">{now.some((_, i) => moved(i)) ? "After the change" : "Log probability"}</text>
          <g className="ladder__margin">
            <line x1={b} x2={b} y1={y(at[shown.indexOf(target)])} y2={line + 5} data-part="target" />
            <line x1={a} x2={a} y1={y(at[shown.indexOf(rival)])} y2={line + 5} data-part="rival" />
            <line className="ladder__span" x1={a} x2={b} y1={line} y2={line} />
            <text x={words} y={line + fs * 1.45} textAnchor="middle" style={{ fontSize: fs }}>{say}<tspan className="ladder__was">{also}</tspan></text>
          </g>
          {shown.map((i, n) => {
            const px = x(now[i]), old = x(was[i]), cy = y(at[n]), named = role(i), two = named && rowH > 31;
            return (
              <g key={names[i]} data-part={part(i)} className="ladder__row" onPointerMove={(e) => tip.show(e, <><b>{names[i]}</b><br />Log probability {fmt(was[i])} as measured{moved(i) && <>, {fmt(now[i])} after the change</>}<br />Probability {pct(p[i])}</>)}>
                <rect x={0} y={cy - rowH / 2} width={w} height={rowH} fill="transparent" />
                <text className="ladder__name" x={left} y={two ? cy - fs * 0.42 : cy} dy="0.35em" textAnchor="end" style={{ fontSize: fs }}>{names[i]}</text>
                {two && <text className="ladder__role" x={left} y={cy + fs * 0.62} dy="0.35em" textAnchor="end">{named}</text>}
                <line className="ladder__rail" x1={floor} x2={Math.max(floor, px)} y1={cy} y2={cy} />
                {moved(i) && old >= floor && <circle className="ladder__old" cx={old} cy={cy} r={fs * 0.4} />}
                {px < floor ? <text x={floor + 2} y={cy} dy="0.35em" className="ladder__role">←</text> : <circle className="ladder__dot" cx={px} cy={cy} r={fs * 0.46} />}
                <text className="ladder__value" x={w} y={cy} dy="0.35em" textAnchor="end" style={{ fontSize: fs }}>{fmt(now[i])}</text>
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
