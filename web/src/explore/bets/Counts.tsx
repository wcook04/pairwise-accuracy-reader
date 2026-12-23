// How many of the 72 pairs had each kind of bets, before and after head 32.0 was set to zero.
import { AxisX, linear, useSize } from "../../chart";
import type { BetPair, Kind } from "../../study/bets";
import { remOf } from "../heads/glide";
import { countKind } from "./model";

export const KIND: Record<Kind, { name: string; says: string }> = {
  Optimal: { name: "The best bet under both rules", says: "each bet is the best one under its own rule" },
  Repeats: { name: "The same bet under both rules", says: "the same food twice, so at most one of the two bets is the best one" },
  Reverse: { name: "The two best bets, each under the wrong rule", says: "each bet is the best one under the other rule" },
  Other: { name: "Any other two bets", says: "two different bets, one of them on Fish" },
};
export const ORDER = ["Optimal", "Repeats", "Reverse", "Other"] as const satisfies readonly Kind[];

export function Counts({ pairs, fill = false }: { pairs: readonly BetPair[]; /** Take the height there is, where there is more than the drawing needs. */ fill?: boolean }) {
  const [box, { w, h }] = useSize();
  const u = remOf() / 16, least = 60 * u, row = fill ? Math.min(118 * u, Math.max(least, (h - 48 * u) / 4)) : least, foot = 4 * row, H = foot + 44 * u;
  const x0 = 48 * u, x1 = w - 30 * u, x = linear([0, 70], [x0, x1]), bar = Math.min(26 * u, (row - 28 * u) / 2);
  return (
    <div ref={box} className="counts" style={fill ? { height: "100%", minHeight: 4 * least + 48 * u } : { height: H }}>
      {w > 0 && <svg width={w} height={H} role="img" aria-label={ORDER.map((k) => `${KIND[k].name}: ${countKind(pairs, "top", k)} pairs before, ${countKind(pairs, "target_1", k)} after`).join(". ")}>
        <AxisX scale={x} ticks={[0, 10, 20, 30, 40, 50, 60, 70]} title={`Number of pairs of games, of ${pairs.length}`} y={foot} x0={x0} x1={x1} />
        {ORDER.map((k, i) => (
          <g key={k}>
            <text className="counts__name" x={0} y={i * row + 14 * u}>{KIND[k].name}</text>
            {(["top", "target_1"] as const).map((arm, j) => {
              const n = countKind(pairs, arm, k), y = i * row + 20 * u + j * (bar + 2 * u);
              return (
                <g key={arm} data-arm={arm}>
                  <text className="counts__arm" x={x0 - 8 * u} y={y + bar / 2} dy="0.35em" textAnchor="end">{j ? "after" : "before"}</text>
                  <rect x={x0} width={Math.max(0, x(n) - x0)} y={y} height={bar} />
                  <text className="paid__v" x={x(n) + 7 * u} y={y + bar / 2} dy="0.35em">{n}</text>
                </g>
              );
            })}
          </g>
        ))}
      </svg>}
    </div>
  );
}
