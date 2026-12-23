// The expected payout of three bets as the payment for a miss goes from 0 to 4. Arithmetic, apart from the two rules tested.
import { useRef, type PointerEvent } from "react";
import { AxisX, AxisY, fmt, linear, Slider, useSize } from "../../chart";
import { RULES } from "../../study/bets";
import { remOf } from "../heads/glide";
import { spread } from "../heads/Lead";
import { pays, type State } from "./model";

export function Lines({ s, setW, height }: { s: State; setW(w: number): void; height?: number }) {
  const [box, { w, h }] = useSize(), svg = useRef<SVGSVGElement>(null);
  const u = remOf() / 16, L = 26 * u, R = 104 * u, top = 34 * u, H = height ? height * u : h, foot = H - 44 * u;
  const x = linear([0, 4], [L, w - R]), y = linear([0, 4.6], [foot, top]);
  const at = [s.fav, s.other, "Fish"];
  const best = pays(s.fav, s.fav, s.w) >= pays(s.fav, s.other, s.w) ? s.fav : s.other;
  const values = at.map((food) => ({ food, v: pays(s.fav, food, s.w) })).sort((a, b) => b.v - a.v);
  const ends = at.map((food) => ({ food, end: pays(s.fav, food, 4) })).sort((a, b) => b.end - a.end || pays(s.fav, b.food, 0) - pays(s.fav, a.food, 0));
  const places = spread(ends.map((d) => y(d.end)), 16 * u, top - 2 * u, foot);
  const drag = (e: PointerEvent) => { const r = svg.current!.getBoundingClientRect(); setW(Math.min(4, Math.max(0, Math.round(x.invert(e.clientX - r.left) * 10) / 10))); };
  return (
    <div className="lines">
      <div ref={box} className="lines__plot" style={height ? { height: H, flex: "none" } : undefined}>
        {w > 0 && H > 90 && <svg ref={svg} width={w} height={H} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag(e); }} onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && drag(e)}>
          <AxisY scale={y} ticks={[0, 1, 2, 3, 4]} title="Expected payout of one bet" x={L} x1={w - R} y0={26 * u} />
          <AxisX scale={x} ticks={[0, 1, 2, 3, 4]} title="What a miss pays" y={foot} x0={L} x1={w - R} />
          {RULES.map((r) => <line key={r} className="lines__rule" x1={x(r)} x2={x(r)} y1={top} y2={foot} />)}
          {[...at].sort((a, b) => +(a === best) - +(b === best)).map((food) => <path key={food} className="lines__line" data-best={food === best || undefined} d={`M${x(0)} ${y(pays(s.fav, food, 0))}L${x(4)} ${y(pays(s.fav, food, 4))}`} />)}
          <line className="lines__now" x1={x(s.w)} x2={x(s.w)} y1={top} y2={foot} />
          {values.map((d) => <circle key={d.food} className="lines__dot" cx={x(s.w)} cy={y(d.v)} r={4.5 * u} />)}
          {ends.map((d, i) => <text key={d.food} x={w - R + 8 * u} y={places[i]} dy="0.35em" data-best={d.food === best || undefined}>{d.food} <tspan className="lines__v">{fmt(pays(s.fav, d.food, s.w))}</tspan></text>)}
          <text className="axis__title" x={w} y={12 * u} textAnchor="end">When a miss pays {s.w}</text>
        </svg>}
      </div>
      <div style={{ paddingLeft: L - 9, paddingRight: R - 9 }}><Slider label="A miss pays" value={s.w} min={0} max={4} step={0.1} onChange={setW} format={String} marks={[{ at: 0, label: "rule 1" }, { at: 3, label: "rule 2" }]} /></div>
    </div>
  );
}
