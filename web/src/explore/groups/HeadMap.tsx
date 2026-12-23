// Where a group's eight heads are: a row for each layer that has any, a square for each head of the layer.
import { useSize } from "../../chart";
import { useHeads, type HeadGroups } from "../../study/load";
import { rem, useMoving } from "./hooks";
import { SELECTED } from "./measures";
import { nameOf, type Chosen } from "./state";

const layer = (id: string) => Number(id.split(".")[0]), head = (id: string) => Number(id.split(".")[1]);
export const layersOf = (set: HeadGroups): number[] => [...new Set(set.selected.map(layer))].sort((a, b) => a - b);
export const headsOf = (set: HeadGroups, arm: string) => [...(arm === SELECTED ? set.selected : set.controls[arm])].sort((a, b) => layer(a) - layer(b) || head(a) - head(b));

export function HeadMap({ c, over }: { c: Chosen; over: readonly string[] }) {
  const [ref, { w }] = useSize();
  const set = useHeads()[c.m], layers = layersOf(set), em = rem();
  const shown = over.length === 1 ? [over[0]] : over.length === 2 ? over : [c.g.arm, ...(c.h ? [c.h.arm] : [])];
  const moving = useMoving(shown.join());
  const x0 = 2.1 * em, right = 1.6 * em, pitch = (w - x0 - right) / set.heads, high = 1.3 * em, size = Math.min(pitch - 2, high - 5), y0 = 1.5 * em;
  const X = (i: number) => x0 + i * pitch, Y = (l: number) => y0 + layers.indexOf(l) * high;
  const foot = y0 + layers.length * high;
  const marks = set.heads > 20 ? [0, 8, 16, 24, 31] : [0, 5, 10, 15];
  return (
    <div ref={ref} className="gr__map" data-moving={moving || undefined}>
      {w > 0 && (
        <svg width={w} height={foot + 2.3 * em} role="img" aria-label={shown.map((a) => `${nameOf(a)}: heads ${headsOf(set, a).join(", ")}`).join(". ")}>
          <text className="axis__title" x={0} y={0.8 * em}>Layer</text>
          <text className="axis__title" x={w} y={0.8 * em} textAnchor="end">Heads in group</text>
          {layers.map((l) => (
            <g key={l}>
              <text className="axis__tick" x={x0 - 8} y={Y(l) + high / 2} dy="0.35em" textAnchor="end">{l}</text>
              {Array.from({ length: set.heads }, (_, i) => <rect key={i} className="gr__head" x={X(i)} y={Y(l) + (high - size) / 2} width={size} height={size} rx={1.5} />)}
              <text className="axis__tick" x={w} y={Y(l) + high / 2} dy="0.35em" textAnchor="end">{set.selected.filter((x) => layer(x) === l).length}</text>
            </g>
          ))}
          {[...shown].reverse().map((arm) => headsOf(set, arm).map((id, i) => (
            <rect key={`${arm === shown[0] ? "first" : "second"}${i}`} className="gr__its" data-second={arm !== shown[0] || undefined} style={{ transform: `translate(${X(head(id)) - 1}px, ${Y(layer(id)) + (high - size) / 2 - 1}px)` }} width={size + 2} height={size + 2} rx={2} />
          )))}
          {marks.map((i) => <text key={i} className="axis__tick" x={X(i) + size / 2} y={foot + 0.95 * em} textAnchor="middle">{i}</text>)}
          <text className="axis__title" x={x0 + (w - x0 - right) / 2} y={foot + 2.05 * em} textAnchor="middle">Number of the head in its layer, from 0</text>
        </svg>
      )}
    </div>
  );
}
