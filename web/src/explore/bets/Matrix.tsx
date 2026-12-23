// All 72 pairs of games. A tile is one pair, with the first letters of its two bets. Rows sort the pairs by the unedited
// model's bets, columns by the bets with head 32.0 ablated.
import type { KeyboardEvent } from "react";
import { tip } from "../../chart";
import { kindOf, type BetPair } from "../../study/bets";
import type { Query } from "../../router";
import { KIND, ORDER } from "./Counts";
import type { State } from "./model";

const status = (p: BetPair, bet: string, i: number) => (bet === p.optimal[i] ? "target" : bet === p.optimal[1 - i] ? "rival" : "third");

export function Matrix({ pairs, s, set }: { pairs: readonly BetPair[]; s: State; set(q: Query): void }) {
  const arm = s.arm;
  const step = (e: KeyboardEvent<HTMLElement>) => {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    const all = [...e.currentTarget.closest(".matrix")!.querySelectorAll<HTMLElement>(".tile")], to = all[(all.indexOf(e.currentTarget) + by + all.length) % all.length];
    to.focus();
    to.click();
  };
  return (
    <div className="matrix" role="group" aria-label="72 pairs of games by the bets made before and after ablating head 32.0">
      <span className="matrix__corner">Before ↓<br />After →</span>
      {ORDER.map((k) => <span key={k} className="matrix__col">{KIND[k].name}: <b>{pairs.filter((p) => kindOf(p, "target_1") === k).length}</b></span>)}
      {ORDER.map((row) => [
        <span key={row} className="matrix__row">{KIND[row].name}: <b>{pairs.filter((p) => kindOf(p, "top") === row).length}</b></span>,
        ...ORDER.map((col) => {
          const here = pairs.filter((p) => kindOf(p, "top") === row && kindOf(p, "target_1") === col), on = s.cell?.[0] === row && s.cell[1] === col, id = `${row}-${col}`;
          return (
            <div key={id} className="matrix__cell" data-on={on || undefined} data-empty={!here.length || undefined} data-col={col}>
              {here.length > 0 && <p className="matrix__name">Before: {KIND[row].name.toLowerCase()}.<br />After: {KIND[col].name.toLowerCase()}.</p>}
              {here.length > 0
                ? <button type="button" className="matrix__n" aria-pressed={on} aria-label={`${here.length} pairs: ${KIND[row].name} before, ${KIND[col].name} after`} onClick={() => set({ cell: on ? undefined : id })}>{here.length}</button>
                : <span className="matrix__n">0</span>}
              <div className="matrix__tiles">
                {here.map((p) => {
                  const at = pairs.indexOf(p), chosen = at === s.at, bets = p.bets[arm];
                  return (
                    <button key={at} type="button" className="tile" tabIndex={chosen ? 0 : -1} aria-pressed={chosen} aria-label={`Pair ${at + 1}: ${bets.join(", then ")}`} onKeyDown={step}
                      onClick={() => set({ pair: String(at + 1), fav: undefined })}
                      onPointerEnter={(e) => tip.show(e, <><b>Pair {at + 1}</b>, {p.favourite} on 54 tickets<br />Before: {p.bets.top.join(", then ")}<br />After: {p.bets.target_1.join(", then ")}<br />Best: {p.optimal.join(", then ")}</>)} onPointerLeave={tip.hide}>
                      {bets.map((b, i) => <i key={i} data-is={status(p, b, i)}>{b[0]}</i>)}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        }),
      ])}
    </div>
  );
}
