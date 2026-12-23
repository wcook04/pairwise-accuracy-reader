// One head at a time: what zeroing or doubling it does to D, beside what it adds directly and where it looks.
import { AxisX, fmt, linear, percent, ticks, useSize } from "../../chart";
import type { Query } from "../../router";
import { remOf } from "./glide";
import { useTouch } from "../../phone";
import { arrows, press } from "./Lead";
import type { Head } from "./model";

export function Rows({ heads, head, set, more = false }: { heads: Head[]; head: string; set(q: Query): void; /** Also what each part adds directly, and its attention on the clues. */ more?: boolean }) {
  const [box, { w }] = useSize(), coarse = useTouch();
  if (!w) return <div ref={box} className="hd-rows" />;
  const u = remOf() / 16, wide = more && w > 580 * u, small = w < 420 * u;
  const rowH = (coarse ? 44 : 21) * u, gap = 9 * u, top = 38 * u, foot = top + 8 * rowH + gap, H = foot + 44 * u;
  const yOf = (i: number) => top + (i + 0.5) * rowH + (i > 3 ? gap : 0);
  const names = small ? 46 * u : 112 * u, num = (small ? 68 : 82) * u;
  const side = wide ? Math.min(180 * u, (w - names) * 0.23) : 0;
  const plotEnd = w - (wide ? 2 * side + 2 * 30 * u : 0) - 2 * num;
  const x = linear([-2.1, 1.6], [names, plotEnd]);
  const d0 = plotEnd + 2 * num + 30 * u, a0 = d0 + side + 30 * u;
  const dx = linear([0, 0.6], [d0, d0 + side - 40 * u]), ax = linear([0, 0.6], [a0, a0 + side - 40 * u]);
  const choose = (id: string) => set({ head: id === heads[0].id ? undefined : id });
  return (
    <div ref={box} className="hd-rows" style={{ height: H }}>
      <svg width={w} height={H}>
        {heads.map((d, i) => d.id === head && <rect key={d.id} className="hd-row hd-row--on" x={small ? 0 : 56 * u} width={w - (small ? 0 : 56 * u)} y={yOf(i) - rowH / 2} height={rowH} rx={4} />)}
        <AxisX scale={x} ticks={[-2, -1, 0, 1]} title={plotEnd - names > 330 * u ? "Change in the mean pairwise margin (nats)" : "Change in margin (nats)"} format={(t) => fmt(t, 0, true)} y={foot} x0={names} x1={plotEnd} grid={top} />
        <line className="hd-zero" x1={x(0)} x2={x(0)} y1={top} y2={foot} />
        {wide && <>
          <AxisX scale={dx} ticks={ticks([0, 0.6], 3)} title="Direct effect (logits)" y={foot} x0={d0} x1={d0 + side - 40 * u} />
          <AxisX scale={ax} ticks={ticks([0, 0.6], 3)} title="Attention on the clues" format={(t) => percent(t, 0)} y={foot} x0={a0} x1={a0 + side - 40 * u} />
        </>}
        {["zeroed", "doubled"].map((t, i) => <g key={t}>
          <text className="hd-quiet" x={plotEnd + (i + 1) * num} y={12 * u} textAnchor="end">{t}</text>
          <text x={x(i ? heads[0].doubled : heads[0].zeroed)} y={31 * u} textAnchor="middle">{t}</text>
        </g>)}
        {!small && [["Earlier", 0], ["Later", 4]].map(([t, i]) => <text key={t} className="hd-quiet" x={0} y={yOf(i as number)} dy="0.35em">{t}</text>)}
        {heads.map((d, i) => {
          const y = yOf(i), on = d.id === head;
          return (
            <g key={d.id} className="hd-one" data-on={on || undefined} role="button" tabIndex={on ? 0 : -1} aria-pressed={on} aria-label={`Head ${d.id}: zeroed ${fmt(d.zeroed, 2, true)}, doubled ${fmt(d.doubled, 2, true)} nats`} onClick={() => choose(d.id)}
              onKeyDown={(e) => arrows(e, i, ".hd-one", heads.length, (k) => choose(heads[k].id)) || press(e, () => choose(d.id))}>
              <rect className="hd-hit" x={0} width={w} y={y - rowH / 2} height={rowH} />
              <text x={names - 12 * u} y={y} dy="0.35em" textAnchor="end" className="hd-id">{d.id}</text>
              <line className="hd-reach" x1={x(Math.min(0, d.zeroed, d.doubled))} x2={x(Math.max(0, d.zeroed, d.doubled))} y1={y} y2={y} />
              <circle className="hd-zeroed" cx={x(d.zeroed)} cy={y} r={5 * u} />
              <circle className="hd-doubled" cx={x(d.doubled)} cy={y} r={5 * u} />
              <text className="hd-num" x={plotEnd + num} y={y} dy="0.35em" textAnchor="end">{fmt(d.zeroed, 2, true)}</text>
              <text className="hd-num" x={plotEnd + 2 * num} y={y} dy="0.35em" textAnchor="end">{fmt(d.doubled, 2, true)}</text>
              {wide && <>
                <rect className="hd-bar" x={d0} width={Math.max(1, dx(d.direct) - d0)} y={y - 5 * u} height={10 * u} />
                <text className="hd-num" x={Math.max(d0, dx(d.direct)) + 7 * u} y={y} dy="0.35em">{fmt(d.direct, 2, true)}</text>
                <rect className="hd-bar" x={a0} width={Math.max(1, ax(d.clues) - a0)} y={y - 5 * u} height={10 * u} />
                <text className="hd-num" x={ax(d.clues) + 7 * u} y={y} dy="0.35em">{percent(d.clues, 0)}</text>
              </>}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
