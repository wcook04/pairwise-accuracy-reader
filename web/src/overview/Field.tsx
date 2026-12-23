// The study's 96 rounds as dots: how the secret word compares with its rival runs across, a correct guess stands in the upper
// row and a wrong one in the lower. When the model changes, every dot travels to its new place.
import { useMemo, useRef, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { linear, tip, useSize } from "../chart";
import { rem } from "../explore/groups/hooks";
import { ratio, swarm, typical, type Played } from "./rounds";

interface Props { rounds: readonly Played[]; cards: Record<string, string[]>; version: 0 | 1; only: boolean; chosen: Played; onChoose(r: Played): void }
const TICKS = [[-3, "1/1,000"], [0, "1"], [3, "1,000"], [6, "1 million"], [9, "1 billion"], [12, "1 trillion"]] as const;
const right = (r: Played, k: 0 | 1) => r.guess[k] === r.target;

export function Field({ rounds, cards, version, only, chosen, onChoose }: Props) {
  const [ref, { w, h }] = useSize(), svg = useRef<SVGSVGElement>(null);
  const em = rem(), wide = w > 30 * em, small = 0.875 * em;
  const left = 0.75 * em, end = w - 0.75 * em, top = 1.9 * em, foot = h - 4.5 * em, lane = (foot - top) / 2, name = 1.75 * em, room = lane - name - 0.3 * em;
  const X = useMemo(() => {
    const all = rounds.flatMap((r) => [ratio(r, 0), ratio(r, 1)]);
    return linear([Math.min(...all) - 0.35, Math.max(...all) + 0.35], [left, end]);
  }, [rounds, left, end]);
  /** Where every dot stands in each version, at the largest size that fits the rows. */
  const { r, spots } = useMemo(() => {
    const lay = (size: number) => ([0, 1] as const).map((k) => {
      const out: { x: number; y: number }[] = [];
      for (const hit of [true, false]) {
        const mine = rounds.flatMap((x, i) => (right(x, k) === hit ? [i] : [])), xs = mine.map((i) => X(ratio(rounds[i], k))), ys = swarm(xs, 2 * size + 1.5);
        mine.forEach((i, at) => { out[i] = { x: xs[at], y: top + (hit ? 0 : lane) + name + room / 2 + ys[at] }; });
      }
      return { out, reach: Math.max(...out.map((s, i) => Math.abs(s.y - (top + (right(rounds[i], k) ? 0 : lane) + name + room / 2)))) + size };
    });
    let size = 0.62 * em, both = lay(size);
    while (size > 3 && Math.max(...both.map((b) => b.reach)) > room / 2) { size -= 0.25; both = lay(size); }
    return { r: size, spots: both.map((b) => b.out) };
  }, [rounds, X, top, lane, name, room, em]);

  const now = spots[version], hits = rounds.filter((x) => right(x, version)).length, wins = rounds.filter((x) => ratio(x, version) > 0).length;
  const turned = (x: Played) => right(x, 0) !== right(x, 1), open = rounds.map((_, i) => i).filter((i) => !only || turned(rounds[i]));
  const middle = Math.log10(typical(rounds, version)), times = Math.round(typical(rounds, version));
  const card = (x: Played) => { const n = cards[x.card]; return <><b>{x.clues.join(", ")}</b><br />Secret word: {n[x.target]}<br />Model’s guess: {n[x.guess[version]]}, {right(x, version) ? "correct" : "wrong"}</>; };
  const say = (x: Played) => { const n = cards[x.card]; return `${x.clues.join(", ")}: secret word ${n[x.target]}, guess ${n[x.guess[version]]}, ${right(x, version) ? "correct" : "wrong"}`; };
  const dot = (x: Played) => svg.current!.querySelector<SVGElement>(`[data-id="${x.id}"]`)!;
  const nearest = (e: MouseEvent) => {
    const box = svg.current!.getBoundingClientRect(), far = (i: number) => Math.hypot(now[i].x - e.clientX + box.left, now[i].y - e.clientY + box.top), best = open.reduce((a, b) => (far(b) < far(a) ? b : a));
    return far(best) < Math.max(24, 2 * r) ? rounds[best] : undefined;
  };
  const keys = (e: KeyboardEvent, i: number) => {
    const way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); return onChoose(rounds[i]); }
    if (!way) return;
    e.preventDefault();
    const line = [...open].sort((a, b) => now[a].x - now[b].x || now[a].y - now[b].y), to = rounds[line[Math.max(0, Math.min(line.length - 1, line.indexOf(i) + way))]];
    onChoose(to); dot(to).focus();
  };
  const tab = open.some((i) => rounds[i] === chosen) ? chosen : rounds[open[0]], one = X(0);

  return (
    <div ref={ref} className="field" data-only={only || undefined}>
      {w > 0 && h > 0 && (
        <svg ref={svg} width={w} height={h} role="group" aria-label="The 96 rounds, by how many times as probable the secret word is as its rival, and by whether the guess is correct"
          onClick={(e) => { const to = e.detail ? nearest(e) : undefined; if (to) onChoose(to); }}
          onPointerMove={(e) => { if (e.pointerType !== "mouse") return; const to = nearest(e); if (to) tip.show(dot(to), card(to)); else tip.hide(); }} onPointerLeave={() => tip.hide()}>
          <rect className="field__wins" x={one} y={top} width={end - one} height={foot - top} />
          <text className="field__pair" x={end} y={top - 0.6 * em} textAnchor="end">{wide ? <>Counted as correct by pairwise accuracy: <tspan>{wins}</tspan></> : <>Pairwise accuracy: <tspan>{wins} correct</tspan></>}</text>
          <line className="field__rule" x1={left} x2={end} y1={top + lane} y2={top + lane} /><line className="field__rule" x1={left} x2={end} y1={foot} y2={foot} />
          <line className="field__one" x1={one} x2={one} y1={top} y2={foot} />
          {[true, false].map((hit) => <text key={String(hit)} className="field__lane" data-hit={hit || undefined} x={left} y={top + (hit ? 0 : lane) + 1.35 * em}><tspan>{hit ? hits : rounds.length - hits}</tspan> {hit ? "correct" : "wrong"}</text>)}
          <text className="field__hint" x={end - 0.6 * em} y={foot - 0.7 * em} textAnchor="end">Choose a dot to see its round</text>
          {TICKS.filter(([t]) => wide || t % 6 === 0).map(([t, words]) => <g key={t} className="field__tick" transform={`translate(${X(t)}, ${foot})`}><line y2={5} /><text y={1.35 * em} textAnchor="middle">{words}</text></g>)}
          <g className="field__typical" style={{ transform: `translate(${X(middle)}px, ${foot}px)` }}><path d={`M0 ${1.75 * em} l${0.42 * em} ${0.72 * em} h${-0.84 * em} Z`} /><text x={0.7 * em} y={2.5 * em}>{times} times in a typical round</text></g>
          <text className="field__axis" x={(left + end) / 2} y={h - 0.45 * em} textAnchor="middle" style={{ fontSize: small }}>{wide ? "How many times as probable the secret word is as its rival" : "Secret word’s probability ÷ its rival’s"}</text>
          {only && open.map((i) => <line key={rounds[i].id} className="field__trail" data-hit={right(rounds[i], 1) || undefined} x1={spots[0][i].x} y1={spots[0][i].y} x2={spots[1][i].x} y2={spots[1][i].y} />)}
          {rounds.map((x, i) => {
            const off = only && !turned(x), lit = x === chosen;
            return (
              <g key={x.id} data-id={x.id} className="field__dot" data-hit={right(x, version) || undefined} data-off={off || undefined} style={{ transform: `translate(${now[i].x}px, ${now[i].y}px)`, "--i": i } as CSSProperties}
                role="button" tabIndex={x === tab ? 0 : -1} aria-pressed={lit} aria-hidden={off || undefined} aria-label={say(x)} onKeyDown={(e) => keys(e, i)}>
                {lit && <circle className="field__ring" r={r + 3.5} />}<circle className="field__mark" r={r} />
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
