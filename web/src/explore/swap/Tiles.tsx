// Every pair of the set, each with its two counts: against the matched targets, then against the swapped targets.
import { useRef, type KeyboardEvent } from "react";
import { tip } from "../../chart";
import { bestOrder } from "./swaps";
import { correct } from "./swaps";
import { pairOf, type Chosen } from "./state";

export function Tiles({ c, onPress, onFlips }: { c: Chosen; onPress(i: number): void; onFlips(flips: boolean[]): void }) {
  const { study: { pairs }, side: { orders }, flips } = c, box = useRef<HTMLDivElement>(null);
  const rows = new Map<string, number[]>();
  pairs.forEach((_, i) => { const { topic } = pairOf(c, i); rows.set(topic, [...(rows.get(topic) ?? []), i]); });
  const lines = [...rows], most = bestOrder(orders);
  const total = correct(orders, flips), best = correct(orders, most), o = orders[c.at], here = pairOf(c, c.at).targets, lit = flips[c.at];
  const same = (f: readonly boolean[]) => f.every((x, i) => x === flips[i]);
  const keys = (event: KeyboardEvent, r: number, k: number) => {
    const d = ({ ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowUp: [-1, 0], ArrowDown: [1, 0] } as Record<string, [number, number]>)[event.key];
    if (!d) return;
    event.preventDefault();
    const row = lines[Math.max(0, Math.min(lines.length - 1, r + d[0]))][1];
    box.current?.querySelector<HTMLElement>(`[data-i="${row[Math.max(0, Math.min(row.length - 1, k + d[1]))]}"]`)?.focus();
  };
  const card = (i: number) => {
    const p = pairOf(c, i);
    return <><b>{p.a.prompt.clues.join(", ")}</b><br />Target {p.targets[0]}, model’s answer {p.answers[0]}<br /><b>{p.b.prompt.clues.join(", ")}</b><br />Target {p.targets[1]}, model’s answer {p.answers[1]}</>;
  };
  const none = flips.map(() => false), all = flips.map(() => true);
  const why = [same(none) && "“Match all” has no effect now, because no pair is swapped.", same(all) && "“Swap all” has no effect now, because every pair is swapped.", total === best && `“Largest total” has no effect now, because no choice of swaps gives more than ${best}.`].filter(Boolean).join(" ");
  return (
    <div className="sw-tiles" ref={box}>
      <div className="sw-key">
        <div className="sw-big" aria-hidden="true">
          <span className="sw-tile"><i data-on={lit ? undefined : ""} data-n={o.kept}>{o.kept}</i><i data-on={lit ? "" : undefined} data-n={o.swapped}>{o.swapped}</i></span>
          <small>matched</small><small>swapped</small>
        </div>
        <p>This square is the pair {here[0]} and {here[1]}. {["Neither", "One", "Both"][o.kept]} of its two answers {o.kept === 2 ? "are" : "is"} correct against the matched targets, and {["neither", "one", "both"][o.swapped]} against the swapped targets. The shaded number is counted in the total.</p>
      </div>
      <h3>All {pairs.length} pairs: {total} correct answers</h3>
      <div className="sw-tiles__rows">
        {lines.map(([topic, at], r) => (
          <div key={topic} className="sw-tiles__row">
            <span>{topic}</span>
            {at.map((i, k) => (
              <button key={i} type="button" className="sw-tile" data-i={i} data-lit={i === c.at || undefined} tabIndex={i === c.at ? 0 : -1} aria-pressed={flips[i]}
                aria-label={`${pairOf(c, i).targets.join(" and ")}: ${orders[i].kept} correct matched, ${orders[i].swapped} swapped. ${flips[i] ? "Swapped" : "Matched"}`}
                onClick={() => { tip.hide(); onPress(i); }} onKeyDown={(e) => keys(e, r, k)}
                onPointerEnter={(e) => e.pointerType === "mouse" && tip.show(e.currentTarget, card(i))} onPointerLeave={tip.hide}>
                <i data-on={flips[i] ? undefined : ""} data-n={orders[i].kept}>{orders[i].kept}</i><i data-on={flips[i] ? "" : undefined} data-n={orders[i].swapped}>{orders[i].swapped}</i>
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="sw-tiles__foot">
        <button type="button" className="control" disabled={same(none)} onClick={() => onFlips(none)}>Match all</button>
        <button type="button" className="control" disabled={same(all)} onClick={() => onFlips(all)}>Swap all</button>
        <button type="button" className="control" disabled={total === best} onClick={() => onFlips(most)}>Largest total</button>
        <button type="button" className="control" onClick={() => onFlips(flips.map(() => Math.random() < 0.5))}>Swap at random</button>
      </div>
      <p className="sw-why">{why}</p>
      <p>Swapping every pair that gains from it finds the largest total that any choice of swaps can give. Random assignment swaps each pair with probability one half. The paper compares the matched count with the expected count under random assignment, to measure how much of it depends on the pairing.</p>
    </div>
  );
}
