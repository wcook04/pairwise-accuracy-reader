// The rounds that a visitor plays: the sentences said of them agree with the scores, for every round.
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import type { Play } from "../../scripts/overview";
import { hitsOf, rowsOf, softmax, winsOf, type Run } from "../study/score";
import { apart, deckOf, FIRST, verdict } from "./rounds";

const read = <T,>(file: string): T => JSON.parse(readFileSync(new URL(`../../public/data/${file}`, import.meta.url), "utf8")) as T;
const { cards, rounds } = read<Play>("play.json"), runs = ["original", "new4b"].map((id) => read<Run>(`run-${id}.json`));

test("the 144 rounds are those of the two runs, with the study's counts", () => {
  expect(rounds).toHaveLength(144);
  runs.forEach((run) => {
    const mine = rounds.filter((r) => r.id.startsWith(`${run.id}/`));
    ["unedited", "doubled"].forEach((arm, k) => {
      const rows = rowsOf(run, arm);
      expect(mine.filter((r) => r.guess[k] === r.target)).toHaveLength(hitsOf(rows));
      expect(mine.filter((r) => r.p[k][r.target] > r.p[k][r.rival])).toHaveLength(winsOf(rows));
      mine.forEach((r, i) => { expect(cards[r.card]).toEqual(rows[i].prompt.names); softmax(rows[i].z).forEach((p, j) => expect(r.p[k][j]).toBeCloseTo(p, 5)); expect(r.p[k][r.guess[k]]).toBe(Math.max(...r.p[k])); });
    });
  });
});
test("the deck starts with the two rounds of the steps and plays no round twice", () => {
  const deck = deckOf(rounds, () => 0.5);
  expect(deck.slice(0, 2).map((r) => r.id)).toEqual([...FIRST]);
  expect(deck).toHaveLength(72);
  expect(new Set(deck.map((r) => `${r.card} ${[...r.clues].sort()}`)).size).toBe(72);
});
test("what is said of a round holds in every round", () => {
  for (const r of rounds) {
    const names = cards[r.card], [pair, change] = verdict(r, names), [p, q] = r.p, [g, h] = r.guess;
    expect(pair.includes("as correct")).toBe(p[r.target] > p[r.rival]);
    expect(pair).not.toMatch(/NaN|undefined/); expect(change).not.toMatch(/NaN|undefined|Infinity/);
    if (g !== h) { expect(q[h]).toBeGreaterThan(p[h]); expect(change).toContain(`from ${names[g]} to ${names[h]}`); expect(change.includes("became correct")).toBe(h === r.target); expect(change.includes("became wrong")).toBe(g === r.target); }
    else expect(change).toContain(`still ${names[h]}`);
  }
});
test("the two rounds of the steps, in the words of the page", () => {
  const [film, element] = deckOf(rounds).map((r) => verdict(r, cards[r.card]));
  expect(film[0]).toContain("Toy Story 23% and Finding Nemo 9%, so the score counts this round as correct, although the model’s guess is Titanic.");
  expect(element[1]).toBe("The probability of Oxygen rose from 30% to 59%, so the guess changed from Carbon to Oxygen and became wrong. But Carbon became 2,049 times as probable as Silicon, up from 48 times.");
});
test("no sentence prints 0% or 100%", () => { for (const r of rounds) expect(verdict(r, cards[r.card]).join(" ")).not.toMatch(/\b(0|100)(\.0+)?%/); });
test("percentages take as many digits as it takes to tell them apart", () => { expect(apart(0.234, 0.0861)).toEqual(["23%", "9%"]); expect(new Set(apart(0.501, 0.503)).size).toBe(2); });
