// The mean expected payout before and after, beside two fixed ways of betting. With `bands`, also the range the mean could take
// if the two bets of any pair were swapped.
import { AxisX, fmt, linear, useSize } from "../../chart";
import { remOf } from "../heads/glide";
import type { Payouts } from "./model";

export function Paid({ p, fill = false, bands = false }: { p: Payouts; bands?: boolean; /** Take the height there is, where there is more than the drawing needs. */ fill?: boolean }) {
  const [box, { w, h }] = useSize();
  const u = remOf() / 16, flat = w > 480 * u, least = (flat ? 28 : 50) * u, row = fill ? Math.min(84 * u, Math.max(least, (h - 50 * u) / 4)) : least, foot = 4 * row + 4 * u, H = foot + 44 * u, x = linear([2.2, 3], [flat ? 206 * u : 4 * u, w - 8 * u]);
  const rows = [
    { name: "Model’s bets, before", v: p.before.mean, range: bands ? p.before : undefined, is: "before" },
    { name: "Model’s bets, after", v: p.after.mean, range: bands ? p.after : undefined, is: "after" },
    { name: "Always the food with 54 tickets", v: p.favourite, is: "ref" },
    { name: "The best bet under each rule", v: p.optimal, is: "ref" },
  ];
  return (
    <div ref={box} className="paid" style={fill ? { height: "100%", minHeight: 4 * least + 50 * u } : { height: H }}>
      {w > 0 && <svg width={w} height={H}>
        <AxisX scale={x} ticks={[2.2, 2.4, 2.6, 2.8, 3]} format={(t) => t.toFixed(1)} title="Mean expected payout per bet" y={foot} x0={x(2.2)} x1={x(3)} grid={0} />
        {rows.map((r, i) => {
          const y = i * row + (flat ? row / 2 + 2 * u : 34 * u), right = x(r.range?.best ?? r.v);
          return (
            <g key={r.name} data-is={r.is}>
              <text className="paid__name" x={flat ? 0 : x(2.2)} y={flat ? y : i * row + 15 * u} dy={flat ? "0.35em" : undefined}>{r.name}</text>
              {r.range && <rect className="paid__range" x={x(r.range.worst)} width={right - x(r.range.worst)} y={y - 5 * u} height={10 * u} rx={2} />}
              <circle className="paid__dot" cx={x(r.v)} cy={y} r={5.5 * u} />
              <text className="paid__v" x={i > 1 ? x(r.v) - 11 * u : right + 9 * u} y={y} dy="0.35em" textAnchor={i > 1 ? "end" : "start"}>{fmt(r.v, 3)}</text>
            </g>
          );
        })}
      </svg>}
    </div>
  );
}
