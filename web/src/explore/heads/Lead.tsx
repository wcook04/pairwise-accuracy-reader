// The model as a wiring diagram, and a bar for the margin of each setting. The residual stream runs through 36 layers from
// left to right; a head reads from it and adds its output back. The controls stand on the drawing. The second run, above,
// is drawn only while outputs are being copied.
import { useEffect, useRef, type KeyboardEvent } from "react";
import { AxisX, linear, Seg, tip, useSize, fmt } from "../../chart";
import type { Query } from "../../router";
import { remOf, useGlide } from "./glide";
import { copies, queryOf, type Gain, type Head, type Measured, type Setting } from "./model";

const GAINS = [{ id: "1", label: "normal" }, { id: "2", label: "doubled" }] as const;

export function Lead({ heads, layers, four, now, base, own, head, clues, set, stacked = false }: { heads: Head[]; layers: number; /** The four settings with nothing copied, in the order of their bars. */ four: Measured[]; now: Measured; base: Measured; /** The same setting with nothing copied. */ own: Measured; head: string; clues: readonly string[]; set(q: Query): void; /** The bars stands under the diagram whatever the width. */ stacked?: boolean }) {
  const [box, { w, h }] = useSize();
  const { early, late, from } = now.setting;
  const second = useGlide(from ? 1 : 0);
  // The second run keeps its setting while it fades from view.
  const was = useRef<Gain>(1);
  useEffect(() => { if (from) was.current = from; }, [from]);
  const other = from ?? was.current;
  const lit = useGlide(now.D), place = useGlide(four.findIndex((f) => f.setting.early === early && f.setting.late === late));
  if (!w) return <div ref={box} className="hd-lead" />;
  const u = remOf() / 16, small = w < 480 * u, below = stacked || w < 860 * u;

  /* ---- Where things stand ---- */
  const chartH = (stacked ? 276 : 288) * u, laneH = below ? (small ? 330 : 286) * u : h;
  const scaleW = below ? w : Math.min(560 * u, Math.max(330 * u, w * 0.37));
  const laneW = below ? w : w - scaleW - 26 * u;
  const inW = small ? 0 : 74 * u, outW = small ? 0 : 84 * u;
  const thin = small ? 1.3 : Math.max(2, Math.min(6 * u, laneW / 175));
  const col = (laneW - inW - outW - (layers - 7) * thin) / heads.length;
  const at = new Map<string, number>(), slabs: { layer: number; x: number; w: number }[] = [];
  let x = inW;
  for (let layer = 0; layer < layers; layer++) {
    const here = heads.filter((d) => Number(d.id.split(".")[0]) === layer);
    const width = here.length ? here.length * col : thin;
    here.forEach((d, i) => at.set(d.id, x + i * col));
    slabs.push({ layer, x, w: width });
    x += width;
  }
  const end = x, tall = 26 * u, chip = Math.min(56 * u, Math.max(36 * u, col - 15 * u));
  const beside = col > chip + 11 * u, outAt = beside ? col - 7 * u : col * 0.8, chipAt = beside ? 3 * u : (col - chip) / 2;
  const notes = wrap(["The line along the bottom is the running result.", "Each head reads it and adds its output to it."], laneW > 560 * u);
  const ctrlTop = (notes.length * 17 - 14) * u;      // under the note
  const feet = small ? 20 * u : 0;                   // on a phone what goes in and out is written under the line
  const stream = laneH - (laneW < 860 * u ? 100 : 78) * u - feet;   // the stream of this run
  const upper = ctrlTop + 38 * u;                    // the stream of the second run
  const upperHead = upper + 13 * u;
  const headY = (ctrlTop + 46 * u) + second * (upperHead + tall + 25 * u - ctrlTop - 46 * u);
  const multY = stream - 30 * u;
  const spans = (["early", "late"] as const).map((group) => { const g = heads.filter((d) => d.group === group); return { group, a: at.get(g[0].id)!, b: at.get(g[g.length - 1].id)! + col }; });
  const wire = (gain: Gain) => (gain === 2 ? 6 : 2) * u;

  // The second run always has the earlier parts at the other strength, unless the address asks for the same.
  const chosen = (change: Partial<Setting>) => { const next = { ...now.setting, ...change }; set(queryOf({ ...next, from: next.from && ((3 - next.early) as Gain) })); };
  const strength = other === 2 ? "doubled" : "normal";

  /* ---- The bars ---- */
  const sx = below ? 0 : w - scaleW, sy = below ? laneH + 14 * u : 0;
  const barEnd = w - 184 * u, bx = linear([0, 11], [sx + 6 * u, barEnd]);
  const top = sy + 40 * u, foot = Math.min(top + 4 * 84 * u, sy + (below ? chartH : h) - 44 * u), rowH = (foot - top) / 4;
  const rowOf = (m: Measured) => four.findIndex((f) => f.setting.early === m.setting.early && f.setting.late === m.setting.late);
  const full = (m: Measured) => <><b>{m.name === "None" ? "Unedited model" : `${m.name} heads doubled`}</b><br />Mean pairwise margin {fmt(m.D, 3)} nats. {m.hits} of {m.rows.length} answers are correct</>;

  return (
    <div ref={box} className="hd-lead" style={below ? { height: laneH + 14 * u + chartH } : undefined}>
      <svg width={w} height={below ? laneH + 14 * u + chartH : h}>
        {/* The 36 layers. Those with one of the eight heads are drawn wide. */}
        {slabs.map((s) => <rect key={s.layer} className={s.w > thin ? "hd-slab" : "hd-slab hd-slab--thin"} x={s.x + (s.w > thin ? 1 : 0.5)} width={Math.max(0.8, s.w - (s.w > thin ? 2 : 1))} y={headY - 9 * u} height={stream + 10 * u - headY + 9 * u} rx={3} />)}
        {small
          ? <text className="hd-quiet" x={0} y={headY - 15 * u} style={{ opacity: Math.max(0, 1 - 2 * second) }}>Layers 0 to 20, at the left, are not changed</text>
          : ["Layers 0 to 20,", "not changed"].map((t, i) => <text key={t} className="hd-quiet" x={slabs[21].x - 6 * u} y={stream + (27 + 16 * i) * u} textAnchor="end">{t}</text>)}
        {notes.map((t, i) => <text key={t} className="hd-quiet" x={0} y={(12 + 17 * i) * u}>{t}</text>)}
        {slabs.filter((s) => s.w > thin).map((s) => <text key={s.layer} className="hd-quiet" x={s.x + s.w / 2} y={stream + 27 * u + feet} textAnchor="middle">{laneW > 760 * u ? `Layer ${s.layer}` : s.layer}</text>)}

        {!small && <text className="hd-quiet" x={at.get(heads[0].id)! + 2} y={headY - 17 * u} style={{ opacity: Math.max(0, 1 - 2 * second) }}>{heads[0].id} is head {heads[0].id.split(".")[1]} of layer {heads[0].id.split(".")[0]}</text>}

        {/* The second run, faint, above. */}
        <g className="hd-second" style={{ opacity: second }} aria-hidden={!from}>
          {second > 0 && <>
            <line className="hd-stream" x1={inW * 0.2} x2={end} y1={upper} y2={upper} />
            <text x={small ? 0 : inW * 0.2} y={upper - 9 * u} className="hd-second__name">Second run on the same prompt, earlier heads {strength}</text>
            {heads.map((d) => { const x0 = at.get(d.id)!, isLate = d.group === "late"; return (
              <g key={d.id}>
                <line className="hd-wire" x1={x0 + chipAt + chip * 0.3} x2={x0 + chipAt + chip * 0.3} y1={upper} y2={upperHead} strokeWidth={1.5 * u} />
                {!isLate && <path className="hd-wire" d={`M${x0 + chipAt + chip / 2} ${upperHead + tall} v${9 * u} H${x0 + outAt} V${upper}`} strokeWidth={wire(other)} />}
                <rect className="hd-chip" x={x0 + chipAt} y={upperHead} width={chip} height={tall} rx={5} />
                <text x={x0 + chipAt + chip / 2} y={upperHead + tall / 2} dy="0.35em" textAnchor="middle">{d.id}</text>
              </g>); })}
          </>}
        </g>

        {/* This run. */}
        {small
          ? <><text x={0} y={stream + 21 * u}>the prompt →</text><text x={w} y={stream + 21 * u} textAnchor="end">→ scores for the sixteen answers</text></>
          : <>
              {["The prompt:", ...clues.map((c, i) => c + (i < clues.length - 1 ? "," : ""))].map((t, i, a) => <text key={t} x={0} y={stream - (a.length - i) * 17 * u + 6 * u} className={i ? "hd-quiet" : undefined}>{t}</text>)}
              {["Scores for", "the sixteen", "answers"].map((t, i) => <text key={t} x={end + 16 * u} y={stream + (i - 1) * 17 * u} dy="0.35em">{t}</text>)}
              <path className="hd-tip" d={`M${end + 4 * u} ${stream - 5 * u} l${8 * u} ${5 * u} l${-8 * u} ${5 * u}z`} />
            </>}
        <line className="hd-stream" x1={0} x2={end + (small ? 0 : 6 * u)} y1={stream} y2={stream} strokeWidth={3 * u} />
        {heads.map((d) => {
          const x0 = at.get(d.id)!, mid = x0 + chipAt + chip / 2, g = d.group === "early" ? early : late, crossed = d.group === "late" && !!from, out = x0 + outAt, on = d.id === head;
          return (
            <g key={d.id} className="hd-head" data-on={on || undefined} data-gain={g} role="button" tabIndex={0} aria-pressed={on} aria-label={`Head ${d.id}, ${g === 2 ? "doubled" : "normal"}`} onClick={() => set({ head: d.id === heads[0].id ? undefined : d.id })} onKeyDown={(e) => press(e, () => set({ head: d.id === heads[0].id ? undefined : d.id }))}>
              <rect className="hd-hit" x={x0} width={col} y={headY - 9 * u} height={stream - headY + 9 * u} />
              <line className="hd-wire" x1={x0 + chipAt + chip * 0.3} x2={x0 + chipAt + chip * 0.3} y1={stream} y2={headY + tall} strokeWidth={1.5 * u} />
              {crossed
                ? <>
                    <path className="hd-wire hd-wire--cut" d={`M${mid + 5 * u} ${headY + tall} v${9 * u} h${6 * u}`} strokeWidth={2 * u} />
                    <path className="hd-wire hd-wire--copy" pathLength={1} d={`M${x0 + chipAt + chip / 2} ${upperHead + tall} v${9 * u} H${out} V${g === 2 ? multY - 10 * u : stream}`} strokeWidth={2 * u} style={{ opacity: second }} />
                  </>
                : <path className="hd-wire" d={`M${mid + 5 * u} ${headY + tall} v${9 * u} H${out} V${g === 2 ? multY - 10 * u : stream}`} strokeWidth={2 * u} />}
              {g === 2 && <line className="hd-wire" x1={out} x2={out} y1={multY + 8 * u} y2={stream} strokeWidth={wire(g)} />}
              {g === 2 && <text className="hd-gain" x={out + 6 * u} y={multY} dy="0.35em" textAnchor="end">×2</text>}
              <circle className="hd-join" cx={out} cy={stream} r={(g === 2 ? 5 : 3.5) * u} />
              <rect className="hd-chip" x={x0 + chipAt} y={headY} width={chip} height={tall} rx={5} />
              <text x={mid} y={headY + tall / 2} dy="0.35em" textAnchor="middle">{d.id}</text>
            </g>
          );
        })}
        {spans.map((s) => <path key={s.group} className="hd-span" d={`M${s.a + 3} ${stream + 35 * u + feet} v${4 * u} H${s.b - 3} v${-4 * u}`} />)}

        {/* The margin of the four settings. A chosen bar whose later outputs are copied moves to its new value. */}
        <AxisX scale={bx} ticks={[0, 2, 4, 6, 8, 10]} title="Mean pairwise margin (nats)" y={foot} x0={bx(0)} x1={barEnd} grid={top} />
        {[["Change", w - 100 * u], ["Correct answers", w]].map(([t, cx]) => <text key={t} className="hd-quiet" x={cx} y={sy + 14 * u} textAnchor="end">{t}</text>)}
        <text className="hd-quiet" x={w} y={sy + 30 * u} textAnchor="end">of {base.rows.length} (top-1)</text>
        <rect className="hd-row hd-row--on" x={sx - 4 * u} width={w - sx + 8 * u} y={top + place * rowH + 1} height={rowH - 2} rx={4} />
        {four.map((f, i) => {
          const on = i === rowOf(now), m = on ? now : f, py = top + i * rowH, y1 = py + Math.min(rowH * 0.47, rowH / 2 - 3 * u), tall = Math.min(rowH * 0.36, 24 * u), D = on ? lit : f.D;
          return (
            <g key={f.arm} className="hd-mark" data-on={on || undefined} role="button" tabIndex={on ? 0 : -1} aria-pressed={on} aria-label={`${f.name === "None" ? "Unedited model" : `${f.name} heads doubled`}: mean pairwise margin ${fmt(m.D)} nats, ${m.hits} of ${m.rows.length} correct`} onClick={() => chosen(f.setting)} onPointerEnter={(e) => tip.show(e, full(m))} onPointerLeave={tip.hide}
              onKeyDown={(e) => arrows(e, i, ".hd-mark", four.length, (k) => chosen(four[k].setting)) || press(e, () => chosen(f.setting))}>
              <rect className="hd-hit" x={sx} width={w - sx} y={py} height={rowH} />
              <text x={bx(0)} y={py + rowH * 0.27} dy="0.2em">{f.name === "None" ? "No heads doubled (unedited)" : `${f.name} heads doubled`}{on && copies(now.setting) && ", copied"}</text>
              <rect className="hd-margin" x={bx(0)} width={Math.max(0, bx(D) - bx(0))} y={y1} height={tall} />
              {on && copies(now.setting) && <line className="hd-own" x1={bx(own.D)} x2={bx(own.D)} y1={y1 - 3 * u} y2={y1 + tall + 3 * u} />}
              <text className="hd-num" x={bx(Math.max(D, on && copies(now.setting) ? own.D : 0)) + 7 * u} y={y1 + tall / 2} dy="0.35em">{fmt(D)}</text>
              <text className="hd-num" x={w - 100 * u} y={y1 + tall / 2} dy="0.35em" textAnchor="end">{m.arm === base.arm ? "" : fmt(m.D - base.D, 3, true)}</text>
              <text className="hd-num" x={w} y={y1 + tall / 2} dy="0.35em" textAnchor="end">{m.hits}</text>
            </g>
          );
        })}
      </svg>
      {spans.map((s) => (
        <div key={s.group} className={laneW < 860 * u ? "hd-ctrl hd-ctrl--mid hd-ctrl--stack" : "hd-ctrl hd-ctrl--mid"} style={{ left: (s.a + s.b) / 2, top: stream + 43 * u + feet }}>
          <Seg label={s.group === "early" ? "Four earlier heads" : "Four later heads"} value={String(s.group === "early" ? early : late)} options={GAINS} onChange={(id) => chosen({ [s.group]: Number(id) as Gain })} />
        </div>
      ))}
    </div>
  );
}

/** One line where there is room for both sentences, otherwise two. */
const wrap = (says: string[], wide: boolean) => (wide ? [says.join(" ")] : says);

/** Arrow keys along a column of marks: the next one is chosen and takes the focus. */
export function arrows(e: KeyboardEvent<SVGGElement>, i: number, marks: string, n: number, choose: (k: number) => void): boolean {
  const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
  if (!by) return false;
  e.preventDefault();
  const to = (i + by + n) % n;
  choose(to);
  e.currentTarget.parentElement?.querySelectorAll<SVGGElement>(marks)[to]?.focus();
  return true;
}

export function press(event: { key: string; preventDefault(): void }, act: () => void) {
  if (event.key !== "Enter" && event.key !== " ") return;
  event.preventDefault();
  act();
}

/** Rows as near to their values as they can stand without touching; `ys` runs down the page. */
export function spread(ys: readonly number[], gap: number, lo: number, hi: number): number[] {
  const out = [...ys];
  for (let k = 0; k < 200; k++) {
    for (let i = 1; i < out.length; i++) {
      const over = gap - (out[i] - out[i - 1]);
      if (over > 0) { out[i - 1] -= over / 2; out[i] += over / 2; }
    }
    if (out[0] < lo) out[0] = lo;
    if (out[out.length - 1] > hi) out[out.length - 1] = hi;
  }
  return out;
}
