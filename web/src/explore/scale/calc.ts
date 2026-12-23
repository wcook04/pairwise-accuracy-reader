// Arithmetic on the measured scores: all sixteen multiplied by one number, and one answer's score moved on its own.
import { fitTemperature, hitsOf, marginOf, matchedLoss, randomLoss, rowOf, rowsOf, type Row, type Run } from "../../study/score";

/** The highest answer that is neither the correct one nor its rival. */
export const thirdOf = (r: Row): number => r.z.reduce((b, x, i) => (i !== r.ti && i !== r.ri && (b < 0 || x > r.z[b]) ? i : b), -1);

/** One prompt's scores after `up` is added to its third answer and all sixteen are multiplied by `a`. */
export function changedRow(r: Row, a: number, up: number): Row {
  const third = thirdOf(r);
  return rowOf(r.prompt, r.z.map((x, i) => a * (i === third ? x + up : x)));
}
export interface All { lead: number; hits: number; n: number; kept: number }
/** The same done to every prompt of the run: the mean pairwise margin, and the first choices that are correct. */
export function allOf(run: Run, arm: string, a: number, up: number): All {
  const from = rowsOf(run, arm), rows = from.map((r) => changedRow(r, a, up));
  return { lead: marginOf(rows), hits: hitsOf(rows), n: rows.length, kept: rows.filter((r, i) => r.top === from[i].top).length };
}

export interface Curves { fit: number; low: number; matched: [number, number][]; random: [number, number][] }
const kept = new WeakMap<Row[], Curves>();
/** Log loss at each inverse temperature, for the targets as they are and for targets swapped at random within pairs. */
export function curvesOf(rows: Row[]): Curves {
  let out = kept.get(rows);
  if (!out) {
    const fit = fitTemperature(rows), at = Array.from({ length: 60 }, (_, i) => 0.05 * (i + 1));
    kept.set(rows, (out = { fit, low: matchedLoss(rows, fit), matched: at.map((a) => [a, matchedLoss(rows, a)]), random: at.map((a) => [a, randomLoss(rows, a)]) }));
  }
  return out;
}
