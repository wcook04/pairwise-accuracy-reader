// What the page about one prompt works out from the measured scores.
import { pairsOf, rowsOf, type Prompt, type Row, type Run } from "../../study/score";

export const pct = (p: number): string => (p < 0.0005 ? "<0.1%" : p > 0.9995 ? ">99.9%" : `${(100 * p).toFixed(1)}%`);

const PLACES = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth", "thirteenth", "fourteenth", "fifteenth", "sixteenth"];
export const place = (n: number): string => PLACES[n - 1] ?? String(n);
const COUNTS = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
export const count = (n: number): string => COUNTS[n] ?? String(n);

/** How many times as likely a margin makes one of two answers, with no more figures than can be read. */
export function odds(margin: number): string {
  const x = Math.exp(Math.abs(margin));
  if (x >= 1e6) return `${Number((x / 1e6).toPrecision(2)).toLocaleString("en-GB")} million`;
  return `${x < 10 ? x.toFixed(1) : Number(x.toPrecision(2)).toLocaleString("en-GB")}`;
}

/** Each answer's place, 0 for the highest score; tied answers stand in board order. */
export function placesOf(z: readonly number[]): number[] {
  const order = z.map((_, i) => i).sort((a, b) => z[b] - z[a] || a - b), out: number[] = [];
  order.forEach((i, at) => { out[i] = at; });
  return out;
}

/** The other prompt of the pair, and which of the three clues the two do not share. */
export function twinOf(run: Run, prompt: Prompt): { twin: Prompt; differs: number } {
  const pair = pairsOf(run.prompts).find((x) => x.key === `${prompt.pair}-${prompt.order}`)!;
  const twin = run.prompts[pair.at[prompt.side === 0 ? 1 : 0]];
  return { twin, differs: prompt.clues.findIndex((c, i) => c !== twin.clues[i]) };
}

export type Kind = "both" | "missed" | "lost";
export const kindOf = (r: Row): Kind => (!r.win ? "lost" : r.hit ? "both" : "missed");
export const KINDS: readonly Kind[] = ["both", "missed", "lost"];

/** The prompts as the strip has them, by their index in the run. The order comes from the unedited and the doubled model alone,
    so it is the same under every setting: what the unedited model did, then whether doubling changed it. */
export function stripOf(run: Run): { kind: Kind; at: number[] }[] {
  const before = rowsOf(run, "unedited"), after = rowsOf(run, "doubled");
  const late = (i: number) => {
    const b = before[i], a = after[i];
    return b.hit ? (a.hit ? 0 : 1) : a.hit ? -1 : b.win === a.win ? 0 : 1;
  };
  return KINDS.map((kind) => ({ kind, at: before.map((_, i) => i).filter((i) => kindOf(before[i]) === kind).sort((x, y) => late(x) - late(y) || x - y) }));
}

/** What is on a board, one and many, so that a page can say "sixteen films". */
const THINGS: Record<string, [one: string, many: string]> = {
  food: ["food", "foods"], movies: ["film", "films"], countries: ["country", "countries"], fairy_tales: ["fairy tale", "fairy tales"], musicals: ["musical", "musicals"], animals: ["animal", "animals"],
  astronomy: ["astronomy word", "astronomy words"], elements: ["element", "elements"], instruments: ["instrument", "instruments"], landmarks: ["landmark", "landmarks"], sports: ["sport", "sports"],
};
export const thing = (topic: string): string => THINGS[topic]?.[0] ?? "answer";
export const things = (topic: string): string => THINGS[topic]?.[1] ?? "answers";

/** What was done to the model: the heads, whether their outputs were doubled or zeroed, and both together. */
export interface Change { heads: string; done: "doubled" | "zeroed" | "changed" }
export function changeOf(arm: string): Change {
  if (arm.startsWith("ctrl_")) return { heads: `the eight heads of control group ${Number(arm.slice(-2))}`, done: "doubled" };
  const known: Record<string, Change> = {
    doubled: { heads: "the eight selected heads", done: "doubled" }, zeroed: { heads: "the eight selected heads", done: "zeroed" },
    E_2x: { heads: "the four earlier heads", done: "doubled" }, L_2x: { heads: "the four later heads", done: "doubled" },
    xor_specific_0x: { heads: "the heads chosen for the card-to-letter operation", done: "zeroed" }, naming_specific_0x: { heads: "the heads chosen for naming", done: "zeroed" }, random_knockout_0x: { heads: "a random group of heads", done: "zeroed" },
  };
  return known[arm] ?? { heads: "some heads", done: "changed" };
}
