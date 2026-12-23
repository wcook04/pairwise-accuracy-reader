// The study's 96 rounds on the first screen: the one that the visitor plays, where each stands on the chart, and what is said of it.
import type { Play } from "../../scripts/overview";
import { percent } from "../chart";

export type Played = Play["rounds"][number];
/** The round that the visitor plays. The change to the model made its guess wrong. */
export const PLAYED = "new4b/23-late-0";

/** How many times as probable the secret word is as its rival, as a power of ten. */
export const ratio = (r: Played, k: 0 | 1) => Math.log10(r.p[k][r.target] / r.p[k][r.rival]);
/** The same number in a typical round: the geometric mean. */
export const typical = (rounds: readonly Played[], k: 0 | 1) => 10 ** (rounds.reduce((s, r) => s + ratio(r, k), 0) / rounds.length);
/** Heights for dots at these places along a line, so that none lies on another and each is as near to the line as it can be. */
export function swarm(xs: readonly number[], gap: number): number[] {
  const ys: number[] = [], done: number[] = [];
  for (const i of [...xs.keys()].sort((a, b) => xs[a] - xs[b])) {
    const near = done.filter((j) => xs[i] - xs[j] < gap), clear = (y: number) => near.every((j) => Math.hypot(xs[i] - xs[j], y - ys[j]) >= gap - 1e-6);
    const tries = [0, ...near.flatMap((j) => { const up = Math.sqrt(gap ** 2 - (xs[i] - xs[j]) ** 2); return [ys[j] + up, ys[j] - up]; })];
    ys[i] = tries.filter(clear).sort((a, b) => Math.abs(a) - Math.abs(b) || a - b)[0]; done.push(i);
  }
  return ys;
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
