// The four comparisons with activation patching: the margin when the later heads keep their own outputs, and when those
// outputs are copied from a second run in which the earlier heads have the other setting.
import { AxisX, fmt, linear, Seg, useSize } from "../../chart";
import { useTouch } from "../../phone";
import type { Query } from "../../router";
import { remOf } from "./glide";
import { arrows, press } from "./Lead";
import { queryOf, type Gain, type Measured } from "./model";

export interface Comparison { own: Measured; copied: Measured }

export function Copied({ pairs, now, set }: { pairs: readonly Comparison[]; now: Measured; set(q: Query): void }) {
  const [box, { w }] = useSize(), coarse = useTouch(), { early, late, from } = now.setting;
  const u = remOf() / 16, small = w < 560 * u, rowH = (small ? 52 : coarse ? 46 : 27) * u, top = (small ? 24 : 42) * u, foot = top + 4 * rowH, H = foot + 44 * u;
  const x0 = small ? 62 * u : 290 * u, x1 = w - (small ? 96 : 90) * u, x = linear([6.8, 10.4], [x0, x1]);
  const choose = (k: number) => { const { early: e, late: l } = pairs[k].own.setting; set({ show: "copy", ...queryOf({ early: e, late: l, from: (3 - e) as Gain }) }); };
  return (
    <div className="hd-copied">
      <Seg label="Outputs of the four later heads" value={from ? "copy" : "own"} options={[{ id: "own", label: "their own" }, { id: "copy", label: small ? "copied" : "copied from the second run" }]}
        onChange={(id) => set({ show: "copy", ...queryOf({ early, late, from: id === "own" ? undefined : ((3 - early) as Gain) }) })} />
      <div ref={box} style={{ height: H }}>
        {w > 0 && <svg width={w} height={H}>
          <AxisX scale={x} ticks={[7, 8, 9, 10]} title="Mean pairwise margin (nats)" y={foot} x0={x0} x1={x1} grid={top} />
          {!small && <><text className="hd-quiet" x={0} y={31 * u}>Doubled in this run</text><text className="hd-quiet" x={132 * u} y={31 * u}>Doubled in the second run</text></>}
          <text className="hd-quiet" x={w} y={(small ? 14 : 31) * u} textAnchor="end">Change</text>
          {pairs.map(({ own, copied }, i) => {
            const on = own.setting.early === early && own.setting.late === late, y = top + (i + (small ? 0.68 : 0.5)) * rowH, second = NAMES[2 - own.setting.early][own.setting.late - 1], right = copied.D > own.D;
            return (
              <g key={own.arm} className="hd-one" data-on={on || undefined} role="button" tabIndex={on ? 0 : -1} aria-pressed={on} aria-label={`${NAMES[own.setting.early - 1][own.setting.late - 1]} doubled in this run, ${second} in the second run: ${fmt(own.D, 3)} nats with their own outputs, ${fmt(copied.D, 3)} with copied outputs`} onClick={() => choose(i)}
                onKeyDown={(e) => arrows(e, i, ".hd-one", pairs.length, choose) || press(e, () => choose(i))}>
                <rect className={on ? "hd-hit hd-row--on" : "hd-hit"} x={-4 * u} width={w + 8 * u} y={top + i * rowH + 1} height={rowH - 2} rx={4} />
                {small
                  ? <text x={0} y={top + i * rowH + 16 * u}>Doubled: {NAMES[own.setting.early - 1][own.setting.late - 1].toLowerCase()}. In the second run: {second.toLowerCase()}.</text>
                  : <><text x={0} y={y} dy="0.35em">{NAMES[own.setting.early - 1][own.setting.late - 1]}</text><text x={132 * u} y={y} dy="0.35em">{second}</text></>}
                <line className="hd-reach" x1={x(own.D)} x2={x(copied.D)} y1={y} y2={y} />
                <circle className="hd-zeroed" cx={x(own.D)} cy={y} r={5 * u} /><circle className="hd-doubled" cx={x(copied.D)} cy={y} r={5 * u} />
                <text className="hd-num" x={x(own.D) + (right ? -10 : 10) * u} y={y} dy="0.35em" textAnchor={right ? "end" : "start"}>{small && !i && "own "}{fmt(own.D)}</text>
                <text className="hd-num" x={x(copied.D) + (right ? 10 : -10) * u} y={y} dy="0.35em" textAnchor={right ? "start" : "end"}>{fmt(copied.D)}{small && !i && " copied"}</text>
                <text className="hd-num" x={w} y={y} dy="0.35em" textAnchor="end">{fmt(copied.D - own.D, 3, true)}</text>
              </g>
            );
          })}
          {/* The first row names its two marks. */}
          {!small && <><text x={x(pairs[0].own.D)} y={31 * u} textAnchor="middle">own</text><text x={x(pairs[0].copied.D)} y={31 * u} textAnchor="middle">copied</text></>}
        </svg>}
      </div>
    </div>
  );
}
/** Which heads are doubled, by the multiplier on the earlier four and on the later four. */
const NAMES = [["None", "Later four"], ["Earlier four", "All eight"]] as const;
