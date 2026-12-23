// The totals of both models on one axis: against the matched targets, against the swapped targets, with the reader's own
// choice of swaps, and, when it is asked for, the chance of every total when a coin decides each pair.
import { AxisX, linear, percent, ticks, useSize } from "../../chart";
import { rem } from "../groups/hooks";
import { half, type Chosen } from "./state";
import type { Side } from "./swaps";

export function Scale({ c }: { c: Chosen }) {
  const [ref, { w, h }] = useSize();
  const { study, random, total, flips } = c, em = rem(), n = study.run.prompts.length, wide = w > 620;
  const sides = [study.unedited, study.doubled], most = Math.max(...sides.map((s) => s.totals.best));
  const left = wide ? 10 * em : 0.5 * em, right = w - (wide ? 6.4 : 1) * em;
  const X = linear([0, Math.min(n, Math.ceil((most * 1.12) / 5) * 5)], [left, right]);
  const bars = random ? 4.2 * em : 0, name = wide ? 0 : 1.5 * em, least = 3.5 * em + bars + name + (random ? 0.9 * em : 0), under = 2.9 * em;
  // The two lines share the height there is, up to a point.
  const row = Math.max(least, Math.min(least + 3 * em, (h - under - 0.2 * em) / 2)), foot = 2 * row + 0.2 * em;
  const tall = Math.max(...sides.flatMap((s) => [...s.chance.values()])), step = X(1) - X(0);
  const mixed = flips.some(Boolean) && !flips.every(Boolean);

  const line = (s: Side, i: number) => {
    const y = i * row + (row - least) / 2 + name + bars + 1.7 * em, t = s.totals, mine = s === c.side, r = 0.42 * em;
    const [lo, hi] = t.matched >= t.swapped ? [t.swapped, t.matched] : [t.matched, t.swapped];
    const near = X(hi) - X(lo) < 9 * em;
    // A word on each side of the line where the two marks are close together.
    const word = (at: number, text: string, outer: "start" | "end") => near && wide
      ? <text x={X(at) + (outer === "start" ? 0.9 : -0.9) * em} y={y} dy="0.35em" textAnchor={outer}>{text}</text>
      : <text x={X(at)} y={y - 0.85 * em} textAnchor="middle">{text}</text>;
    const peak = Math.max(...s.chance.values()), tops = [...s.chance].filter(([, p]) => p > peak - 1e-9).map(([k]) => k), low = [...s.chance].find(([k, p]) => k > tops[0] && p < 0.4 * peak)?.[0] ?? t.best + 1;
    return (
      <g key={s.arm} className="sw-line" data-arm={s.arm}>
        <text className="sw-line__name" x={0} y={wide ? y : y - bars - 2.4 * em} dy="0.35em" data-now={mine || undefined}>{s.arm === "unedited" ? "Unedited" : "Eight heads doubled"}</text>
        {random && <g className="sw-chance">
          {[...s.chance].map(([k, p]) => <rect key={k} x={X(k) - step * 0.42} width={step * 0.84} y={y - 1.9 * em - (bars * 0.82 * p) / tall} height={(bars * 0.82 * p) / tall} />)}
          {wide ? <text x={X(low) - step * 0.42 + 0.3 * em} y={y - 2 * em - bars * 0.62}>{tops.length === 1 ? `Most likely total: ${tops[0]}, chance ${percent(peak)}` : `Most likely totals: ${tops[0]} ${tops.length === 2 ? "and" : "to"} ${tops.at(-1)}, chance ${percent(peak)} each`}</text>
            : <text x={right} y={y - bars - 2.4 * em} dy="0.35em" textAnchor="end">tallest bar: {percent(peak)}</text>}
        </g>}
        <line x1={X(lo)} x2={X(hi)} y1={y} y2={y} />
        {random && <g className="sw-mean"><line x1={X(t.random)} x2={X(t.random)} y1={y - 1.9 * em} y2={y + 0.55 * em} /><text x={X(t.random)} y={y + 1.55 * em} textAnchor="middle">average {half(t.random)}</text></g>}
        <rect className="sw-swapped" x={X(t.swapped) - r} y={y - r} width={2 * r} height={2 * r} rx={1.5} />
        <rect className="sw-matched" x={X(t.matched) - r} y={y - r} width={2 * r} height={2 * r} rx={1.5} />
        {word(t.swapped, `${t.swapped} swapped`, t.swapped === hi ? "start" : "end")}
        {word(t.matched, `${t.matched} matched`, t.matched === hi ? "start" : "end")}
        {mine && mixed && <g className="sw-mine" style={{ transform: `translate(${X(total)}px, ${y}px)` }}><circle r={r * 1.15} /><text y={1.55 * em} textAnchor="middle">{total} with your swaps</text></g>}
      </g>
    );
  };
  return (
    <div ref={ref} className="sw-scale" style={{ minHeight: 2 * least + 0.2 * em + under }}>
      {w > 0 && (
        <svg width={w} height={foot + under} role="img" aria-label={sides.map((s) => `${s.arm === "unedited" ? "Unedited model" : "Eight heads doubled"}: ${s.totals.matched} correct against the matched targets, ${s.totals.swapped} against the swapped targets`).join(". ")}>
          <AxisX scale={X} ticks={ticks(X.domain, wide ? 10 : 5)} title={`Correct answers out of ${n} →`} y={foot} x0={left} x1={right} grid={0} />
          {sides.map(line)}
        </svg>
      )}
    </div>
  );
}
