// Against report.tex sections 2, 4 and 7 and Figures 2 and 7a.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Run } from "../../study/score";
import { bestOrder, correct, decode, encode, split, studyOf } from "./swaps";

const study = (id: string) => studyOf(JSON.parse(readFileSync(new URL(`../../../public/data/run-${id}.json`, import.meta.url), "utf8")) as Run);
const [first, big, small] = ["original", "new4b", "new17b"].map(study);

describe("swapped targets", () => {
  it("the film pair of Figure 2", () => {
    const i = first.pairs.findIndex((p) => p.key === "1-early");
    expect([first.unedited.orders[i], first.doubled.orders[i]]).toEqual([{ kept: 1, swapped: 0 }, { kept: 2, swapped: 0 }]);
  });
  it("the split of each change", () => {
    expect(split(first)).toEqual({ M: 5, R: 3, B: 2 });
    expect(split(big)).toEqual({ M: -2, R: -3.5, B: 1.5 });
    expect(split(small)).toEqual({ M: 4, R: 0.5, B: 3.5 });
  });
  it("the best order", () => {
    for (const [s, before, after] of [[first, 33, 38], [big, 51, 45], [small, 13, 15]] as const) {
      expect(correct(s.unedited.orders, bestOrder(s.unedited.orders))).toBe(before);
      expect(correct(s.doubled.orders, bestOrder(s.doubled.orders))).toBe(after);
    }
  });
  it("the address holds any choice of pairs, and ignores nonsense", () => {
    const all = Array<boolean>(48).fill(true), some = all.map((_, i) => i % 5 === 0);
    for (const f of [all, some]) expect(decode(encode(f), 48)).toEqual(f);
    expect(encode(all.map(() => false))).toBeUndefined();
    for (const bad of ["?!", "zzzzzzzzzzzz", undefined]) expect(decode(bad, 24).some(Boolean)).toBe(false);
  });
});
