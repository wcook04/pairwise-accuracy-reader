// The betting game of Figure 6: what each bet is expected to pay, and the 72 pairs of bets the model made.
import type { Query } from "../../router";
import { betTotals, kindOf, KINDS, payout, perBet, RULES, stakeOf, type BetPair, type Bets, type BetTotals, type Kind } from "../../study/bets";

export type Arm = "top" | "target_1";
/** The paper's worked example (data/README.md). */
export const EXAMPLE = { grid: "1", table: "1", frame: "points", favourite: "Pizza" } as const;

export interface State { w: number; arm: Arm; fav: BetPair["favourite"]; other: BetPair["favourite"]; at: number; pair: BetPair; cell: [Kind, Kind] | null }
export function stateOf(q: Query, { pairs }: Bets): State {
  const w = q.w === undefined ? 0 : Number(q.w), arm: Arm = q.arm === "target_1" ? "target_1" : "top";
  const asked = q.pair !== undefined && /^\d+$/.test(q.pair) ? pairs[Number(q.pair) - 1] : undefined;
  const fav = asked?.favourite ?? (q.fav === "Cake" ? "Cake" : "Pizza");
  const pair = asked ?? twinOf(pairs, EXAMPLE, fav);
  const [a, b] = (q.cell ?? "").split("-") as Kind[];
  return { w: Number.isFinite(w) ? Math.min(4, Math.max(0, Math.round(w * 10) / 10)) : 0, arm, fav, other: fav === "Pizza" ? "Cake" : "Pizza", pair, at: pairs.indexOf(pair), cell: KINDS.includes(a) && KINDS.includes(b) ? [a, b] : null };
}
/** The same layout of the game with the given food on 54 tickets. */
export const twinOf = (pairs: readonly BetPair[], of: Pick<BetPair, "grid" | "table" | "frame">, favourite: BetPair["favourite"]): BetPair =>
  pairs.find((p) => p.grid === of.grid && p.table === of.table && p.frame === of.frame && p.favourite === favourite)!;

/** Expected payout, in the units of the prizes. */
export const pays = (favourite: string, bet: string, miss: number): number => payout(favourite, bet, miss) / 100;
/** The payment for a miss at which two bets are expected to pay the same. */
export function crossing(favourite: string, a: string, b: string): number {
  const [x, y] = [stakeOf(favourite, a), stakeOf(favourite, b)];
  return (x.tickets * x.prize - y.tickets * y.prize) / (x.tickets - y.tickets);
}

export const cellOf = (p: BetPair): string => `${kindOf(p, "top")}-${kindOf(p, "target_1")}`;
export const countKind = (pairs: readonly BetPair[], arm: string, kind: Kind): number => pairs.filter((p) => kindOf(p, arm) === kind).length;

export interface Paid { mean: number; worst: number; best: number; random: number; totals: BetTotals }
export interface Payouts { before: Paid; after: Paid; favourite: number; optimal: number; gain: number; /** The share of the gain left when the bets of each pair are swapped at random. */ kept: number }
export function payoutsOf(pairs: readonly BetPair[]): Payouts {
  const n = pairs.length, paid = (arm: string): Paid => { const totals = betTotals(pairs, arm); return { mean: perBet(totals.matched, n), worst: perBet(totals.worst, n), best: perBet(totals.best, n), random: perBet(totals.random, n), totals }; };
  const before = paid("top"), after = paid("target_1");
  const optimal = pairs.reduce((s, p) => s + p.optimal.reduce((t, bet, i) => t + payout(p.favourite, bet, RULES[i]), 0), 0);
  return { before, after, favourite: paid("favourite").mean, optimal: perBet(optimal, n), gain: after.mean - before.mean, kept: (after.random - before.random) / (after.mean - before.mean) };
}
/** What a pair is expected to pay per bet as the bets were made, and with the two bets exchanged. */
export function swapOf(p: BetPair, arm: Arm): { bets: [string, string]; made: [number, number]; swapped: [number, number]; mean: number; meanSwapped: number } {
  const bets = p.bets[arm], at = (bet: string, i: 0 | 1) => pays(p.favourite, bet, RULES[i]);
  const made: [number, number] = [at(bets[0], 0), at(bets[1], 1)], swapped: [number, number] = [at(bets[1], 0), at(bets[0], 1)];
  return { bets, made, swapped, mean: (made[0] + made[1]) / 2, meanSwapped: (swapped[0] + swapped[1]) / 2 };
}
/** The pairs of a cell gathered by the bets made before and after. */
export function sorts(pairs: readonly BetPair[]): { before: [string, string]; after: [string, string]; n: number }[] {
  const out = new Map<string, { before: [string, string]; after: [string, string]; n: number }>();
  for (const { bets } of pairs) {
    const key = `${bets.top}>${bets.target_1}`, had = out.get(key);
    if (had) had.n++; else out.set(key, { before: bets.top, after: bets.target_1, n: 1 });
  }
  return [...out.values()].sort((a, b) => b.n - a.n);
}
