// The twenty groups of heads side by side: each one's margin, its correct answers and its place among the others.
// measures.test.ts compares the counts and places with those the paper prints.
import { agreement, groupsOf, heldOut, hitsOf, marginOf, moved, placeOf, rowsOf, winsOf, type Agreement, type Row, type Run } from "../../study/score";

export const SELECTED = "doubled";
export type Place = [first: number, last: number];

export interface Group {
  arm: string;
  margin: number;
  hits: number;
  wins: number;
  places: { margin: Place; hits: Place; wins: Place };
  /** The prompts, by their index in the run, that became correct or wrong when the heads were doubled. */
  gained: number[];
  lost: number[];
}
export interface Field {
  /** From the largest margin to the smallest. */
  groups: Group[];
  unedited: { margin: number; hits: number; wins: number };
  /** Prompts scored. */
  n: number;
  /** Over every pair of groups: whether the one with the larger margin has more, fewer or equally many correct answers. */
  tally: Record<Agreement, number>;
}

const cache = new WeakMap<Run, Map<string, Field>>();
/** Everything the figure draws, for one margin and with a board omitted or none. */
export function fieldOf(run: Run, raw: boolean, omit?: string): Field {
  const kept = cache.get(run) ?? new Map<string, Field>();
  cache.set(run, kept);
  const key = `${raw}/${omit ?? ""}`;
  const known = kept.get(key);
  if (known) return known;

  const used = (rows: Row[]) => (omit ? rows.filter((r) => r.prompt.topic !== omit) : rows);
  const measure = (arm: string) => {
    const all = rowsOf(run, arm), rows = used(all);
    return { margin: raw ? marginOf(rows) : heldOut(all, omit).D, hits: hitsOf(rows), wins: winsOf(rows) };
  };
  const base = rowsOf(run, "unedited");
  const here = (i: number) => base[i].prompt.topic !== omit;
  const found = groupsOf(run).map((arm) => ({ arm, ...measure(arm) }));
  const groups = found.map((g): Group => {
    const others = found.filter((o) => o !== g);
    const place = (of: "margin" | "hits" | "wins") => placeOf(g[of], others.map((o) => o[of]));
    const { gained, lost } = moved(base, rowsOf(run, g.arm), "hit");
    return { ...g, places: { margin: place("margin"), hits: place("hits"), wins: place("wins") }, gained: gained.filter(here), lost: lost.filter(here) };
  }).sort((a, b) => b.margin - a.margin);
  const tally = { more: 0, fewer: 0, same: 0 };
  groups.forEach((a, i) => groups.slice(i + 1).forEach((b) => tally[agreement(a.hits, b.hits)]++));
  const out = { groups, unedited: measure("unedited"), n: used(base).length, tally };
  kept.set(key, out);
  return out;
}

/** A group's own row of the triangle and its column: how it compares with the nineteen others. */
export function against(field: Field, arm: string): { above: number; below: number; level: number } {
  const me = field.groups.find((g) => g.arm === arm)!;
  const others = field.groups.filter((g) => g !== me);
  return { above: others.filter((g) => g.hits > me.hits).length, below: others.filter((g) => g.hits < me.hits).length, level: others.filter((g) => g.hits === me.hits).length };
}
