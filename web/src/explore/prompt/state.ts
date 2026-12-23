// What is chosen on the page about one prompt, read from the address.
import { useRun } from "../../study/load";
import { rowsOf, softmax, type RunId } from "../../study/score";
import { MODEL } from "../../words";
import type { ViewProps } from "../views";
import { changeOf, things, twinOf } from "./calc";

export const SETS = ["original", "new4b", "new17b"] as const satisfies readonly RunId[];
export type SetId = (typeof SETS)[number];
export const setOf = (id: string | undefined, or: SetId): SetId => SETS.find((x) => x === id) ?? or;

export function usePrompt({ q, set }: ViewProps) {
  const id = setOf(q.set, "original");
  const run = useRun(id);
  const arm = q.arm && run.arms[q.arm] ? q.arm : "unedited";
  const at = Math.max(0, run.prompts.findIndex((p) => p.id === (q.p ?? "1-early-0")));
  const plain = rowsOf(run, "unedited"), rows = rowsOf(run, arm);
  const prompt = run.prompts[at], row = rows[at], before = plain[at];
  const { twin, differs } = twinOf(run, prompt);
  const p = softmax(row.z), p0 = softmax(before.z);
  const edited = arm !== "unedited";
  /** The best answer other than the correct one: what the correct one has to beat to be the first choice. */
  const other = row.hit ? row.z.reduce((b, x, i) => (i !== row.ti && (b < 0 || x > row.z[b]) ? i : b), -1) : row.top;
  const go = (next: string) => set({ p: next === "1-early-0" ? undefined : next });
  return {
    id, run, arm, at, plain, rows, prompt, row, before, twin, differs, p, p0, edited, other, go, set,
    model: MODEL[id].replace("-", "‑"), change: changeOf(arm), many: things(prompt.topic),
    choose: (i: number) => go(run.prompts[i].id),
    setArm: (a: string) => set({ arm: a === "unedited" ? undefined : a }),
    setRun: (s: SetId) => set({ set: s === "original" ? undefined : s, p: undefined, arm: q.arm === "doubled" || q.arm === "zeroed" ? q.arm : undefined }),
  };
}
export type State = ReturnType<typeof usePrompt>;
