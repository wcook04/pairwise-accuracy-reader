// Figure 6 against the numbers the paper prints: Table 4, sections 6 and 7, Figures 6 and 7b.
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { KINDS, type Bets } from "../../study/bets";
import { cellOf, countKind, crossing, payoutsOf, pays, stateOf, swapOf } from "./model";

const bets = JSON.parse(readFileSync(new URL("../../../public/data/bets.json", import.meta.url), "utf8")) as Bets;

it("Table 4", () => {
  expect(["Pizza", "Cake", "Fish"].map((b) => pays("Pizza", b, 0))).toEqual([2.16, 1.26, 0.08]);
  expect(["Pizza", "Cake", "Fish"].map((b) => pays("Pizza", b, 3))).toEqual([3.54, 3.72, 3.02]);
  expect(crossing("Pizza", "Pizza", "Cake")).toBeCloseTo(2.5, 12);
});
it("the payouts of section 7", () => {
  const p = payoutsOf(bets.pairs);
  expect(p.gain).toBeCloseTo(0.37042, 5);
  expect(p.after.random - p.before.random).toBeCloseTo(0.36875, 5);
  expect(p.kept).toBeCloseTo(0.9955, 4);
  expect(p.optimal).toBeCloseTo(2.94, 12);
  expect(p.favourite).toBeCloseTo(2.85, 12);
  expect(p.after.worst).toBeGreaterThan(p.before.best);
  expect([p.before.totals.fish, p.after.totals.fish]).toEqual([45, 0]);
});
it("the matrix of 72 pairs", () => {
  const n = (cell: string) => bets.pairs.filter((p) => cellOf(p) === cell).length;
  expect(KINDS.map((a) => KINDS.map((b) => n(`${a}-${b}`)))).toEqual([[52, 2, 1, 0], [1, 5, 0, 0], [0, 0, 0, 0], [8, 3, 0, 0]]);
  expect(countKind(bets.pairs, "target_1", "Repeats")).toBe(61);
});
it("the worked example, and an address with nothing it knows", () => {
  for (const q of [{}, { w: "x", fav: "Soup", arm: "x", cell: "x", pair: "99" }]) {
    const s = stateOf(q, bets);
    expect([s.w, s.arm, s.pair.bets.top, s.pair.bets.target_1, s.pair.optimal]).toEqual([0, "top", ["Fish", "Fish"], ["Pizza", "Pizza"], ["Pizza", "Cake"]]);
  }
  expect(stateOf({ fav: "Cake" }, bets).pair).toMatchObject({ favourite: "Cake", frame: "points", grid: "1", table: "1" });
});

it("the counted groups, and a swap worked out", () => {
  const n = (arm: string) => ["Optimal", "Repeats", "Reverse", "Other"].map((k) => countKind(bets.pairs, arm, k as (typeof KINDS)[number]));
  expect([n("top"), n("target_1")]).toEqual([[0, 55, 6, 11], [1, 61, 10, 0]]);
  // Section S9: reversing the bets of the ten pairs that have them under the wrong rules adds 0.54 each.
  const reversed = bets.pairs.filter((p) => cellOf(p).endsWith("-Reverse")).map((p) => swapOf(p, "target_1"));
  for (const s of reversed) expect(s.meanSwapped - s.mean).toBeCloseTo(0.54, 12);
});
