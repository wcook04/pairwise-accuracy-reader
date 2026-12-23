// Every measure on the site against the numbers the paper prints (paper/evidence.tex and paper/report.tex).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { betTotals, kindOf, KINDS, perBet, type Bets } from "./bets";
import { agreement, chances, fitTemperature, groupsOf, heldOut, hitsOf, marginOf, matchedLoss, mean, moved, ordersOf, pairsOf, placeOf, randomLoss, rowsOf, softmax, sum, topicsOf, totalsOf, winsOf, type Run, type RunId } from "./score";

const load = <T,>(file: string): T => JSON.parse(readFileSync(new URL(`../../public/data/${file}`, import.meta.url), "utf8")) as T;
const run = (id: RunId) => load<Run>(`run-${id}.json`);
const [original, rerun, big, small] = (["original", "rerun", "new4b", "new17b"] as const).map(run);
const bets = load<Bets>("bets.json");
const totals = (r: Run, arm: string) => totalsOf(pairsOf(r.prompts).map((p) => ordersOf(rowsOf(r, arm), p)));

describe("Table 1", () => {
  it.each([["zeroed", 2.85, 35, 25, 3.799, 5.223], ["unedited", 7.084, 43, 33, 2.305, 5.847], ["doubled", 10.156, 43, 38, 1.392, 6.47]] as const)("%s", (arm, D, wins, hits, loss, random) => {
    const rows = rowsOf(original, arm);
    expect(marginOf(rows)).toBeCloseTo(D, 3);
    expect([winsOf(rows), hitsOf(rows)]).toEqual([wins, hits]);
    expect(matchedLoss(rows)).toBeCloseTo(loss, 3);
    expect(randomLoss(rows)).toBeCloseTo(random, 3);
  });
  it("Toy Story goes from 23.4% to 75.2%", () => {
    const p = (arm: string) => { const r = rowsOf(original, arm).find((x) => x.prompt.id === "1-early-0")!; return softmax(r.z)[r.ti]; };
    expect(p("unedited")).toBeCloseTo(0.234, 3);
    expect(p("doubled")).toBeCloseTo(0.752, 3);
  });
});

describe("Table 2", () => {
  it.each([
    [original, "unedited", "doubled", [0, 0], [5, 0]], [rerun, "doubled", "10_E_2x", [1, 0], [1, 0]], [big, "unedited", "doubled", [3, 3], [5, 7]],
    [big, "doubled", "E_2x", [2, 3], [5, 2]], [small, "unedited", "doubled", [9, 2], [8, 4]], [small, "doubled", "E_2x", [2, 9], [5, 6]],
  ] as const)("row %#", (r, a, b, wins, hits) => {
    const count = (test: "win" | "hit") => { const m = moved(rowsOf(r, a), rowsOf(r, b), test); return [m.gained.length, m.lost.length]; };
    expect(count("win")).toEqual(wins);
    expect(count("hit")).toEqual(hits);
  });
});

describe("Table 3 and Figure 5", () => {
  it.each([[rerun, "doubled", 1.687, -0.295, 0.548], [big, "doubled", 0.326, -0.146, 0.017], [big, "E_2x", 0.368, -0.183, 0.001], [small, "doubled", 0.109, -0.095, -0.04], [small, "E_2x", 0.05, -0.055, -0.03]] as const)("held-out scaling, row %#", (r, arm, dD, dMatch, dRandom) => {
    const a = heldOut(rowsOf(r, "unedited")), b = heldOut(rowsOf(r, arm));
    expect(b.D - a.D).toBeCloseTo(dD, 3);
    expect(b.loss - a.loss).toBeCloseTo(dMatch, 3);
    expect(b.random - a.random).toBeCloseTo(dRandom, 3);
  });
  it.each([[big, { more: 129, fewer: 47, same: 14 }, [13, 14]], [small, { more: 148, fewer: 25, same: 17 }, [1, 1]]] as const)("190 comparisons, model %#", (r, counts, place) => {
    const groups = groupsOf(r).map((arm) => ({ arm, D: heldOut(rowsOf(r, arm)).D, hits: hitsOf(rowsOf(r, arm)) })).sort((a, b) => b.D - a.D);
    expect(groups).toHaveLength(20);
    expect(groups[0].arm).toBe("doubled");
    const found = { more: 0, fewer: 0, same: 0 };
    groups.forEach((a, i) => groups.slice(i + 1).forEach((b) => found[agreement(a.hits, b.hits)]++));
    expect(found).toEqual(counts);
    expect(placeOf(groups[0].hits, groups.slice(1).map((g) => g.hits))).toEqual(place);
  });
  it("Table S18: places after leaving a board out", () => {
    const place = (r: Run, omit: string) => {
      const keep = (arm: string) => rowsOf(r, arm).filter((x) => x.prompt.topic !== omit);
      const [first, ...rest] = groupsOf(r).map((arm) => ({ D: heldOut(rowsOf(r, arm), omit).D, hits: hitsOf(keep(arm)) }));
      return [placeOf(first.D, rest.map((x) => x.D)), placeOf(first.hits, rest.map((x) => x.hits))].map((p) => p.join("-"));
    };
    const table = { animals: ["13-14", "1-1"], astronomy: ["17-19", "1-2"], elements: ["9-14", "1-1"], instruments: ["9-10", "1-3"], landmarks: ["10-13", "1-3"], sports: ["14-18", "5-7"] };
    for (const [omit, [four, one]] of Object.entries(table)) {
      expect(place(big, omit)).toEqual(["1-1", four]);
      expect(place(small, omit)).toEqual(["1-1", one]);
    }
  });
  it("Table S7: temperatures fitted on every board", () => {
    const fitted = (r: Run, arm: string) => matchedLoss(rowsOf(r, arm), fitTemperature(rowsOf(r, arm)));
    expect(fitted(big, "unedited")).toBeCloseTo(1.512, 3);
    expect(fitted(small, "doubled")).toBeCloseTo(2.639, 3);
    expect(topicsOf(rowsOf(big, "doubled"))).toHaveLength(6);
  });
});

describe("Swapping targets", () => {
  it("Figure 7a and section 7", () => {
    expect(totals(original, "unedited")).toMatchObject({ matched: 33, swapped: 4 });
    expect(totals(original, "doubled")).toMatchObject({ matched: 38, swapped: 5 });
    expect(totals(big, "unedited")).toMatchObject({ matched: 46, swapped: 14, random: 30, benefit: 16, best: 51 });
    expect(totals(big, "doubled")).toMatchObject({ matched: 44, swapped: 9, random: 26.5, benefit: 17.5, best: 45 });
    expect(totals(small, "doubled")).toMatchObject({ matched: 14, best: 15 });
  });
  it("the coin tosses add up, and average the random count", () => {
    const p = chances(pairsOf(big.prompts).map((x) => ordersOf(rowsOf(big, "doubled"), x)));
    expect(sum([...p.values()])).toBeCloseTo(1, 12);
    expect(sum([...p].map(([n, q]) => n * q))).toBeCloseTo(26.5, 9);
  });
});

describe("Patching (Table S9)", () => {
  it.each([["unedited", 33, 7.07], ["10_E_2x", 39, 9.91], ["01_L_2x", 34, 7.13], ["doubled", 38, 10.14], ["10_clamp_L_to_00", 38, 9.39], ["11_clamp_L_to_01", 37, 9.34], ["00_clamp_L_to_10", 34, 7.59], ["01_clamp_L_to_11", 35, 7.96]] as const)("%s", (arm, hits, D) => {
    expect(hitsOf(rowsOf(rerun, arm))).toBe(hits);
    expect(Math.abs(marginOf(rowsOf(rerun, arm)) - D)).toBeLessThanOrEqual(0.0051);
  });
});

describe("Bets (Table 5, Figures 6 and 7b)", () => {
  it.each([["top", 41, 0, 45, 2.32833, 2.36375], ["target_1", 63, 1, 0, 2.69875, 2.7325], ["target_joint", 64, 1, 0, 2.7, 2.73], ["clean_without_fish", 62, 1, 0, 2.6975, 2.735], ["favourite", 72, 0, 0, 2.85, 2.85]] as const)("%s", (arm, hits, both, fish, paid, random) => {
    const t = betTotals(bets.pairs, arm);
    expect([t.hits, t.both, t.fish]).toEqual([hits, both, fish]);
    expect(perBet(t.matched, 72)).toBeCloseTo(paid, 5);
    expect(perBet(t.random, 72)).toBeCloseTo(random, 5);
  });
  it("the ranges of payouts do not meet", () => {
    expect(perBet(betTotals(bets.pairs, "top").best, 72)).toBeCloseTo(2.431, 3);
    expect(perBet(betTotals(bets.pairs, "target_1").worst, 72)).toBeCloseTo(2.691, 3);
    expect(perBet(betTotals(bets.pairs, "target_1").best, 72)).toBeCloseTo(2.774, 3);
  });
  it("61 of 72 pairs repeat a bet after ablation, 52 of them both times", () => {
    const kinds = bets.pairs.map((p) => [kindOf(p, "top"), kindOf(p, "target_1")]);
    expect(KINDS.map((k) => kinds.filter((x) => x[1] === k).length)[0]).toBe(61);
    expect(kinds.filter(([a, b]) => a === "Repeats" && b === "Repeats")).toHaveLength(52);
    expect(mean([1, 3])).toBe(2);
  });
});
