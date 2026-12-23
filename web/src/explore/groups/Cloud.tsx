// The lead drawing: every group as a point, its margin across and its correct answers up.
import { useRef, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { around, AxisX, AxisY, linear, ticks, tip, useSize } from "../../chart";
import { SELECTED, type Group } from "./measures";
import { digitsOf, inText, nameOf, placeWords, type Chosen } from "./state";
import { useMoving, rem } from "./hooks";

interface Props { c: Chosen; over: readonly string[]; onOver(arms: readonly string[]): void; onChoose(arm: string): void; }
type Box = [x0: number, y0: number, x1: number, y1: number];
const meet = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

export function Cloud({ c, over, onOver, onChoose }: Props) {
  const [ref, { w, h }] = useSize();
  const svg = useRef<SVGSVGElement>(null);
  const { field, g, h: other } = c, digits = digitsOf(c);
  const moving = useMoving(`${c.m}/${c.raw}/${c.omit}`);
  const em = rem(), r = Math.max(6.5, 0.45 * em);
  const wide = w > 500;
  const left = 2.1 * em, right = w - (wide ? 6.9 * em : 0.8 * em), top = (wide ? 1.9 : 3.3) * em, foot = h - 3.1 * em;
  const hits = [...field.groups.map((p) => p.hits), field.unedited.hits];
  const xs = around(field.groups.map((p) => p.margin), 0.07);
  const X = linear(xs, [left, right]);
  // Room over the highest point for the line of words there.
  const low = Math.min(...hits) - 0.9, high = Math.max(...hits), unit = (foot - top - 2.7 * em) / (high - low);
  const Y = linear([low, high + Math.max(1.25, (2.7 * em) / unit)], [foot, top]);
  const step = (foot - top) / (Y.domain[1] - Y.domain[0]) < 1.3 * em ? 2 : 1;
  const yTicks = Array.from({ length: 1 + Math.max(...hits) - Math.min(...hits) }, (_, i) => Math.min(...hits) + i).filter((t) => t % step === 0);
  const xTicks = ticks(xs, wide ? 6 : 4), xDigits = Math.max(...xTicks.map((t) => (String(t).split(".")[1] ?? "").length));

  const above = field.groups.filter((p) => p.hits > g.hits).length;
  // The points that carry a name: the selected group always, the two in hand, and whatever is pointed at.
  const named = [...new Set([SELECTED, g.arm, ...(other ? [other.arm] : []), ...over])].map((arm) => field.groups.find((p) => p.arm === arm)!).filter(Boolean);
  const dots = field.groups.map((p): Box => [X(p.margin) - r, Y(p.hits) - r, X(p.margin) + r, Y(p.hits) + r]);
  const placed: Box[] = [];
  const labels = named.map((p) => {
    const text = `${nameOf(p.arm)}: ${p.hits} correct`, tw = text.length * 0.44 * em, x = X(p.margin), mid = Math.min(right - tw / 2, Math.max(left + tw / 2, x)), y = Y(p.hits), tall = 0.95 * em, gap = r + 10;
    const spots: { x: number; y: number; anchor: "middle" | "start" | "end"; box: Box }[] = [
      { x: mid, y: y - gap, anchor: "middle", box: [mid - tw / 2, y - gap - tall, mid + tw / 2, y - gap + 3] },
      { x: mid, y: y + gap + tall * 0.75, anchor: "middle", box: [mid - tw / 2, y + gap - 2, mid + tw / 2, y + gap + tall] },
      { x: x - gap, y: y + 0.32 * em, anchor: "end", box: [x - gap - tw, y - tall / 2, x - gap, y + tall / 2] },
      { x: x + gap, y: y + 0.32 * em, anchor: "start", box: [x + gap, y - tall / 2, x + gap + tw, y + tall / 2] },
    ];
    const line = Y(field.unedited.hits);
    const cost = ({ box }: (typeof spots)[number], i: number) => i * 0.1 + dots.filter((d) => meet(box, d)).length + 4 * placed.filter((d) => meet(box, d)).length + (box[0] < left || box[2] > right + 2 || box[3] > foot ? 9 : 0) + [line, ...(above ? [Y(g.hits + 0.5)] : [])].filter((l) => box[1] < l && box[3] > l).length * 1.5;
    const best = spots.map((s, i) => ({ ...s, at: cost(s, i) })).sort((a, b) => a.at - b.at)[0];
    placed.push(best.box);
    return { p, text, ...best };
  });

  const keys = (event: KeyboardEvent, i: number) => {
    const to = { ArrowRight: i - 1, ArrowUp: i - 1, ArrowLeft: i + 1, ArrowDown: i + 1, Home: field.groups.length - 1, End: 0 }[event.key];
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onChoose(field.groups[i].arm); return; }
    if (to === undefined) return;
    event.preventDefault();
    const next = field.groups[Math.max(0, Math.min(field.groups.length - 1, to))];
    onChoose(next.arm);
    svg.current?.querySelector<SVGElement>(`[data-arm="${next.arm}"]`)?.focus();
  };
  // Where points lie over one another, the one nearest to the pointer answers, and a second press chooses the next one under it.
  const nearest = (e: MouseEvent, again = false): Group => {
    const box = svg.current!.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
    const far = (p: Group) => Math.hypot(X(p.margin) - x, Y(p.hits) - y), [first, second] = [...field.groups].sort((a, b) => far(a) - far(b));
    return again && first === g && far(second) <= r ? second : first;
  };
  const point = (arm: string) => svg.current!.querySelector<SVGElement>(`[data-arm="${arm}"]`)!;
  const card = (p: Group) => <><b>{nameOf(p.arm)}</b><br />Pairwise margin {p.margin.toFixed(digits).replace("-", "−")} nats, {placeWords(p.places.margin)} of 20<br />{p.hits} correct answers, {placeWords(p.places.hits)}</>;
  const pair = other ? [g, other] : over.length === 2 ? over.map((a) => field.groups.find((p) => p.arm === a)!) : null;
  const line = over.length === 2 ? over.map((a) => field.groups.find((p) => p.arm === a)!) : pair;
  const at = (p: Group): CSSProperties => ({ transform: `translate(${X(p.margin)}px, ${Y(p.hits)}px)` });
  const ref2 = Y(field.unedited.hits);

  return (
    <div ref={ref} className="gr__plot" data-moving={moving || undefined}>
      {w > 0 && h > 0 && (
        <svg ref={svg} width={w} height={h} role="group" aria-label="Twenty groups of eight heads, by pairwise margin and correct answers">
          {above > 0 && !line && (
            <g className="gr__above">
              <rect x={left} y={top} width={right - left} height={Math.max(0, Y(g.hits + 0.5) - top)} />
              <text x={right - 0.6 * em} y={top + 1.25 * em} textAnchor="end">{above === 1 ? "One group" : `${above} groups`} gave more correct answers{wide && <> than {inText(g.arm)}</>}</text>
            </g>
          )}
          <AxisY scale={Y} ticks={yTicks} title={<><tspan className="gr__more">Correct answers out of {field.n} ↑</tspan><tspan dx="0.6em">top-1 accuracy</tspan></>} x={left} x1={right} y0={top} />
          <AxisX scale={X} ticks={xTicks} title={<><tspan className="gr__more">Pairwise margin in nats →</tspan>{wide && <tspan dx="0.6em">{c.raw ? "as measured" : "after temperature scaling"}</tspan>}</>} format={(x) => x.toFixed(xDigits).replace("-", "−")} y={foot} x0={left} x1={right} />
          <g className="gr__key" transform={`translate(${w}, ${wide ? top - 14 : top - 2.3 * em})`}>
            <text textAnchor="end">One control group, doubled</text>
            <circle className="gr__dot" cx={-10.35 * em} cy={-0.3 * em} r={r * 0.8} />
          </g>
          {!wide && <g className="gr__unedited" transform={`translate(0, ${top - 2.3 * em})`}><line x1={0} x2={1.7 * em} y1={-0.3 * em} y2={-0.3 * em} /><text x={2.1 * em}>Unedited: {field.unedited.hits}</text></g>}
          <g className="gr__unedited" style={{ transform: `translateY(${ref2}px)` }}>
            <line x1={left} x2={right} />
            {wide ? <><text x={right + 10} y={-0.25 * em}>Unedited model</text><text x={right + 10} y={0.95 * em}>{field.unedited.hits} correct</text></>
              : null}
          </g>
          {line && <line className="gr__between" x1={X(line[0].margin)} y1={Y(line[0].hits)} x2={X(line[1].margin)} y2={Y(line[1].hits)} />}
          {field.groups.map((p, i) => ({ p, i })).sort((a, b) => +(a.p.arm === g.arm) - +(b.p.arm === g.arm)).map(({ p, i }) => {
            const lit = p === g || p === other, near = over.includes(p.arm);
            return (
              <g key={p.arm === SELECTED ? p.arm : Number(p.arm.slice(-2))} data-arm={p.arm} className="gr__point" style={at(p)} role="button" tabIndex={p === g ? 0 : -1} aria-pressed={lit}
                aria-label={`${nameOf(p.arm)}: pairwise margin ${p.margin.toFixed(digits)}, ${p.hits} correct answers`}
                onClick={(e) => onChoose((e.detail ? nearest(e, true) : p).arm)} onKeyDown={(e) => keys(e, i)}
                onPointerMove={(e) => { if (e.pointerType !== "mouse") return; const to = nearest(e); if (over[0] === to.arm) return; onOver([to.arm]); tip.show(point(to.arm), card(to)); }} onPointerLeave={() => { onOver([]); tip.hide(); }}>
                <circle className="gr__hit" r={Math.max(14, r * 1.7)} />
                {(lit || near) && <circle className="gr__ring" data-lit={lit || undefined} r={r + 5} />}
                {p.arm === SELECTED ? <rect className="gr__selected" x={-r * 1.05} y={-r * 1.05} width={r * 2.1} height={r * 2.1} rx={1.5} /> : <circle className="gr__dot" r={r} />}
              </g>
            );
          })}
          {labels.map(({ p, text, x, y, anchor }) => <text key={p.arm} className="gr__name" data-lit={p === g || p === other || undefined} style={{ transform: `translate(${x}px, ${y}px)` }} textAnchor={anchor}>{text}</text>)}
        </svg>
      )}
    </div>
  );
}
