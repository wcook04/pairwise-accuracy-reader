// Against report.tex (section 5, Figure 5), evidence.tex and Table S18.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { HeadGroups } from "../../study/load";
import type { Run } from "../../study/score";
import { against, fieldOf, SELECTED } from "./measures";
import { layersOf } from "./HeadMap";
import { inText, nameOf } from "./state";

const load = <T,>(file: string): T => JSON.parse(readFileSync(new URL(`../../../public/data/${file}`, import.meta.url), "utf8")) as T;
const big = load<Run>("run-new4b.json"), small = load<Run>("run-new17b.json");
const selected = (run: Run, omit?: string) => fieldOf(run, false, omit).groups.find((g) => g.arm === SELECTED)!;

describe("the twenty groups", () => {
  it("190 comparisons", () => {
    expect(fieldOf(big, false).tally).toEqual({ more: 129, fewer: 47, same: 14 });
    expect(fieldOf(small, false).tally).toEqual({ more: 148, fewer: 25, same: 17 });
  });
  it("the margins as measured (Table S7), with the selected group first in both models", () => {
    const [b, s] = [fieldOf(big, true), fieldOf(small, true)];
    expect([b.unedited.margin, b.groups[0].margin, s.unedited.margin, s.groups[0].margin].map((x) => x.toFixed(2))).toEqual(["4.08", "5.59", "0.47", "1.26"]);
    expect([b.groups[0].arm, s.groups[0].arm]).toEqual([SELECTED, SELECTED]);
  });
  it("the selected group in 4B: first by margin, thirteenth by hits, fifth by wins, 12 controls above it", () => {
    const g = selected(big);
    expect([g.hits, g.wins, g.gained.length, g.lost.length]).toEqual([44, 72, 5, 7]);
    expect(g.places).toEqual({ margin: [1, 1], hits: [13, 14], wins: [5, 9] });
    expect(against(fieldOf(big, false), SELECTED).above).toBe(12);
    expect(fieldOf(big, false).groups.filter((x) => x.hits === 49)).toHaveLength(2);
  });
  it("in 1.7B it leads on both", () => {
    expect(selected(small).places).toMatchObject({ margin: [1, 1], hits: [1, 1] });
    expect([selected(small).gained.length, selected(small).lost.length]).toEqual([8, 4]);
  });
  it("Table S18, on 80 prompts", () => {
    const table = { animals: [[13, 14], [1, 1]], astronomy: [[17, 19], [1, 2]], elements: [[9, 14], [1, 1]], instruments: [[9, 10], [1, 3]], landmarks: [[10, 13], [1, 3]], sports: [[14, 18], [5, 7]] };
    for (const [omit, [four, one]] of Object.entries(table)) {
      expect(fieldOf(big, false, omit).n).toBe(80);
      expect(selected(big, omit).places).toMatchObject({ margin: [1, 1], hits: four });
      expect(selected(small, omit).places).toMatchObject({ margin: [1, 1], hits: one });
    }
  });
  it("every group has the same number of heads in each layer", () => {
    const heads = load<{ new4b: HeadGroups; new17b: HeadGroups }>("heads.json");
    for (const set of [heads.new4b, heads.new17b]) {
      const count = (g: string[]) => layersOf(set).map((l) => g.filter((x) => x.startsWith(`${l}.`)).length);
      for (const control of Object.values(set.controls)) expect(count(control)).toEqual(count(set.selected));
    }
  });
});

it("names a group once, at the start of a sentence and within it", () => {
  expect([nameOf("ctrl_53014"), inText("ctrl_53014"), inText(SELECTED)]).toEqual(["Control group 14", "control group 14", "the selected group"]);
});
