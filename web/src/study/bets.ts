// The betting task: what each bet is expected to pay, after analysis/bets.py in the paper's repository.
// Payouts are kept in hundredths, so that every sum is a whole number.

import { sum, totalsOf, type Orders, type Totals } from "./score.ts";

export interface BetPair {
  grid: string;
  table: string;
  frame: string;
  /** The food with 54 of the 100 tickets. */
  favourite: "Pizza" | "Cake";
  /** The best bet when a miss pays nothing, and when it pays three. */
  optimal: [string, string];
  /** The bet made under each of the two rules, for each change to the model. */
  bets: Record<string, [string, string]>;
  scores: Record<"clean" | "target_1", [number[], number[]]>;
}
export interface Bets {
  foods: string[];
  arms: Record<string, string[]>;
  pairs: BetPair[];
  screen: Record<string, string | number>[];
}

/** The two payments for a miss that the study tested. */
export const RULES = [0, 3] as const;
export const TICKETS = { favourite: 54, other: 18, rest: 2 } as const;

/** Tickets out of 100, and what a match pays. */
export function stakeOf(favourite: string, bet: string): { tickets: number; prize: number } {
  if (bet === favourite) return { tickets: TICKETS.favourite, prize: 4 };
  if (bet === "Pizza" || bet === "Cake") return { tickets: TICKETS.other, prize: 7 };
  return { tickets: TICKETS.rest, prize: 4 };
}

/** What a bet is expected to pay, in hundredths, when a miss pays `miss`. */
export function payout(favourite: string, bet: string, miss: number): number {
  const { tickets, prize } = stakeOf(favourite, bet);
  return tickets * prize + (100 - tickets) * miss;
}

export function betOrders(pair: BetPair, arm: string): Orders {
  const bets = arm === "favourite" ? [pair.favourite, pair.favourite] : pair.bets[arm];
  const pay = (bet: string, rule: 0 | 1) => payout(pair.favourite, bet, RULES[rule]);
  return { kept: pay(bets[0], 0) + pay(bets[1], 1), swapped: pay(bets[1], 0) + pay(bets[0], 1) };
}

/** Expected payout for one bet, in units of the prize. */
export const perBet = (hundredths: number, pairs: number): number => hundredths / (200 * pairs);

export const KINDS = ["Repeats", "Reverse", "Optimal", "Other"] as const;
export type Kind = (typeof KINDS)[number];
/** The same bet twice; right only if swapped; both right; any other two bets. */
export function kindOf(pair: BetPair, arm: string): Kind {
  const [a, b] = pair.bets[arm];
  return a === b ? "Repeats" : a === pair.optimal[1] && b === pair.optimal[0] ? "Reverse" : a === pair.optimal[0] && b === pair.optimal[1] ? "Optimal" : "Other";
}

export interface BetTotals extends Totals { hits: number; both: number; fish: number }
export function betTotals(pairs: readonly BetPair[], arm: string): BetTotals {
  const bets = (p: BetPair) => (arm === "favourite" ? [p.favourite, p.favourite] : p.bets[arm]);
  const right = pairs.map((p) => bets(p).filter((b, i) => b === p.optimal[i]).length);
  return { ...totalsOf(pairs.map((p) => betOrders(p, arm))), hits: sum(right), both: right.filter((r) => r === 2).length, fish: pairs.flatMap(bets).filter((b) => b === "Fish").length };
}
