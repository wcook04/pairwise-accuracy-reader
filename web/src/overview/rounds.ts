// The rounds that a visitor can play on the first screen, the order they come in, and what is said of each once a word is chosen.
import type { Play } from "../../scripts/overview";
import { percent } from "../chart";

export type Played = Play["rounds"][number];
/** The two rounds that the steps below return to, in their order there: Toy Story, then Carbon. */
export const FIRST = ["original/1-early-0", "new4b/23-late-0"] as const;

/** The two rounds of the steps, then the rest in random order. The order of the clues made two versions of every round, and one of them is played. */
export function deckOf(rounds: readonly Played[], random: () => number = Math.random): Played[] {
  const rest = rounds.filter((r) => !FIRST.includes(r.id as never)).map((r) => [random(), r] as const).sort((a, b) => a[0] - b[0]).map(([, r]) => r);
  const seen = new Set<string>(), once = (r: Played) => { const key = `${r.card} ${[...r.clues].sort().join()}`; return seen.has(key) ? false : !!seen.add(key); };
  return [...FIRST.map((id) => rounds.find((r) => r.id === id)!), ...rest].filter(once);
}

/** A percentage as it stands on the cards. */
export const share = (p: number) => (p < 0.01 ? "less than 1%" : p > 0.995 ? "more than 99%" : percent(p, 0));
/** The same percentages in a sentence, with more digits only where they would read alike. */
export function apart(...ps: number[]): string[] {
  const plain = ps.map(share); if (new Set(plain).size === plain.length) return plain;
  for (const digits of [0, 1, 2, 3]) { const said = ps.map((p) => percent(p, digits)); if (new Set(said).size === said.length && ps.every((p) => p === 0 || +p.toFixed(digits + 2) > 0)) return said; }
  return ps.map((p) => percent(p, 3));
}
const times = (x: number) => (x < 10 ? x.toFixed(1) : Math.round(x).toLocaleString("en-GB"));

/** What pairwise accuracy makes of the round, and what doubling the eight heads did to the guess. */
export function verdict(r: Played, names: readonly string[]): [string, string] {
  const [p, q] = r.p, [g, h] = r.guess, T = names[r.target], R = names[r.rival], G = names[g], H = names[h], win = p[r.target] > p[r.rival], hit = g === r.target;
  const [a, b] = apart(p[r.target], p[r.rival]), tiny = Math.max(p[r.target], p[r.rival]) < 0.01;
  const gave = tiny ? `The model gave each of them less than 1%, and ${win ? T : R} the higher probability of the two` : `The model gave ${T} ${a} and ${R} ${b}`;
  const pair = `This score compares ${T} with one other word, called its rival: ${R}. ${gave}, so the score counts this round as ${win ? "correct" : "wrong"}${win && !hit ? `, although the model’s guess is ${G}` : ""}.`;
  if (g === h) return [pair, `The guess is still ${H}. Its probability ${share(p[h]) === share(q[h]) ? `was ${share(p[h])} before the change and after it` : `went from ${share(p[h])} to ${share(q[h])}`}.`];
  const [was, now] = apart(p[h], q[h]), more = `The probability of ${H} rose from ${was} to ${now}, so the guess changed from ${G} to ${H}`;
  if (h === r.target) return [pair, `${more} and became correct.`];
  if (!hit) return [pair, `${more}. Both guesses are wrong.`];
  const [x, y] = [p, q].map((z) => z[r.target] / z[r.rival]);
  return [pair, `${more} and became wrong.${y > x ? ` But ${T} became ${times(y)} times as probable as ${R}, up from ${times(x)} times.` : ""}`];
}
