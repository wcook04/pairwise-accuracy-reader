// Figure 3 against the numbers the paper prints: section 3, Table S9 and Table S10.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Heads } from "../../study/load";
import type { Run } from "../../study/score";
import { allSettings, armOf, changing, headsOf, measure, queryOf, settingOf, type Setting } from "./model";

const load = <T,>(file: string): T => JSON.parse(readFileSync(new URL(`../../../public/data/${file}`, import.meta.url), "utf8")) as T;
const run = load<Run>("run-rerun.json"), heads = load<Heads>("heads.json");
const D = (s: Setting) => measure(run, s).D;

describe("the settings", () => {
  it("each has its own arm", () => {
    const all = allSettings(run);
    expect(new Set(all.map((m) => m.arm)).size).toBe(8);
    expect(all.map((m) => m.hits)).toEqual([38, 39, 38, 37, 35, 34, 34, 33]);
    expect(armOf({ early: 2, late: 2, from: 1 })).toBe("11_clamp_L_to_01");
    expect(armOf({ early: 2, late: 1, from: 2 })).toBe("10_E_2x");
    // An address with nothing in it doubles all eight; one that names a part leaves the other at 1.
    expect(settingOf({})).toEqual({ early: 2, late: 2 });
    expect(settingOf({ early: "2" })).toEqual({ early: 2, late: 1 });
    expect(settingOf({ from: "2" })).toEqual({ early: 1, late: 1, from: 2 });
    expect(settingOf({ early: "x", from: "x" })).toEqual({ early: 2, late: 2 });
    for (const m of all) expect(settingOf(queryOf(m.setting))).toEqual(m.setting);
  });
  it("section 3: doubling the earlier heads gives 92.5% of the increase", () => {
    const base = D({ early: 1, late: 1 }), all = D({ early: 2, late: 2 }) - base, early = D({ early: 2, late: 1 }) - base;
    expect(all).toBeCloseTo(3.068, 3);
    expect(early).toBeCloseTo(2.838, 3);
    expect(early / all).toBeCloseTo(0.925, 3);
    expect(D({ early: 1, late: 2 }) - base).toBeCloseTo(0.065, 3);
  });
  it.each([[1, 1, 2, 0.519], [2, 1, 1, -0.517], [1, 2, 2, 0.826], [2, 2, 1, -0.794]] as const)("the patch alone, earlier ×%i, later ×%i", (early, late, from, by) => {
    expect(D({ early, late, from }) - D({ early, late })).toBeCloseTo(by, 3);
  });
  it("eight prompts change their first choice in some setting", () => {
    const all = allSettings(run), eight = changing(all);
    expect(eight).toHaveLength(8);
    expect(all[0].rows.filter((r, i) => !eight.includes(i) && r.hit)).toHaveLength(33);
  });
});

it("Table S10", () => {
  const table = [["21.19", 1.45, -1.96, 0.01, 0.52], ["22.11", 0.81, -1.68, 0, 0.5], ["23.26", 0.69, -0.82, 0, 0.12], ["24.29", -0.03, -0.47, 0.17, 0.06], ["29.6", 0.02, -0.03, 0.07, 0.06], ["29.11", -0.03, -0.03, 0.05, 0.03], ["30.5", 0.15, -0.21, 0.06, 0], ["35.25", -0.02, -0.15, 0.56, 0.01]] as const;
  const got = headsOf(run, heads);
  expect(got.map((h) => h.id)).toEqual(table.map((r) => r[0]));
  got.forEach((h, i) => [h.doubled, h.zeroed, h.direct, h.clues].forEach((x, k) => expect(Math.abs(x - (table[i][k + 1] as number))).toBeLessThanOrEqual(0.0051)));
});
