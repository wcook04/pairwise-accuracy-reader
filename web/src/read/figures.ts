// Which live figure stands beside each passage, and in which state: the prompt, group or bet that the passage is about.
// A passage that is not listed keeps the figure of the passage before it. `null` has none: no figure covers its subject.
import type { DocId, Query } from "../router";
import { FIGURE, FIGURES, type FigureId } from "../words";
import type { Section, Text } from "./text";

export type Beside = readonly [FigureId, Query];
const PLUTO: Beside = ["prompt", { set: "new4b", p: "2-late-0", arm: "doubled" }];
const EXAMPLE: Query = { set: "original", pair: "1-early" };
const BOTH: Query = { early: "2", late: "2" };

export const BESIDE: Record<DocId, Record<string, Beside | null>> = {
  paper: {
    abstract: ["groups", { m: "new4b" }],
    "1.1": ["prompt", {}],
    "1.2": ["prompt", { arm: "doubled" }],
    "1.4": ["groups", { m: "new4b" }],
    "2.1": ["prompt", {}],
    "2.3": ["swap", { ...EXAMPLE, arm: "unedited" }],
    "2.4": ["swap", { ...EXAMPLE, arm: "doubled" }],
    // Titanic's score alone, lowered by one nat: Toy Story is then the first choice, and D is what it was.
    "2.7": ["scale", { set: "original", p: "1-early-0", up: "-1" }],
    "2.8": ["prompt", { arm: "doubled" }],
    "3.1": ["heads", {}],
    "3.2": ["heads", BOTH],
    "3.3": ["heads", { early: "2" }],
    "3.4": ["heads", { head: "21.19" }],
    // The later heads' outputs come from the run with the earlier heads doubled.
    "3.5": ["heads", { from: "2" }],
    "4.1": ["prompt", { set: "new4b" }],
    "4.2": ["groups", { m: "new4b", g: "ctrl_53001" }],
    "4.3": PLUTO,
    "4.5": ["prompt", { set: "new17b", p: "19-early-0", arm: "doubled" }],
    "4.6": PLUTO,
    "5.1": ["scale", { set: "original", p: "1-early-0", a: "2" }],
    "5.2": ["groups", { m: "new4b", x: "scaled" }],
    "5.4": ["groups", { m: "new4b", x: "scaled", see: "pairs" }],
    "5.5": ["groups", { m: "new4b", x: "scaled" }],
    "5.6": ["groups", { m: "new17b", omit: "sports", x: "scaled" }],
    "6.1": ["bets", {}],
    "6.2": ["bets", { w: "0", fav: "Pizza" }],
    "6.3": ["bets", { w: "3", fav: "Pizza" }],
    "6.4": ["bets", { arm: "target_1" }],
    "6.5": ["bets", { arm: "target_1", show: "every" }],
    "6.6": ["bets", { arm: "target_1", show: "swap" }],
    "7.1": ["swap", { set: "new4b", arm: "doubled" }],
    "7.4": ["bets", { arm: "target_1" }],
    "7.7": PLUTO,
  },
  supplement: {
    "S1.1": ["heads", {}],
    "S1.3": ["groups", { m: "new17b" }],
    "S1.4": ["groups", { m: "new4b", g: "ctrl_53001" }],
    "S1.5": ["bets", { arm: "target_1" }],
    "S1.6": ["prompt", {}],
    "S1.7": ["heads", { head: "21.19" }],
    "S2.1": ["heads", BOTH],
    "S2.2": ["prompt", { p: "0-late-1", arm: "doubled" }],
    "S2.3": ["prompt", { p: "4-early-0", arm: "doubled" }],
    "S2.4": ["prompt", { p: "1-late-0", arm: "doubled" }],
    "S3.1": ["prompt", { arm: "doubled" }],
    "S3.2": ["swap", { ...EXAMPLE, arm: "doubled" }],
    "S3.3": ["prompt", { p: "1-late-0", arm: "doubled" }],
    "S3.4": ["scale", { set: "original", p: "1-early-0" }],
    "S3.5": ["heads", BOTH],
    "S4.1": null,
    "S5.1": ["swap", { ...EXAMPLE, arm: "doubled" }],
    "S5.2": ["bets", {}],
    "S5.3": ["swap", { ...EXAMPLE, arm: "doubled" }],
    "S5.4": ["scale", { set: "original", p: "1-early-0" }],
    "S5.6": ["scale", { set: "original", p: "1-early-0", a: "2" }],
    "S6.1": ["groups", { m: "new4b", x: "raw" }],
    "S6.2": PLUTO,
    "S6.3": ["groups", { m: "new4b", x: "scaled", see: "pairs" }],
    "S6.5": ["groups", { m: "new4b", omit: "astronomy", x: "scaled" }],
    "S6.6": PLUTO,
    "S6.7": ["prompt", { set: "new4b", p: "2-late-0", arm: "E_2x" }],
    "S7.1": ["heads", { from: "2" }],
    "S7.2": ["heads", { late: "2", from: "2" }],
    "S7.3": ["heads", BOTH],
    "S7.4": ["heads", { early: "2" }],
    "S7.7": ["heads", { from: "2" }],
    "S8.1": ["heads", { head: "21.19" }],
    "S8.4": ["heads", { head: "35.25" }],
    "S8.5": null,
    "S9.1": ["bets", {}],
    "S9.2": null,
    "S9.5": ["bets", { arm: "target_1" }],
    "S9.8": ["bets", { arm: "target_1", show: "swap" }],
    "S9.9": ["bets", { arm: "target_1" }],
    "S10.1": null,
    "S11.1": null,
    "S12.1": ["scale", { set: "original", p: "1-early-0", a: "2" }],
    "S12.3": ["groups", { m: "new4b", x: "scaled" }],
    "S12.5": ["groups", { m: "new17b", omit: "sports", x: "scaled" }],
    "S12.6": ["groups", { m: "new4b", omit: "astronomy", x: "scaled" }],
  },
};

/** Every passage of a text with its figure. */
export function besideAll(text: Text): Map<string, Beside | null> {
  const all = new Map<string, Beside | null>();
  let now: Beside | null = null;
  for (const s of text.sections) for (const p of s.passages) {
    if (p.kind === "ref") now = null;
    else if (p.id in BESIDE[text.doc]) now = BESIDE[text.doc][p.id];
    all.set(p.id, now);
  }
  return all;
}

/** The figures of a section: those that words.ts gives it, or the one that most of its passages have. */
export function figuresOf(section: Section, beside: Map<string, Beside | null>): FigureId[] {
  const named = FIGURES.filter((id) => FIGURE[id].section.split(", ").includes(section.number ?? ""));
  if (named.length) return named;
  const count = new Map<FigureId, number>();
  for (const p of section.passages) { const b = beside.get(p.id); if (b) count.set(b[0], (count.get(b[0]) ?? 0) + 1); }
  return [...count].sort((a, b) => b[1] - a[1]).slice(0, 1).map(([id]) => id);
}
