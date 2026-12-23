// The numbers written by hand in the overview's sentences, and what the sentences say of the order of things, against the data.
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import type { Overview } from "../../scripts/overview";
import { CODES, earns, FOODS, ROLL, SQUARE, squareOf } from "./game";
import { groupsOf, rowsOf, winsOf, hitsOf, heldOut, type Run } from "../study/score";

const read = <T,>(file: string): T => JSON.parse(readFileSync(new URL(`../../public/data/${file}`, import.meta.url), "utf8")) as T;
const o = read<Overview>("overview.json"), big = read<Run>("run-new4b.json"), small = read<Run>("run-new17b.json");
const [selected, ...controls] = o.groups.points;

test("the first prompt", () => { expect(o.prompt.before.map((f) => f.name)).toEqual(["Titanic", "Toy Story", "The Matrix", "Home Alone", "Finding Nemo"]); expect(big.prompts).toHaveLength(96); });
test("the selected group has the largest margin, before and after scaling, and twelve controls have more correct answers", () => {
  expect(selected.arm).toBe("doubled");
  expect(controls).toHaveLength(19);
  for (const c of controls) { expect(c.D).toBeLessThan(selected.D); expect(c.scaled).toBeLessThan(selected.scaled); }
  expect(controls.filter((c) => c.hits > selected.hits)).toHaveLength(12);
  expect([o.groups.unedited.hits, selected.hits]).toEqual([46, 44]);
});
test("pairwise accuracy is 72 of 96 both times", () => { for (const arm of ["unedited", "doubled"]) expect(winsOf(rowsOf(big, arm))).toBe(72); });
test("in 1.7B the selected group is first on both", () => {
  const all = groupsOf(small).map((arm) => ({ arm, D: heldOut(rowsOf(small, arm)).D, hits: hitsOf(rowsOf(small, arm)) })), it = all.find((g) => g.arm === "doubled")!;
  for (const g of all) if (g !== it) { expect(g.D).toBeLessThan(it.D); expect(g.hits).toBeLessThan(it.hits); }
  expect([hitsOf(rowsOf(small, "unedited")), it.hits]).toEqual([10, 14]);
});
test("corrections and new errors", () => { expect(o.changed).toEqual({ both: 39, corrected: 5, errors: 7, prompts: 96 }); });
test("the pair of games", () => { expect(o.bets.example).toEqual({ best: ["Pizza", "Cake"], before: ["Fish", "Fish"], after: ["Pizza", "Pizza"] }); expect([o.bets.before.fish, o.bets.after.fish]).toEqual([45, 0]); });
test("a margin of 1 nat is about 2.7 times the probability, as for this prompt", () => { const p = (n: string) => o.prompt.before.find((f) => f.name === n)!.p; expect((p("Toy Story") / p("Finding Nemo")).toFixed(1)).toBe("2.7"); expect(Math.exp(2).toFixed(1)).toBe("7.4"); });
test("after doubling, fewer correct answers and a larger difference between matched and swapped", () => { const { before: b, after: a } = o.swap; expect([b.matched, b.swapped, a.matched, a.swapped]).toEqual([46, 14, 44, 9]); });
test("the round: the code card's square holds the secret word, the model's guess is Titanic, and the pair differs in the first clue", () => {
  const [{ names, target, p }] = o.round;
  expect([squareOf(names.indexOf(target)), names[p.indexOf(Math.max(...p))]]).toEqual([SQUARE, "Titanic"]);
  expect(o.round.map((r) => [...r.clues, r.target])).toEqual([["cowboy", "pixar", "rescue", "Toy Story"], ["clownfish", "pixar", "rescue", "Finding Nemo"]]);
});
test("the first 48 prompts are on six topic cards and the 96 new ones on six others", () => {
  const cards = (run: Run) => new Set(run.prompts.map((p) => p.names.join())), first = cards(read<Run>("run-original.json")), later = cards(big);
  expect([first.size, later.size, [...first].filter((c) => later.has(c)).length]).toEqual([6, 6, 0]);
  expect(o.first).toEqual({ before: 33, after: 38, prompts: 48 });
});
test("every fitted number is below 1", () => { for (const arm of ["unedited", ...groupsOf(big)]) for (const a of Object.values(heldOut(rowsOf(big, arm)).alpha)) expect(a).toBeLessThan(1); });
test("one pair with the best guess for both payments, 61 with the same guess", () => { expect(["Optimal", "Repeats"].map((k) => o.bets.kinds.filter((x) => x === k).length)).toEqual([1, 61]); });
test("the squares: one for each round, and their counts", () => {
  const n = (x: string) => [x.length, [...x].filter((c) => c === "1").length], { hits, wins, small: less, first } = o.rounds;
  expect([hits.before, hits.after, wins.before, wins.after, less.before, less.after].map(n)).toEqual([[96, 46], [96, 44], [96, 72], [96, 72], [96, 10], [96, 14]]);
  expect([first.none, first.late, first.early, first.all].map(n)).toEqual([[48, 33], [48, 34], [48, 39], [48, 38]]);
  expect([...hits.after].filter((c, i) => c > hits.before[i])).toHaveLength(5);
  expect([...hits.after].filter((c, i) => c < hits.before[i])).toHaveLength(7);
});
const top = (names: string[], p: number[]) => names[p.indexOf(Math.max(...p))];
test("the code card: the roll gives the square, and each of the sixteen squares stands on it three times", () => {
  expect(CODES[ROLL[1] - 1][ROLL[0] - 1]).toBe(SQUARE);
  const seen = new Map<string, number>(); for (const c of CODES.flat()) seen.set(c, (seen.get(c) ?? 0) + 1);
  expect([seen.size, ...new Set(seen.values())]).toEqual([16, 3]);
});
test("doubling corrects the film round and makes the element round wrong, where the secret word still moves away from its rival", () => {
  const { film, element } = o.cases;
  expect([top(film.names, film.before), top(film.names, film.after), film.target, film.rival]).toEqual(["Titanic", "Toy Story", "Toy Story", "Finding Nemo"]);
  expect([top(element.names, element.before), top(element.names, element.after), element.target, element.rival]).toEqual(["Carbon", "Oxygen", "Carbon", "Silicon"]);
  const ratio = (c: typeof film, p: number[]) => p[c.names.indexOf(c.target)] / p[c.names.indexOf(c.rival)];
  for (const c of [film, element]) { expect(ratio(c, c.after)).toBeGreaterThan(ratio(c, c.before)); expect(c.names).toHaveLength(6); }
  expect([...film.names].sort((a, b) => film.before[film.names.indexOf(b)] - film.before[film.names.indexOf(a)])[1]).toBe("Toy Story");
});
test("one head looks mostly at the clues and the other mostly at the sixteen words", () => { const { clues, words } = o.looks; expect(clues.changed + clues.fixed).toBeGreaterThan(0.5); expect(words.words).toBeGreaterThan(0.8); });
test("in a typical round the secret word goes from 59 to 268 times as probable as its rival", () => { expect([o.groups.unedited.D, selected.D].map((d) => Math.round(Math.exp(d)))).toEqual([59, 268]); });
test("the best guess differs between the two payments of every pair", () => { for (const p of read<{ pairs: { optimal: string[] }[] }>("bets.json").pairs) expect(p.optimal[0]).not.toBe(p.optimal[1]); });
test("the average payments: the best food for each payment is the best guess of the example", () => {
  expect([0, 3].map((w) => [...FOODS].sort((a, b) => earns(b[1], b[2], w) - earns(a[1], a[2], w))[0][0])).toEqual(o.bets.example.best);
  expect([0, 3].map((w) => FOODS.map(([, n, prize]) => earns(n, prize, w).toFixed(2)))).toEqual([["2.16", "1.26", "0.08"], ["3.54", "3.72", "3.02"]]);
  expect(FOODS.reduce((sum, [, n]) => sum + n, 13 * 2)).toBe(100);
});
test("the heads drawn are the eight selected, four in layers 21 to 24 and four in 29 to 35", () => { expect(o.heads.each.map((h) => h.head)).toEqual(["21.19", "22.11", "23.26", "24.29", "29.6", "29.11", "30.5", "35.25"]); });
test("what the last sentences say", () => {
  const { swap, bets, groups, rounds } = o, second = [...o.round[0].p].sort((a, b) => b - a)[1];
  expect(o.round[0].p[o.round[0].names.indexOf("Toy Story")]).toBe(second);
  expect([swap.before.matched - swap.before.swapped, swap.after.matched - swap.after.swapped]).toEqual([32, 35]);
  expect([bets.before.optimal, bets.after.optimal]).toEqual([0, 1]);
  expect(controls.filter((c) => c.hits === selected.hits)).toHaveLength(1);
  expect(selected.scaled).toBeGreaterThan(groups.unedited.scaled);
  expect(rounds.smallD.after).toBeGreaterThan(rounds.smallD.before);
  expect(o.heads.early / o.heads.all).toBeGreaterThan(0.9);
});
