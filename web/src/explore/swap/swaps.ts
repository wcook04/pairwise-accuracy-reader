// Which pairs of a set have their targets swapped, and what each choice gives. swaps.test.ts has the printed numbers.
import { chances, ordersOf, pairsOf, rowsOf, sum, totalsOf, type Orders, type PairOf, type Row, type Run, type Totals } from "../../study/score";

export type Arm = "unedited" | "doubled";
export interface Side { arm: Arm; rows: Row[]; orders: Orders[]; totals: Totals; chance: Map<number, number> }
export interface Study { run: Run; pairs: PairOf[]; unedited: Side; doubled: Side }

const cache = new WeakMap<Run, Study>();
export function studyOf(run: Run): Study {
  const known = cache.get(run);
  if (known) return known;
  const pairs = pairsOf(run.prompts);
  const side = (arm: Arm): Side => {
    const rows = rowsOf(run, arm), orders = pairs.map((p) => ordersOf(rows, p));
    return { arm, rows, orders, totals: totalsOf(orders), chance: chances(orders) };
  };
  const out = { run, pairs, unedited: side("unedited"), doubled: side("doubled") };
  cache.set(run, out);
  return out;
}

export type Flips = readonly boolean[];
export const correct = (orders: readonly Orders[], flips: Flips): number => sum(orders.map((o, i) => (flips[i] ? o.swapped : o.kept)));
export const bestOrder = (orders: readonly Orders[]): boolean[] => orders.map((o) => o.swapped > o.kept);

/** The swapped pairs as one short word for the address: a bit for each pair, in base 36. */
export function encode(flips: Flips): string | undefined {
  const bits = flips.reduce((n, f, i) => (f ? n | (1n << BigInt(i)) : n), 0n);
  return bits ? bits.toString(36) : undefined;
}
export function decode(word: string | undefined, pairs: number): boolean[] {
  let bits = 0n;
  if (word && /^[0-9a-z]{1,12}$/.test(word)) for (const c of word) bits = bits * 36n + BigInt(parseInt(c, 36));
  if (bits >> BigInt(pairs)) bits = 0n;
  return Array.from({ length: pairs }, (_, i) => ((bits >> BigInt(i)) & 1n) === 1n);
}

/** ΔM = ΔR + ΔB, equation 1 of the paper. */
export function split({ unedited: a, doubled: b }: Study): { M: number; R: number; B: number } {
  return { M: b.totals.matched - a.totals.matched, R: b.totals.random - a.totals.random, B: b.totals.benefit - a.totals.benefit };
}
