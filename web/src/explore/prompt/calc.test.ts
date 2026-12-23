import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { rowsOf, type Run } from "../../study/score";
import { odds, stripOf, twinOf } from "./calc";

const run = (id: string) => JSON.parse(readFileSync(new URL(`../../../public/data/run-${id}.json`, import.meta.url), "utf8")) as Run;
const original = run("original"), big = run("new4b");

describe("the strip of prompts", () => {
  it("has 33 with both, 10 with a pairwise win only and 5 with neither, and holds every prompt once", () => {
    const groups = stripOf(original);
    expect(groups.map((g) => g.at.length)).toEqual([33, 10, 5]);
    expect(new Set(groups.flatMap((g) => g.at)).size).toBe(48);
  });
  it("all five corrections stand together among those that already had a pairwise win (Figure 1c)", () => {
    const after = rowsOf(original, "doubled"), [both, missed] = stripOf(original);
    expect(missed.at.map((i) => after[i].hit)).toEqual([...Array(5).fill(true), ...Array(5).fill(false)]);
    expect(both.at.every((i) => after[i].hit)).toBe(true);
  });
  it("no prompt has a top-1 hit without a pairwise win", () => {
    for (const r of [original, big, run("new17b")]) for (const arm of Object.keys(r.arms)) expect(rowsOf(r, arm).some((x) => x.hit && !x.win)).toBe(false);
  });
});
describe("the paired prompt", () => {
  it("differs in one clue, and trades target and rival", () => {
    for (const r of [original, big]) for (const p of r.prompts) {
      const { twin, differs } = twinOf(r, p);
      expect(p.clues.filter((c, i) => c !== twin.clues[i])).toHaveLength(1);
      expect(p.clues[differs]).not.toBe(twin.clues[differs]);
      expect([twin.target, twin.rival]).toEqual([p.rival, p.target]);
    }
  });
  it("writes odds with two figures", () => expect([odds(1), odds(-3.125), odds(16)]).toEqual(["2.7", "23", "8.9 million"]));
});
