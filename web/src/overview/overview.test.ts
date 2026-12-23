// The numbers written by hand in the overview's sentences, and what the sentences say of the order of things, against the data.
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import type { Overview } from "../../scripts/overview";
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
});
test("corrections and new errors", () => { expect(o.changed).toEqual({ both: 39, corrected: 5, errors: 7, prompts: 96 }); });
test("the pair of games", () => { expect(o.bets.example).toEqual({ best: ["Pizza", "Cake"], before: ["Fish", "Fish"], after: ["Pizza", "Pizza"] }); expect([o.bets.before.fish, o.bets.after.fish]).toEqual([45, 0]); });
test("a margin of 1 nat is about 2.7 times the probability, as for this prompt", () => { const p = (n: string) => o.prompt.before.find((f) => f.name === n)!.p; expect((p("Toy Story") / p("Finding Nemo")).toFixed(1)).toBe("2.7"); expect(Math.exp(2).toFixed(1)).toBe("7.4"); });
test("after doubling, fewer correct answers and a larger difference between matched and swapped", () => { const { before: b, after: a } = o.swap; expect([b.matched, b.swapped, a.matched, a.swapped]).toEqual([46, 14, 44, 9]); });
