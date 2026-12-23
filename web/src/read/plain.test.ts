// The explanations beside the passages (public/data/plain.json): one for every passage, and no number that the paper does not print.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

type Passage = { id: string; kind: string; html: string };
type Doc = { doc: string; sections: { passages: Passage[] }[] };
const load = <T,>(file: string): T => JSON.parse(readFileSync(new URL(`../../public/data/${file}`, import.meta.url), "utf8")) as T;

const plain = load<Record<string, { note: string; terms: string[] }>>("plain.json");
const glossary = new Set(load<{ id: string }[]>("glossary.json").map((e) => e.id));
const passages = (["paper", "supplement"] as const).flatMap((doc) =>
  load<Doc>(`text-${doc}.json`).sections.flatMap((s) => s.passages.map((p) => ({ key: `${doc}:${p.id}`, ...p }))));
const EXPLAINED = new Set(["text", "equation", "table", "figure", "abstract"]);
const required = passages.filter((p) => EXPLAINED.has(p.kind));

/** The numbers in a text. A minus sign, a decimal point and a thousands comma belong to a number, and a plus sign is dropped. */
const numbers = (text: string): string[] =>
  (text.replaceAll("−", "-").match(/(?<![\d.\w)])-?\d+(?:,\d{3})*(?:\.\d+)?|\d+(?:,\d{3})*(?:\.\d+)?/g) ?? []).map((n) => n.replaceAll(",", ""));
/** The words of a passage. The TeX of each formula is added, and table cells stay apart. */
const words = (html: string): string =>
  html.replace(/<span class="mx[^"]*" data-tex="([^"]*)"/g, (all, tex: string) => ` ${tex} ${all}`).replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/g, " ");

const own = new Map(passages.map((p) => [p.key, new Set(numbers(words(p.html)))]));
const printed = new Set(passages.filter((p) => p.kind !== "ref" && p.kind !== "links").flatMap((p) => [...own.get(p.key)!]));

/** Numbers that the notes work out or take from a figure’s drawing. Each has its source. */
const ALLOWED: Record<string, string[]> = {
  "paper:1.2": ["23.4", "75.2"], // printed in the drawing of Figure 1: Toy Story, before and after
  "paper:2.7": ["2.72"], // e^1 = 2.718…
  "paper:4.4": ["30", "26.5", "-3.5"], // (46 + 14)/2 = 30, (44 + 9)/2 = 26.5, 26.5 − 30 = −3.5
  "paper:5.5": ["0.163"], // 0.017 + 0.146 = 0.163 = 0.326/2
  "paper:6.3": ["0.18", "0.46"], // Cake’s 18 tickets of 100; Pizza loses on 100 − 54 = 46 of 100
  "paper:6.5": ["1.55"], // Fish under both rules: (0.08 + 3.02)/2 = 1.55
  "paper:7.4": ["0.260", "0.370"], // 2.691 − 2.431 = 0.260; the gain 0.37042 of passage 6.6, rounded
  "supplement:S2.4": ["4096"], // 2^12
  "supplement:S6.4": ["16777216"], // 2^24
  "supplement:S7.1": ["768"], // 48 × 16
  "supplement:S7.3": ["-0.141", "0.277", "-0.111"], // drawing of Figure S2: 0.166 − 0.307, 0.794 − 0.517, 0.166 − 0.277
  "supplement:S9.6": ["33.18"], // the head in block 33, number 18, written layer.head
  "supplement:S9.8": ["0.18"], // 18 tickets of 100
  "supplement:S9.10": ["0.3704"], // 53.34/144
};

/** A note may hold <i>, <sub> and <sup>, without attributes. Each is closed in its own paragraph, in the right order. */
const wellFormed = (note: string): boolean =>
  note.split("\n\n").every((paragraph) => {
    const open: string[] = [];
    for (const [, close, name] of paragraph.matchAll(/<(\/?)(i|sub|sup)>/g)) {
      if (!close) open.push(name!);
      else if (open.pop() !== name) return false;
    }
    return open.length === 0 && !/[<>]/.test(paragraph.replace(/<\/?(?:i|sub|sup)>/g, ""));
  });

describe("plain.json", () => {
  it("explains every passage of text, every equation, table and figure", () => {
    expect(required.map((p) => p.key).filter((key) => !plain[key]?.note.trim())).toEqual([]);
  });
  it("has no note for a passage that does not exist or needs none", () => {
    const keys = new Set(required.map((p) => p.key));
    expect(Object.keys(plain).filter((key) => !keys.has(key))).toEqual([]);
  });
  it("names only terms of the glossary", () => {
    expect(Object.entries(plain).flatMap(([key, { terms }]) => terms.filter((t) => !glossary.has(t)).map((t) => `${key} ${t}`))).toEqual([]);
  });
  it("prints only numbers of the paper, or numbers whose sum is given above", () => {
    const strange = Object.entries(plain).flatMap(([key, { note }]) => {
      const allowed = new Set(ALLOWED[key] ?? []);
      // A note may write a fall of −0.913 as “fell by 0.913”, so the sign is compared only when the note prints a minus.
      const known = (n: string) => allowed.has(n) || printed.has(n) || (!n.startsWith("-") && printed.has(`-${n}`));
      return numbers(note).filter((n) => !known(n)).map((n) => `${key} ${n}`);
    });
    expect(strange).toEqual([]);
  });
  it("lists no allowed number that its note does not use", () => {
    expect(Object.entries(ALLOWED).flatMap(([key, list]) => list.filter((n) => !numbers(plain[key]?.note ?? "").includes(n)).map((n) => `${key} ${n}`))).toEqual([]);
  });
  it("uses no tag but <i>, <sub> and <sup>, and closes each one", () => {
    expect(Object.entries(plain).filter(([, { note }]) => !wellFormed(note)).map(([key]) => key)).toEqual([]);
  });
  it("finds a wrong tag, an unclosed tag and tags closed in the wrong order", () => {
    expect(wellFormed("<i>s<sub>i</sub></i> and 2<sup>12</sup>")).toBe(true);
    for (const bad of ["<b>x</b>", "<i>x", "x</i>", "<i>s<sub>i</i></sub>", "<i class='a'>x</i>", "a < b"]) expect(wellFormed(bad)).toBe(false);
  });
  it("says “the study”, never “we”", () => {
    expect(Object.entries(plain).filter(([, { note }]) => /\b(?:we|our|ours|us|ourselves)\b/i.test(note)).map(([key]) => key)).toEqual([]);
  });
  it("keeps the writing rules that a program can check", () => {
    const banned = /—|\brests? on\b|\bleaves? out\b|\bsilent|\breveal|\bcrucial|\bkey insight/i;
    expect(Object.entries(plain).filter(([, { note }]) => banned.test(note)).map(([key]) => key)).toEqual([]);
  });
});
