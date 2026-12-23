// The explanations beside the passages (public/data/plain.json): one for every passage, and no number that the paper does not print.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { blocksOf, heavyIn, resultsOf, wrongIn } from "./note";
import sources from "./noteSources.json";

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

/** Numbers that the paper does not print and the note does not work out in a sum: for each its source. */
const SOURCES = sources as Record<string, Record<string, string>>;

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
  it("prints only numbers of the paper, results of its own sums, and numbers with a source", () => {
    const strange = Object.entries(plain).flatMap(([key, { note }]) => {
      const allowed = new Set([...Object.keys(SOURCES[key] ?? {}), ...resultsOf(note).flatMap(numbers)]);
      // A note may write a fall of −0.913 as “fell by 0.913”, so the sign is compared only when the note prints a minus.
      const known = (n: string) => allowed.has(n) || printed.has(n) || (!n.startsWith("-") && printed.has(`-${n}`));
      return numbers(note).filter((n) => !known(n)).map((n) => `${key} ${n}`);
    });
    expect(strange).toEqual([]);
  });
  it("lists no allowed number that its note does not use", () => {
    expect(Object.entries(SOURCES).flatMap(([key, list]) => Object.keys(list).filter((n) => !numbers(plain[key]?.note ?? "").includes(n)).map((n) => `${key} ${n}`))).toEqual([]);
  });
  it("uses no tag but <i>, <sub> and <sup>, and closes each one", () => {
    expect(Object.entries(plain).filter(([, { note }]) => !wellFormed(note)).map(([key]) => key)).toEqual([]);
  });
  it("finds a wrong tag, an unclosed tag and tags closed in the wrong order", () => {
    expect(wellFormed("<i>s<sub>i</sub></i> and 2<sup>12</sup>")).toBe(true);
    for (const bad of ["<b>x</b>", "<i>x", "x</i>", "<i>s<sub>i</i></sub>", "<i class='a'>x</i>", "a < b"]) expect(wellFormed(bad)).toBe(false);
  });
  it("has sums that come out", () => {
    expect(Object.entries(plain).flatMap(([key, { note }]) => blocksOf(note).flatMap((b) => (b.kind === "sums" ? b.lines : [])).flatMap(wrongIn).map((w) => `${key} ${w}`))).toEqual([]);
  });
  it("finds a sum that does not come out", () => {
    for (const good of ["44 + 9 = 53 prompts", "log(23.4% / 8.6%) = 1.00 nat", "(1.00 + 2.13) / 2 = 1.56", "e<sup>1.516</sup> = 4.55 times", "42 / 96 = 43.8%", "44 − 46 = −2"]) expect(wrongIn(good)).toEqual([]);
    for (const bad of ["44 + 9 = 54", "log(23.4% / 8.6%) = 1.10", "42 / 96 = 42.8%", "a + b = 3"]) expect(wrongIn(bad)).not.toEqual([]);
  });
  it("opens with a short statement, and keeps its paragraphs, rows and sentences short", () => {
    expect(Object.entries(plain).flatMap(([key, { note }]) => heavyIn(note).map((w) => `${key} ${w}`))).toEqual([]);
  });
  it("says “the study”, never “we”", () => {
    expect(Object.entries(plain).filter(([, { note }]) => /\b(?:we|our|ours|us|ourselves)\b/i.test(note)).map(([key]) => key)).toEqual([]);
  });
  it("keeps the writing rules that a program can check", () => {
    const banned = /—|\brests? on\b|\bleaves? out\b|\bsilent|\breveal|\bcrucial|\bkey insight/i;
    expect(Object.entries(plain).filter(([, { note }]) => banned.test(note)).map(([key]) => key)).toEqual([]);
  });
});
