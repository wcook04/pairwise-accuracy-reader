// What is chosen in the figure, read from the address, and the names and sentences that go with it.
import { load, useHeads, useRun } from "../../study/load";
import { groupsOf, moved, topicsOf, rowsOf, type Row, type Run } from "../../study/score";
import { armName, MODEL, topicName } from "../../words";
import type { ViewProps } from "../views";
import { against, fieldOf, SELECTED, type Field, type Group, type Place } from "./measures";

export type ModelId = "new4b" | "new17b";
export interface Chosen {
  m: ModelId;
  run: Run;
  /** The margin as measured, which the figure opens on. `x=scaled` in the address asks for the margin after temperature scaling. */
  raw: boolean;
  omit?: string;
  topics: string[];
  field: Field;
  /** The group in hand, and the one it is compared with. */
  g: Group;
  h?: Group;
}

export function useChosen(q: ViewProps["q"]): Chosen {
  // Both models at once, so that nothing goes empty when the model is changed.
  void load("run-new4b.json"); void load("run-new17b.json"); void load("heads.json");
  const big = useRun("new4b"), small = useRun("new17b");
  useHeads();
  const m: ModelId = q.m === "new17b" ? "new17b" : "new4b";
  const run = m === "new4b" ? big : small;
  const topics = topicsOf(rowsOf(run, "unedited"));
  const omit = topics.find((t) => t === q.omit), raw = q.x !== "scaled";
  const arms = groupsOf(run);
  const g = arms.find((a) => a === q.g) ?? SELECTED, h = arms.find((a) => a === q.h && a !== g);
  const field = fieldOf(run, raw, omit);
  const find = (arm: string) => field.groups.find((x) => x.arm === arm)!;
  return { m, run, raw, omit, topics, field, g: find(g), h: h ? find(h) : undefined };
}

export const nameOf = (arm: string): string => (arm === SELECTED ? "Selected group" : armName(arm));
/** The same in the middle of a sentence. */
export const inText = (arm: string): string => (arm === SELECTED ? "the selected group" : armName(arm).replace("Control", "control"));
export const cap = (s: string): string => s[0].toUpperCase() + s.slice(1);

export function ordinal(n: number): string {
  const tail = n % 100 > 10 && n % 100 < 14 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
  return `${n}${tail}`;
}
/** "3rd", or "joint 13th" where others have the same value. */
export const placeWords = ([first, last]: Place): string => (first === last ? ordinal(first) : `joint ${ordinal(first)}`);
const SMALL = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
export const count = (n: number): string => SMALL[n] ?? String(n);
/** The same as the subject of a sentence: "None", "One", "Twelve". */
export const some = (n: number): string => (n ? cap(count(n)) : "None");

/** The result of the group in hand, or of the two compared, stated with both measurements. */
export function headline({ omit, field, g, h }: Chosen): string {
  const start = (s: string) => (omit ? `With the ${topicName(omit)} prompts omitted, ${s}` : cap(s));
  if (h) {
    const [a, b] = g.margin >= h.margin ? [g, h] : [h, g], d = Math.abs(a.hits - b.hits);
    return start(`${inText(a.arm)} has a larger pairwise margin than ${inText(b.arm)} and ${d ? `${count(d)} ${a.hits > b.hits ? "more" : "fewer"} correct answer${d === 1 ? "" : "s"}` : "the same number of correct answers"}.`);
  }
  const { above, level } = against(field, g.arm), [first] = g.places.margin;
  const size = first === 1 ? "largest" : g.places.margin[1] === field.groups.length ? "smallest" : `${placeWords(g.places.margin)} largest`;
  const did = start(`doubling ${inText(g.arm)} gave the ${size} pairwise margin of the twenty groups`);
  if (above) return `${did}. ${cap(count(above))} other group${above === 1 ? "" : "s"} gave more correct answers.`;
  return `${did} and ${level ? "tied for the most correct answers" : "the most correct answers"}.`;
}
/** What the result means for choosing heads by their margin. */
export function meaning({ field, m }: Chosen): string {
  const first = field.groups[0], { above } = against(field, first.arm);
  return above ? `So for ${MODEL[m]}, choosing the group with the largest margin does not choose the group with the most correct answers.` : `So for ${MODEL[m]}, the group with the largest margin is also ${against(field, first.arm).level ? "one of the groups" : "the group"} with the most correct answers.`;
}
/** One comparison, said in full. */
export function said(a: Group, b: Group, digits: number): string {
  const [x, y] = a.margin >= b.margin ? [a, b] : [b, a];
  const f = (v: number) => v.toFixed(digits).replace("-", "−");
  const rest = x.hits === y.hits ? `the same number of correct answers (${x.hits})` : `${x.hits > y.hits ? "more" : "fewer"} correct answers (${x.hits} against ${y.hits})`;
  return `${cap(inText(x.arm))} has the larger margin (${f(x.margin)} against ${f(y.margin)} nats) and ${rest}.`;
}
/** Decimals that tell the margins of a model's groups apart. */
export const digitsOf = (c: Pick<Chosen, "m" | "raw">): number => (c.m === "new17b" && !c.raw ? 3 : 2);

export interface Example { clues: string[]; target: string; rival: string; clue: string; other: string; before: Row; after: Row }
/** One prompt to work in full: of those the selected group got newly wrong, the one whose margin grew most. */
export function exampleOf(run: Run): Example {
  const before = rowsOf(run, "unedited"), after = rowsOf(run, SELECTED);
  const i = moved(before, after, "hit").lost.sort((a, b) => after[b].margin - before[b].margin - (after[a].margin - before[a].margin))[0];
  const p = before[i].prompt, twin = run.prompts.find((o) => o.pair === p.pair && o.order === p.order && o.side !== p.side)!;
  const at = p.clues.findIndex((c, k) => c !== twin.clues[k]);
  return { clues: p.clues, target: p.target, rival: p.rival, clue: p.clues[at], other: twin.clues[at], before: before[i], after: after[i] };
}
