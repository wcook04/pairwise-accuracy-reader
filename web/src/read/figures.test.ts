import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { DocId } from "../router";
import { FIGURES } from "../words";
import { BESIDE, besideAll } from "./figures";
import { find, placesOf, type Text } from "./text";

const read = <T,>(file: string): T => JSON.parse(readFileSync(new URL(`../../public/data/${file}`, import.meta.url), "utf8")) as T;
const texts = (["paper", "supplement"] as DocId[]).map((d) => read<Text>(`text-${d}.json`));
type Run = { prompts: { id: string; topic: string; pair: number; order: string }[]; arms: Record<string, unknown> };
const runs: Record<string, Run> = { original: read("run-original.json"), new4b: read("run-new4b.json"), new17b: read("run-new17b.json") };

describe("the figure beside each passage", () => {
  it.each(texts)("names only passages, prompts, arms and boards that exist ($doc)", (text) => {
    const places = placesOf(text);
    for (const [id, b] of Object.entries(BESIDE[text.doc])) {
      expect(places.has(id), id).toBe(true);
      if (!b) continue;
      const [figure, q] = b;
      expect(FIGURES).toContain(figure);
      const run = runs[(figure === "groups" ? q.m : q.set) ?? "original"];
      if (q.p) expect(run.prompts.some((p) => p.id === q.p), `${id} ${q.p}`).toBe(true);
      if (q.pair) expect(run.prompts.some((p) => `${p.pair}-${p.order}` === q.pair), `${id} ${q.pair}`).toBe(true);
      if (q.omit) expect(run.prompts.some((p) => p.topic === q.omit), `${id} ${q.omit}`).toBe(true);
      if (q.g) expect(Object.keys(run.arms)).toContain(q.g);
      if (q.arm && figure !== "bets") expect(Object.keys(run.arms)).toContain(q.arm);
    }
    expect(besideAll(text).size).toBe(places.size);
  });
  it("shows Pluto as the first choice where the paper names it", () => {
    const run = read<{ prompts: { id: string; names: string[]; target: string }[]; arms: Record<string, number[][]> }>("run-new4b.json");
    const at = run.prompts.findIndex((p) => p.id === "2-late-0"), z = run.arms.doubled[at], p = run.prompts[at];
    expect([p.target, p.names[z.indexOf(Math.max(...z))]]).toEqual(["Comet", "Pluto"]);
  });
});

describe("the texts", () => {
  it.each(texts)("have links that lead somewhere ($doc)", (text) => {
    for (const s of text.sections) for (const p of s.passages) for (const [, doc, id] of p.html.matchAll(/href="#\/(paper|supplement)(?:\/([^"]+))?"/g))
      if (id) expect(find(texts.find((t) => t.doc === doc)!, decodeURIComponent(id)), `${p.id} to ${doc}/${id}`).toBeTruthy();
  });
});
