// The arithmetic of the page against the numbers of the paper (section 2, Figure S4a, Table S7).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { matchedLoss, randomLoss, rowsOf, type Run } from "../../study/score";
import { allOf, changedRow, curvesOf, thirdOf } from "./calc";

const run = (id: string) => JSON.parse(readFileSync(new URL(`../../../public/data/run-${id}.json`, import.meta.url), "utf8")) as Run;
const [original, big, small] = ["original", "new4b", "new17b"].map(run);

describe("multiplying every score", () => {
  it("doubles the average margin and changes no answer", () => {
    for (const r of [original, big, small]) for (const arm of ["unedited", "doubled"]) {
      const from = allOf(r, arm, 1, 0), to = allOf(r, arm, 2, 0);
      expect(to.lead).toBeCloseTo(2 * from.lead, 9);
      expect([to.hits, to.kept]).toEqual([from.hits, r.prompts.length]);
    }
  });
  it("Figure S4a: from 0.15 to 0.35 the matched loss falls by 0.371 and the random loss rises by 0.337", () => {
    const rows = rowsOf(original, "unedited");
    expect(matchedLoss(rows, 0.35) - matchedLoss(rows, 0.15)).toBeCloseTo(-0.371, 3);
    expect(randomLoss(rows, 0.35) - randomLoss(rows, 0.15)).toBeCloseTo(0.337, 3);
  });
  it("Table S7: the lowest log loss", () => {
    expect(curvesOf(rowsOf(big, "unedited")).low).toBeCloseTo(1.512, 3);
    expect(curvesOf(rowsOf(small, "doubled")).low).toBeCloseTo(2.639, 3);
  });
});
describe("changing one third answer", () => {
  it("never moves the margin", () => {
    for (const up of [-4, -1, 2, 4]) expect(allOf(big, "doubled", 1, up).lead).toBeCloseTo(allOf(big, "doubled", 1, 0).lead, 9);
  });
  it("on the Toy Story prompt it is Titanic, and taking 1 nat from it makes the answer Toy Story", () => {
    const row = rowsOf(original, "unedited").find((r) => r.prompt.id === "1-early-0")!;
    expect(row.prompt.names[thirdOf(row)]).toBe("Titanic");
    const now = changedRow(row, 1, -1);
    expect(now.prompt.names[now.top]).toBe("Toy Story");
    expect(now.margin).toBeCloseTo(row.margin, 9);
  });
});
