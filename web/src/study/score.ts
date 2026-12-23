// The paper's measures, computed here from the sixteen log scores of each prompt, after analysis/audit.py and
// analysis/extensions.py in the paper's repository. score.test.ts compares them with the numbers it prints.

export interface Prompt {
  /** "1-early-0": the roll, where the distinguishing clue stands, and which of the two prompts. */
  id: string;
  pair: number;
  order: "early" | "late";
  side: 0 | 1;
  topic: string;
  clues: string[];
  target: string;
  /** The answer that is correct on the other prompt of the pair. */
  rival: string;
  /** The sixteen answers, row by row as they stand on the board. */
  names: string[];
}

/** One set of prompts scored in one run, under each change to the model. */
export interface Run {
  id: RunId;
  prompts: Prompt[];
  arms: Record<string, number[][]>;
}
export type RunId = "original" | "rerun" | "new4b" | "new17b";

/** One prompt under one change to the model. */
export interface Row {
  prompt: Prompt;
  z: number[];
  /** Where the target, the rival and the model's first choice stand among the names. */
  ti: number;
  ri: number;
  top: number;
  /** The target's log odds over the rival, in nats. */
  margin: number;
  win: boolean;
  hit: boolean;
  /** 1 is best; tied answers share the mean of their places. */
  rank: number;
  rivalRank: number;
}

export const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0);
export const mean = (xs: readonly number[]): number => sum(xs) / xs.length;

/** The first of the largest, as the paper breaks ties. */
export const argmax = (z: readonly number[]): number => z.reduce((best, x, i) => (x > z[best] ? i : best), 0);

export function softmax(z: readonly number[], alpha = 1): number[] {
  const top = Math.max(...z);
  const e = z.map((x) => Math.exp(alpha * (x - top)));
  const s = sum(e);
  return e.map((x) => x / s);
}

/** Log loss on one of the answers, with the scores multiplied by an inverse temperature. */
export function lossOn(z: readonly number[], at: number, alpha = 1): number {
  const top = argmax(z);
  let tail = 0;
  z.forEach((x, i) => { if (i !== top) tail += Math.exp(alpha * (x - z[top])); });
  return Math.log1p(tail) - alpha * (z[at] - z[top]);
}

const midrank = (z: readonly number[], at: number) =>
  1 + z.filter((x) => x > z[at]).length + (z.filter((x) => x === z[at]).length - 1) / 2;

export function rowOf(prompt: Prompt, z: number[]): Row {
  const ti = prompt.names.indexOf(prompt.target), ri = prompt.names.indexOf(prompt.rival), top = argmax(z);
  const margin = z[ti] - z[ri];
  return { prompt, z, ti, ri, top, margin, win: margin > 0, hit: top === ti, rank: midrank(z, ti), rivalRank: midrank(z, ri) };
}

const cache = new WeakMap<number[][], Row[]>();
/** Every prompt of a run under one change to the model. */
export function rowsOf(run: Run, arm: string): Row[] {
  const z = run.arms[arm];
  if (!z) throw new Error(`No arm "${arm}" in ${run.id}`);
  let rows = cache.get(z);
  if (!rows) cache.set(z, (rows = run.prompts.map((prompt, i) => rowOf(prompt, z[i]))));
  return rows;
}

export const topicsOf = (rows: readonly Row[]): string[] => [...new Set(rows.map((r) => r.prompt.topic))].sort();

/** The mean over topics of the mean within each: every topic counts the same. */
export function macro(rows: readonly Row[], value: (row: Row) => number): number {
  return mean(topicsOf(rows).map((topic) => mean(rows.filter((r) => r.prompt.topic === topic).map(value))));
}

/** D: the mean pairwise margin, in nats. */
export const marginOf = (rows: readonly Row[]): number => macro(rows, (r) => r.margin);
export const hitsOf = (rows: readonly Row[]): number => rows.filter((r) => r.hit).length;
export const winsOf = (rows: readonly Row[]): number => rows.filter((r) => r.win).length;
export const matchedLoss = (rows: readonly Row[], alpha = 1): number => macro(rows, (r) => lossOn(r.z, r.ti, alpha));
export const swappedLoss = (rows: readonly Row[], alpha = 1): number => macro(rows, (r) => lossOn(r.z, r.ri, alpha));
export const randomLoss = (rows: readonly Row[], alpha = 1): number => (matchedLoss(rows, alpha) + swappedLoss(rows, alpha)) / 2;

/** The inverse temperature with the lowest log loss, each topic counting the same. The loss is convex in it. */
export function fitTemperature(rows: readonly Row[]): number {
  const topics = topicsOf(rows);
  const cases = rows.map((r) => {
    const top = Math.max(...r.z);
    return { off: r.z.map((x) => x - top), t: r.z[r.ti] - top, w: 1 / (topics.length * rows.filter((o) => o.prompt.topic === r.prompt.topic).length) };
  });
  const slope = (alpha: number) => {
    let g = 0, h = 0;
    for (const { off, t, w } of cases) {
      let s = 0, m = 0, q = 0;
      for (const x of off) { const e = Math.exp(alpha * x); s += e; m += e * x; q += e * x * x; }
      m /= s;
      g += w * (m - t);
      h += w * (q / s - m * m);
    }
    return [g, h];
  };
  let lo = 1e-4, hi = 4;
  if (slope(lo)[0] >= 0) return lo;
  while (slope(hi)[0] < 0 && hi < 64) hi = Math.min(64, hi * 2);
  if (slope(hi)[0] <= 0) return hi;
  let alpha = 0.35;
  for (let i = 0; i < 60; i++) {
    const [g, h] = slope(alpha);
    if (g === 0 || (h > 0 && Math.abs(g / h) <= 1e-12)) break;
    if (g < 0) lo = alpha; else hi = alpha;
    const next = h > 1e-14 ? alpha - g / h : NaN;
    alpha = next > lo && next < hi ? next : (lo + hi) / 2;
  }
  return alpha;
}

export interface HeldOut { D: number; loss: number; random: number; alpha: Record<string, number> }
const held = new WeakMap<readonly Row[], Map<string, HeldOut>>();
/** D and the log loss after temperature scaling: each topic is scaled by the temperature fitted on the others. */
export function heldOut(rows: readonly Row[], omit?: string): HeldOut {
  const kept = held.get(rows) ?? new Map<string, HeldOut>();
  held.set(rows, kept);
  const known = kept.get(omit ?? "");
  if (known) return known;
  const used = omit ? rows.filter((r) => r.prompt.topic !== omit) : rows;
  const topics = topicsOf(used), alpha: Record<string, number> = {};
  const folds = topics.map((topic) => {
    const a = (alpha[topic] = fitTemperature(used.filter((r) => r.prompt.topic !== topic)));
    const here = used.filter((r) => r.prompt.topic === topic);
    return { D: mean(here.map((r) => a * r.margin)), loss: mean(here.map((r) => lossOn(r.z, r.ti, a))) };
  });
  const D = mean(folds.map((f) => f.D)), loss = mean(folds.map((f) => f.loss));
  const out = { D, loss, random: loss + D / 2, alpha };
  kept.set(omit ?? "", out);
  return out;
}

/** Places a value takes among others where more is better: from the first to the last place of a tie. */
export function placeOf(value: number, others: readonly number[]): [first: number, last: number] {
  return [1 + others.filter((x) => x > value).length, 1 + others.filter((x) => x >= value).length];
}

/** The twenty groups of eight heads: the selected one, then the nineteen controls. */
export const groupsOf = (run: Run): string[] => ["doubled", ...Object.keys(run.arms).filter((a) => a.startsWith("ctrl_"))];

/** What each of a and b says about which of two is better: a has the larger margin. */
export type Agreement = "more" | "fewer" | "same";
export const agreement = (hitsA: number, hitsB: number): Agreement => (hitsA > hitsB ? "more" : hitsA < hitsB ? "fewer" : "same");

/** Which prompts a change to the model moved, by one of the two tests. */
export function moved(before: readonly Row[], after: readonly Row[], test: "win" | "hit"): { gained: number[]; lost: number[] } {
  const gained: number[] = [], lost: number[] = [];
  before.forEach((b, i) => { if (b[test] !== after[i][test]) (after[i][test] ? gained : lost).push(i); });
  return { gained, lost };
}

/* ---- Swapping the two targets of a pair, the predictions fixed ---- */

/** A pair: the two prompts of one roll in one clue order, by their index in the run. */
export interface PairOf { key: string; at: [number, number] }
export function pairsOf(prompts: readonly Prompt[]): PairOf[] {
  const out = new Map<string, PairOf>();
  prompts.forEach((p, i) => {
    const key = `${p.pair}-${p.order}`, pair = out.get(key) ?? { key, at: [-1, -1] as [number, number] };
    pair.at[p.side] = i;
    out.set(key, pair);
  });
  return [...out.values()];
}

/** The same predictions scored in both orders: what the pair earns as it stands, and with its targets swapped. */
export interface Orders { kept: number; swapped: number }
export function ordersOf(rows: readonly Row[], { at: [a, b] }: PairOf): Orders {
  const first = rows[a].prompt.names[rows[a].top], second = rows[b].prompt.names[rows[b].top];
  const [x, y] = [rows[a].prompt.target, rows[b].prompt.target];
  return { kept: +(first === x) + +(second === y), swapped: +(first === y) + +(second === x) };
}

export interface Totals { matched: number; swapped: number; random: number; benefit: number; worst: number; best: number }
export function totalsOf(orders: readonly Orders[]): Totals {
  const m = sum(orders.map((o) => o.kept)), c = sum(orders.map((o) => o.swapped));
  return { matched: m, swapped: c, random: (m + c) / 2, benefit: (m - c) / 2, worst: sum(orders.map((o) => Math.min(o.kept, o.swapped))), best: sum(orders.map((o) => Math.max(o.kept, o.swapped))) };
}

/** The chance of each total when every pair is swapped or not by the toss of a fair coin. Exact, by adding a pair at a time. */
export function chances(orders: readonly Orders[]): Map<number, number> {
  let at = new Map([[0, 1]]);
  for (const { kept, swapped } of orders) {
    const next = new Map<number, number>();
    for (const [total, p] of at) for (const add of [kept, swapped]) next.set(total + add, (next.get(total + add) ?? 0) + p / 2);
    at = next;
  }
  return new Map([...at].sort((a, b) => a[0] - b[0]));
}
