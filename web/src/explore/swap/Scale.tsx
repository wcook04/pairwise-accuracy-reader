// The totals of both models on one axis: against the matched targets, against the swapped targets, with the reader's own
// choice of swaps, and, when it is asked for, the chance of every total when a coin decides each pair.
import { AxisX, linear, percent, ticks, useSize } from "../../chart";
import { rem } from "../groups/hooks";
import { half, type Chosen } from "./state";
import type { Side } from "./swaps";

export function Scale({ c }: { c: Chosen }) {
  const [ref, { w, h }] = useSize();
  const { study, total, flips } = c, random = c.see === "random", em = rem(), n = study.run.prompts.length, wide = w > 620;
  const sides = [study.unedited, study.doubled], most = Math.max(...sides.map((s) => s.totals.best));
  const left = wide ? 10 * em : 0.5 * em, right = w - (wide ? 6.4 : 1) * em;
  const X = linear([0, Math.min(n, Math.ceil((most * 1.12) / 5) * 5)], [left, right]);
  const bars = random ? 3.2 * em : 0, name = wide ? 0 : 1.5 * em, least = 3.6 * em + bars + name + (random ? 0.3 * em : 0), under = 2.9 * em;
  // The two lines share the height there is, up to a point.
  const row = Math.max(least, Math.min(least + 14 * em, (h - under - 0.2 * em) / 2)), foot = 2 * row + 0.2 * em;
  const tall = Math.max(...sides.flatMap((s) => [...s.chance.values()])), step = X(1) - X(0);
  const mixed = flips.some(Boolean) && !flips.every(Boolean);

  // The bar between the two marks takes a share of the room its line has.
  const thick = Math.max(1.5 * em, Math.min(4 * em, 0.34 * row, (row - bars - name) * 0.42));

  const line = (s: Side, i: number) => {
    const y = i * row + (row - least - (thick - 1.5 * em)) / 2 + name + bars + 1.4 * em + thick / 2, up = y - thick / 2, down = y + thick / 2, t = s.totals, mine = s === c.side, r = 0.42 * em;
    const [lo, hi] = t.matched >= t.swapped ? [t.swapped, t.matched] : [t.matched, t.swapped];
    const near = X(hi) - X(lo) < 8.5 * em, gap = `difference ${half(t.matched - t.swapped)}`, mean = `average ${half(t.random)}`, both = random ? `${gap}, ${mean}` : gap;
    // A word on each side of the line where the two marks are close together.
    const word = (at: number, text: string, outer: "start" | "end") => near
      ? <text x={X(at) + (outer === "start" ? 0.9 : -0.9) * em} y={y} dy="0.35em" textAnchor={outer}>{text}</text>
      : <text x={X(at)} y={up - 0.45 * em} textAnchor="middle">{text}</text>;
    const peak = Math.max(...s.chance.values()), tops = [...s.chance].filter(([, p]) => p > peak - 1e-9).map(([k]) => k), low = [...s.chance].find(([k, p]) => k > tops[0] && p < 0.4 * peak)?.[0] ?? t.best + 1;
    return (
      <g key={s.arm} className="sw-line" data-arm={s.arm}>
        <text className="sw-line__name" x={0} y={wide ? y : up - bars - 1.75 * em} dy="0.35em" data-now={mine || undefined}>{s.arm === "unedited" ? "Unedited" : "Eight heads doubled"}{near && !wide && `, ${both}`}</text>
        {random && <g className="sw-chance">
          {[...s.chance].map(([k, p]) => <rect key={k} x={X(k) - step * 0.42} width={step * 0.84} y={up - 1.45 * em - (bars * 0.82 * p) / tall} height={(bars * 0.82 * p) / tall} />)}
          {wide ? <text x={X(low) - step * 0.42 + 0.3 * em} y={up - 1.5 * em - bars * 0.6}>{tops.length === 1 ? `Most likely total: ${tops[0]}, chance ${percent(peak)}` : `Most likely totals: ${tops[0]} ${tops.length === 2 ? "and" : "to"} ${tops.at(-1)}, chance ${percent(peak)} each`}</text>
            : !near && <text x={right} y={up - bars - 1.75 * em} dy="0.35em" textAnchor="end">tallest bar: {percent(peak)}</text>}
        </g>}
        <rect className="sw-band" x={X(lo)} width={X(hi) - X(lo)} y={up} height={thick} />
        {!near && <text className="sw-gap" x={random ? X(lo) + (X(hi) - X(lo)) / 4 : (X(lo) + X(hi)) / 2} y={y} dy="0.35em" textAnchor="middle">{gap}</text>}
        {random && <g className="sw-mean"><line x1={X(t.random)} x2={X(t.random)} y1={up - 1.45 * em} y2={down} />{!near && <text x={X(t.random) + 0.4 * em} y={y} dy="0.35em">{mean}</text>}</g>}
        <rect className="sw-swapped" x={X(t.swapped) - r} y={y - r} width={2 * r} height={2 * r} rx={1.5} />
        <rect className="sw-matched" x={X(t.matched) - r} y={y - r} width={2 * r} height={2 * r} rx={1.5} />
        {word(t.swapped, `${t.swapped} swapped${near && wide && t.swapped === hi ? `, ${both}` : ""}`, t.swapped === hi ? "start" : "end")}
        {word(t.matched, `${t.matched} matched${near && wide && t.matched === hi ? `, ${both}` : ""}`, t.matched === hi ? "start" : "end")}
        {mine && mixed && !random && <g className="sw-mine" style={{ transform: `translate(${X(total)}px, ${y}px)` }}><circle r={r * 1.15} /><text y={thick / 2 + 1.1 * em} textAnchor="middle">{total} with your swaps</text></g>}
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
