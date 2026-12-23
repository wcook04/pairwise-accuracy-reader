// The settings of Figure 3 and what each one gives, from the second run of the 48 prompts (`rerun`).
// A setting is the multiplier on the four earlier heads, the one on the four later heads, and the run the later
// heads' outputs are taken from. `from` is the earlier heads' multiplier in that second run.
import type { Query } from "../../router";
import type { Heads } from "../../study/load";
import { hitsOf, marginOf, rowsOf, type Row, type Run } from "../../study/score";

export type Gain = 1 | 2;
export interface Setting { early: Gain; late: Gain; from?: Gain }

const gain = (x: string | undefined): Gain | undefined => (x === "2" ? 2 : x === "1" ? 1 : undefined);
/** With nothing in the address all eight heads are doubled. An address that names one part leaves the other at 1. */
export const settingOf = (q: Query): Setting => {
  const early = gain(q.early), late = gain(q.late), from = gain(q.from);
  return early || late || from ? { early: early ?? 1, late: late ?? 1, from } : { early: 2, late: 2, from };
};
export const queryOf = ({ early, late, from }: Setting): Query => {
  const plain = early === 2 && late === 2 && !from, none = early === 1 && late === 1 && !from;
  return { early: plain ? undefined : early === 2 ? "2" : none ? "1" : undefined, late: !plain && late === 2 ? "2" : undefined, from: from && String(from) };
};

/** The later heads' outputs differ from their own only when the second run has the other setting. */
export const copies = (s: Setting): boolean => s.from !== undefined && s.from !== s.early;
const OWN = [["unedited", "01_L_2x"], ["10_E_2x", "doubled"]] as const;
export function armOf(s: Setting): string {
  if (!copies(s)) return OWN[s.early - 1][s.late - 1];
  return `${s.early - 1}${s.late - 1}_clamp_L_to_${s.from! - 1}${s.late - 1}`;
}
export const nameOf = (s: Setting): string => {
  const own = s.early === 2 ? (s.late === 2 ? "All eight" : "Earlier four") : s.late === 2 ? "Later four" : "None";
  return copies(s) ? `${own}, copied` : own;
};

export interface Measured { setting: Setting; arm: string; name: string; D: number; hits: number; rows: Row[] }
export function measure(run: Run, setting: Setting): Measured {
  const arm = armOf(setting), rows = rowsOf(run, arm);
  return { setting, arm, name: nameOf(setting), D: marginOf(rows), hits: hitsOf(rows), rows };
}
/** The eight settings that were measured, from the largest margin to the smallest. */
export function allSettings(run: Run): Measured[] {
  const gains: Gain[] = [1, 2];
  return gains.flatMap((early) => gains.flatMap((late) => [undefined, (3 - early) as Gain].map((from) => measure(run, { early, late, from })))).sort((a, b) => b.D - a.D);
}

/** The prompts whose first choice is not the same in every setting, by their place in the run. */
export function changing(all: readonly Measured[]): number[] {
  return all[0].rows.flatMap((r, i) => (all.some((m) => m.rows[i].top !== r.top) ? [i] : []));
}

export interface Head {
  id: string;
  group: "early" | "late";
  /** The change in D, in nats, when this head alone is zeroed or doubled. */
  zeroed: number;
  doubled: number;
  /** What it adds by itself to the target's logit, less what it adds to the rival's. */
  direct: number;
  /** The share of its attention, at the last token of the prompt, that falls on the clues. */
  clues: number;
}
export function headsOf(run: Run, heads: Heads): Head[] {
  const base = marginOf(rowsOf(run, "unedited"));
  return (["early", "late"] as const).flatMap((group) => heads.new4b[group].map((id) => {
    const a = heads.anatomy.find((r) => r.kind === "clue_head" && r.key === id)!;
    return {
      id, group,
      zeroed: marginOf(rowsOf(run, `${id}_0x`)) - base,
      doubled: marginOf(rowsOf(run, `${id}_2x`)) - base,
      direct: Number(a.val3),
      clues: Number(a.attn3) + Number(a.attn4),
    };
  }));
}
