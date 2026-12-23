// What is chosen in the figure, read from the address, and the sentences that depend on it.
import { load, useRun } from "../../study/load";
import { MODEL, topicName } from "../../words";
import type { ViewProps } from "../views";
import { correct, decode, studyOf, type Arm, type Flips, type Side, type Study } from "./swaps";

export type SetId = "original" | "new4b" | "new17b";
/** The pair each set opens on: the films of Figure 2, and in the new sets the one pair that swapping improves after doubling. */
const OPENS: Record<SetId, string> = { original: "1-early", new4b: "4-late", new17b: "17-early" };

/** What stands beside the pair: the pair before and after doubling, every pair, or the coin toss. */
export const SEES = ["pair", "pairs", "random"] as const;
export type See = (typeof SEES)[number];

export interface Chosen {
  set: SetId;
  study: Study;
  side: Side;
  arm: Arm;
  /** The place of the pair in hand among the pairs. */
  at: number;
  flips: Flips;
  total: number;
  see: See;
}

export function useChosen(q: ViewProps["q"]): Chosen {
  for (const id of ["original", "new4b", "new17b"]) void load(`run-${id}.json`);
  const runs = { original: useRun("original"), new4b: useRun("new4b"), new17b: useRun("new17b") };
  const set: SetId = q.set === "new4b" || q.set === "new17b" ? q.set : "original";
  const study = studyOf(runs[set]), arm: Arm = q.arm === "unedited" ? "unedited" : "doubled", side = study[arm];
  const find = (key?: string) => study.pairs.findIndex((p) => p.key === key);
  const at = find(q.pair) < 0 ? find(OPENS[set]) : find(q.pair);
  const flips = decode(q.flip, study.pairs.length);
  return { set, study, side, arm, at, flips, total: correct(side.orders, flips), see: SEES.find((x) => x === q.see) ?? "pair" };
}

export const ARM: Record<Arm, string> = { unedited: "Unedited", doubled: "Eight heads doubled" };
const s = (n: number) => (n === 1 ? "" : "s");
export const half = (x: number): string => (Number.isInteger(x) ? String(x) : x.toFixed(1)).replace("-", "−");

/** The two prompts of a pair, the model's answers to them, and the clue that differs. */
export function pairOf({ study, side }: Pick<Chosen, "study" | "side">, i: number) {
  const [a, b] = study.pairs[i].at.map((k) => side.rows[k]);
  const answer = (r: typeof a) => r.prompt.names[r.top];
  return { a, b, answers: [answer(a), answer(b)] as const, targets: [a.prompt.target, b.prompt.target] as const, clue: a.prompt.clues.findIndex((c, k) => c !== b.prompt.clues[k]), topic: topicName(a.prompt.topic) };
}

export function headline(c: Chosen): string {
  const { study, side, flips, total, arm } = c, t = side.totals, n = study.run.prompts.length, k = flips.filter(Boolean).length;
  const who = `${arm === "doubled" ? "After" : "Before"} doubling`, has = (x: number) => `${who}, ${x} of the model’s ${n} answers are correct`;
  if (k === 0 || k === flips.length) return `${has(t.matched)}. Scored against the target of the paired prompt instead, ${t.swapped} are correct.`;
  const most = total === t.best, before = study.unedited.totals.matched;
  return `${has(total)} with the targets of ${k} pair${s(k)} swapped.${most ? ` No choice of swaps gives more.${arm === "doubled" && t.best < before ? ` Before doubling, ${before} are correct with no swaps.` : ""}` : ""}`;
}
export function meaning({ study, side: { totals: t } }: Chosen): string {
  const d = t.matched - t.swapped, share = d / study.run.prompts.length;
  const here = share > 0.3 ? `the counts differ by ${d}, so many answers depend on the clue that changes` : d > 0 ? `the counts differ by ${d}, so only a few answers depend on the clue that changes` : d < 0 ? `the swapped count is higher by ${-d}, so the counts do not show that the answers depend on the clue that changes` : "the counts are the same, so they do not show that the answers depend on the clue that changes";
  return `A model that gave the same answer to both prompts of every pair would have the same count both times. Here ${here}.`;
}
/** What the pair in hand shows, said in full. */
export function reading(c: Chosen): string {
  const { answers: [x, y], targets: [p, q] } = pairOf(c, c.at), { kept, swapped } = c.side.orders[c.at];
  if (x === y) return kept ? `The model answered ${x} to both prompts. One answer is correct with either assignment of the targets, although the model did not tell the two prompts apart.` : `The model answered ${x} to both prompts, and ${x} is neither target. No answer is correct with either assignment of the targets.`;
  if (kept === 2) return `Each answer is the target of its own prompt. Against the swapped targets, neither is correct.`;
  if (swapped > kept) { const first = x === q; return `The model answered ${first ? x : y}, the target of the other prompt. That answer is correct only against the swapped targets.`; }
  if (kept === 1) return `The answer ${x === p ? x : y} is correct against its matched target. Neither answer is correct against the swapped targets.`;
  return `Neither ${x} nor ${y} is a target of this pair, so no answer is correct with either assignment of the targets.`;
}
/** A pair to whose two prompts the model gave one and the same answer, which is correct on one of them. */
export function sameAnswer(c: Chosen): number {
  return c.side.orders.findIndex((o, i) => o.kept === 1 && o.swapped === 1 && i !== c.at);
}
/** What doubling did to the two counts of this set. */
export function result({ study: { unedited: { totals: a }, doubled: { totals: b } } }: Chosen): string {
  const x = a.matched - a.swapped, y = b.matched - b.swapped;
  return `Doubling changed the matched count from ${a.matched} to ${b.matched} and the swapped count from ${a.swapped} to ${b.swapped}, so the difference went from ${half(x)} to ${half(y)}.${b.best < a.matched ? ` Whichever pairs are swapped, the doubled model has at most ${b.best} correct answers. That is fewer than the ${a.matched} of the unedited model with no swaps.` : ""}`;
}
/** What the two changes mean together: the difference between the counts, and the correct answers. */
export function together({ study: { unedited: { totals: a }, doubled: { totals: b } } }: Chosen): string {
  const more = b.matched - b.swapped > a.matched - a.swapped, better = b.matched > a.matched;
  return `Doubling made the difference between the two counts ${more ? "larger" : "smaller"}. ${more === better ? `The number of correct answers also ${better ? "rose" : "fell"}, so the two results agree here.` : `The number of correct answers ${better ? "rose" : "fell"}, so a larger difference does not mean more correct answers. The study therefore reports both.`}`;
}
export const modelOf = (set: SetId): string => MODEL[set];
