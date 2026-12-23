// Every pair of groups once. Down, the group with the larger margin; across, the one with the smaller.
import { useRef, type KeyboardEvent } from "react";
import { useSize } from "../../chart";
import { agreement } from "../../study/score";
import { rem } from "./hooks";
import { said, digitsOf, type Chosen } from "./state";

interface Props { c: Chosen; over: readonly string[]; onOver(arms: readonly string[]): void; onChoose(a: string, b: string): void }

export function Triangle({ c, over, onOver, onChoose }: Props) {
  const [ref, { w: room }] = useSize();
  const svg = useRef<SVGSVGElement>(null);
  const { field: { groups, tally }, g, h } = c, n = groups.length, em = rem(), w = Math.min(room, 27 * rem());
  const x0 = 1.7 * em, y0 = 2.9 * em, cell = Math.max(8, Math.floor((w - x0 - 1) / n));
  const at = (arm?: string) => groups.findIndex((p) => p.arm === arm);
  const pairOf = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];
  const chosen = h && pairOf(at(g.arm), at(h.arm)), pointed = over.length === 2 ? pairOf(at(over[0]), at(over[1])) : null;
  const home: [number, number] = chosen ?? pairOf(at(g.arm), at(g.arm) === n - 1 ? 0 : at(g.arm) + 1);
  const one = over.length === 1 ? at(over[0]) : at(g.arm);
  const marks = [0, 4, 9, 14, 19];
  const keys = (event: KeyboardEvent, i: number, j: number) => {
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onChoose(groups[i].arm, groups[j].arm); return; }
    const d = ({ ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowUp: [-1, 0], ArrowDown: [1, 0] } as Record<string, [number, number]>)[event.key];
    if (!d) return;
    event.preventDefault();
    svg.current?.querySelector<SVGElement>(`[data-cell="${i + d[0]}-${j + d[1]}"]`)?.focus();
  };
  const key = (y: number, kind: "fewer" | "more" | "same", words: string) => (
    <g transform={`translate(${x0}, ${y})`}>
      <rect className="gr__cell" data-is={kind} width={0.8 * em} height={0.8 * em} y={-0.7 * em} rx={2} />
      <text x={1.2 * em} className={kind === "fewer" ? "gr__loud" : undefined}><tspan fontWeight={600}>{tally[kind]}</tspan> {words}</text>
    </g>
  );
  const high = y0 + n * cell;
  return (
    <div ref={ref} className="gr__triangle">
      {w > 0 && (
        <svg ref={svg} width={w} height={high} role="group" aria-label="The 190 pairs of groups" onPointerLeave={() => onOver([])}>
          <text className="axis__title" x={0} y={0.85 * em}>Row: the group with the larger margin. Column: the other group.</text>
          {marks.slice(1).map((i) => <text key={i} className="axis__tick" x={x0 + (i + 0.5) * cell} y={y0 - 6} textAnchor="middle">{i + 1}</text>)}
          {marks.slice(0, -1).map((i) => <text key={i} className="axis__tick" x={x0 + i * cell + cell - 7} y={y0 + (i + 0.5) * cell} dy="0.35em" textAnchor="end">{i + 1}</text>)}
          {one < n - 1 && <rect className="gr__own" x={x0 + (one + 1) * cell - 1} y={y0 + one * cell - 1} width={Math.max(0, (n - 1 - one) * cell + 1)} height={cell + 1} />}
          {one > 0 && <rect className="gr__own" x={x0 + one * cell - 1} y={y0 - 1} width={cell + 1} height={one * cell + 1} />}
          {groups.map((a, i) => groups.slice(i + 1).map((b, k) => {
            const j = i + 1 + k, is = agreement(a.hits, b.hits);
            const lit = chosen?.[0] === i && chosen[1] === j, near = pointed?.[0] === i && pointed[1] === j;
            return (
              <g key={`${i}-${j}`} data-cell={`${i}-${j}`} role="button" aria-pressed={lit} aria-label={said(a, b, digitsOf(c))} tabIndex={home[0] === i && home[1] === j ? 0 : -1}
                transform={`translate(${x0 + j * cell}, ${y0 + i * cell})`} className="gr__pair"
                onPointerEnter={() => onOver([a.arm, b.arm])} onFocus={(e) => e.currentTarget.matches(":focus-visible") && onOver([a.arm, b.arm])} onBlur={() => onOver([])}
                onClick={() => onChoose(a.arm, b.arm)} onKeyDown={(e) => keys(e, i, j)}>
                <rect className="gr__hit" width={cell} height={cell} />
                <rect className="gr__cell" data-is={is} data-lit={lit || undefined} data-near={near || undefined} x={1} y={1} width={cell - 2} height={cell - 2} rx={2} />
              </g>
            );
          }))}
          <text x={x0} y={high - 5.6 * em}>The group with the larger margin gave</text>
          {key(high - 4.1 * em, "fewer", "pairs: fewer correct answers")}
          {key(high - 2.6 * em, "more", "pairs: more correct answers")}
          {key(high - 1.1 * em, "same", "pairs: the same number")}
        </svg>
      )}
    </div>
  );
}
