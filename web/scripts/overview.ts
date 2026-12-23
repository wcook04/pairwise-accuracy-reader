// The few numbers behind the small drawings on the overview, worked out from the data files with the site's own code, so
// that the first page need not fetch every score. Run after tools/build_data.py:  node scripts/overview.ts
import { readFileSync, writeFileSync } from "node:fs";
import { betTotals, kindOf, perBet, type Bets } from "../src/study/bets.ts";
import { groupsOf, heldOut, hitsOf, marginOf, ordersOf, pairsOf, rowsOf, softmax, totalsOf, winsOf, type Run } from "../src/study/score.ts";

const at = (file: string) => new URL(`../public/data/${file}`, import.meta.url);
const load = <T,>(file: string): T => JSON.parse(readFileSync(at(file), "utf8")) as T;
const original = load<Run>("run-original.json"), rerun = load<Run>("run-rerun.json"), big = load<Run>("run-new4b.json"), small = load<Run>("run-new17b.json"), bets = load<Bets>("bets.json");

const film = (arm: string) => {
  const row = rowsOf(original, arm).find((r) => r.prompt.id === "1-early-0")!;
  return softmax(row.z).map((p, i) => ({ name: row.prompt.names[i], p })).sort((a, b) => b.p - a.p).slice(0, 5);
};
const base = marginOf(rowsOf(rerun, "unedited"));
const gain = (arm: string) => marginOf(rowsOf(rerun, arm)) - base;
const totals = (arm: string) => totalsOf(pairsOf(big.prompts).map((p) => ordersOf(rowsOf(big, arm), p)));
const paid = (arm: string) => { const t = betTotals(bets.pairs, arm); return { paid: perBet(t.matched, 72), worst: perBet(t.worst, 72), best: perBet(t.best, 72), fish: t.fish }; };

const optimal = (arm: string) => bets.pairs.filter((p) => kindOf(p, arm) === "Optimal").length;

const [was, now] = ["unedited", "doubled"].map((arm) => rowsOf(big, arm));
const right = (row: (typeof was)[number]) => hitsOf([row]) === 1;
const example = bets.pairs.find((p) => p.grid === "1" && p.table === "1" && p.frame === "points" && p.favourite === "Pizza")!;

/** One character for each round: 1 where the count adds one. */
const each = (run: Run, arm: string, count: (rows: ReturnType<typeof rowsOf>) => number) => rowsOf(run, arm).map((r) => count([r])).join("");
const both = (run: Run, count: typeof hitsOf) => ({ before: each(run, "unedited", count), after: each(run, "doubled", count) });

/** One round before and after the eight heads are doubled, with the words that are among the five most probable either time and the rival. */
const caseOf = (run: Run, id: string) => {
  const [before, after] = ["unedited", "doubled"].map((arm) => rowsOf(run, arm).find((r) => r.prompt.id === id)!), { names, clues, target, rival } = before.prompt;
  const p = { before: softmax(before.z), after: softmax(after.z) }, top = (q: number[]) => [...q.keys()].sort((a, b) => q[b] - q[a]).slice(0, 5);
  const shown = [...new Set([...top(p.before), names.indexOf(rival), ...top(p.after)])].slice(0, 6);
  return { clues, target, rival, names: shown.map((i) => names[i]), before: shown.map((i) => p.before[i]), after: shown.map((i) => p.after[i]), all: p.before };
};
interface Anatomy { kind: string; key: string; attn3: number; attn4: number; attn5: number }
/** Where a head looks from the last word of the text, as shares of its attention, averaged over the first 48 rounds. */
const looks = (head: string) => { const h = load<{ anatomy: Anatomy[] }>("heads.json").anatomy.find((a) => a.kind === "clue_head" && a.key === head)!; return { head, changed: h.attn3, fixed: h.attn4, words: h.attn5 }; };

const overview = {
  cases: { film: caseOf(original, "1-early-0"), element: caseOf(big, "23-late-0") },
  looks: { clues: looks("21.19"), words: looks("24.29") },
  rounds: { hits: both(big, hitsOf), wins: both(big, winsOf), small: both(small, hitsOf), smallD: { before: marginOf(rowsOf(small, "unedited")), after: marginOf(rowsOf(small, "doubled")) }, first: { none: each(rerun, "unedited", hitsOf), late: each(rerun, "01_L_2x", hitsOf), early: each(rerun, "10_E_2x", hitsOf), all: each(rerun, "doubled", hitsOf) } },
  changed: { both: was.filter((r, i) => right(r) && right(now[i])).length, corrected: was.filter((r, i) => !right(r) && right(now[i])).length, errors: was.filter((r, i) => right(r) && !right(now[i])).length, prompts: was.length },
  round: ["1-early-0", "1-early-1"].map((id) => { const row = rowsOf(original, "unedited").find((r) => r.prompt.id === id)!, { names, clues, target } = row.prompt; return { names, clues, target, p: softmax(row.z) }; }),
  first: { before: hitsOf(rowsOf(original, "unedited")), after: hitsOf(rowsOf(original, "doubled")), prompts: original.prompts.length },
  prompt: { before: film("unedited"), after: film("doubled") },
  groups: { unedited: { D: marginOf(rowsOf(big, "unedited")), scaled: heldOut(rowsOf(big, "unedited")).D, hits: hitsOf(rowsOf(big, "unedited")) }, points: groupsOf(big).map((arm) => ({ arm, D: marginOf(rowsOf(big, arm)), scaled: heldOut(rowsOf(big, arm)).D, hits: hitsOf(rowsOf(big, arm)) })).sort((a, b) => b.D - a.D) },
  heads: { base, early: gain("10_E_2x"), late: gain("01_L_2x"), all: gain("doubled"), each: ["21.19", "22.11", "23.26", "24.29", "29.6", "29.11", "30.5", "35.25"].map((h) => ({ head: h, gain: gain(`${h}_2x`) })) },
  swap: { before: totals("unedited"), after: totals("doubled") },
  scale: { D: marginOf(rowsOf(big, "unedited")), hits: hitsOf(rowsOf(big, "unedited")) },
  bets: { before: { ...paid("top"), optimal: optimal("top") }, after: { ...paid("target_1"), optimal: optimal("target_1") }, example: { best: example.optimal, before: example.bets.top, after: example.bets.target_1 }, kinds: bets.pairs.map((p) => kindOf(p, "target_1")) },
};
export type Overview = typeof overview;
writeFileSync(at("overview.json"), JSON.stringify(overview));

/** The rounds that a visitor can play: the clues, the card, and the model's probability for every word before and after the eight heads are doubled. */
const played = [original, big].flatMap((run) => {
  const cards = [...new Set(run.prompts.map((p) => p.names.join("|")))];
  const [before, after] = ["unedited", "doubled"].map((arm) => rowsOf(run, arm)), short = (xs: number[]) => xs.map((x) => +x.toPrecision(6));
  return run.prompts.map((p, i) => ({ id: `${run.id}/${p.id}`, card: `${run.id}/${cards.indexOf(p.names.join("|"))}`, clues: p.clues, target: before[i].ti, rival: before[i].ri, guess: [before[i].top, after[i].top], p: [short(softmax(before[i].z)), short(softmax(after[i].z))] }));
});
const play = { cards: Object.fromEntries([original, big].flatMap((run) => [...new Set(run.prompts.map((p) => p.names.join("|")))].map((c, i) => [`${run.id}/${i}`, c.split("|")]))), rounds: played };
export type Play = typeof play;
writeFileSync(at("play.json"), JSON.stringify(play));
console.log(JSON.stringify(overview).slice(0, 900));
