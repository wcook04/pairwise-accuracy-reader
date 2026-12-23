import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FIGURES } from "../words";
import { claimFor, docOf, statedBy, type Claims } from "./claims";

const read = (file: string) => JSON.parse(readFileSync(new URL(`../../public/data/${file}`, import.meta.url), "utf8"));
const { main, claims, links }: Claims = read("claims.json");
const text = new Map<string, string>();
const order: Record<string, string[]> = {};
for (const doc of ["paper", "supplement"]) {
  const passages = read(`text-${doc}.json`).sections.flatMap((s: { passages: { id: string; html: string }[] }) => s.passages);
  order[doc] = passages.map((p: { id: string }) => p.id);
  for (const p of passages) if (!p.id.startsWith("ref")) text.set(p.id, p.html.replace(/<annotation.*?<\/annotation>/gs, " ").replace(/<[^>]+>/g, " "));
}
const byId = new Map(claims.map((c) => [c.id, c]));

// Numbers as digits, whether the text writes them in figures or in words. "One" and "two" are too common to be results.
const WORDS: Record<string, number> = { three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteenth: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20 };
const plain = (s: string) => s.replace(/Qwen3-\d(\.\d)?B/g, " ").replace(/−/g, "-").replace(/(\d)\s+(?=[.%])/g, "$1");
const numbers = (s: string): string[] => [
  ...(plain(s).match(/\d+(?:\.\d+)?/g) ?? []),
  ...(s.toLowerCase().match(/[a-z]+/g) ?? []).filter((w) => w in WORDS).map((w) => String(WORDS[w])),
];

describe("claims", () => {
  it("has unique ids, names of at most five words and known figures", () => {
    expect(byId.size).toBe(claims.length);
    for (const c of claims) {
      expect(c.name.split(/\s+/).length, c.name).toBeLessThanOrEqual(5);
      expect(FIGURES, c.id).toContain(c.figure);
    }
  });
  it("takes every claim and link from a passage that exists", () => {
    for (const c of claims) for (const p of c.passages) expect(text.has(p), `${c.id}: ${p}`).toBe(true);
    for (const l of links) expect(text.has(l.at), `${l.from} to ${l.to}: ${l.at}`).toBe(true);
  });
  it("links two claims that exist, once", () => {
    for (const l of links) expect([byId.has(l.from), byId.has(l.to), l.from !== l.to], `${l.from} to ${l.to}`).toEqual([true, true, true]);
    expect(new Set(links.map((l) => [l.from, l.to].sort().join())).size).toBe(links.length);
  });
  it("reaches every claim from the main finding", () => {
    const seen = new Set([main]);
    for (const id of seen) for (const l of links) {
      if (l.from === id) seen.add(l.to);
      if (l.to === id) seen.add(l.from);
    }
    expect(claims.filter((c) => !seen.has(c.id)).map((c) => c.id)).toEqual([]);
  });
  it("gives only numbers that a cited passage has", () => {
    const missing = claims.flatMap((c) => {
      const cited = new Set(c.passages.flatMap((p) => numbers(text.get(p)!)));
      return numbers(`${c.name}. ${c.says}`).filter((n) => !cited.has(n)).map((n) => `${c.id}: ${n}`);
    });
    expect(missing).toEqual([]);
  });
  it("gives only numbers in a reason that the claims it joins or its passage have", () => {
    const missing = links.flatMap((l) => {
      const known = new Set([l.at, ...byId.get(l.from)!.passages, ...byId.get(l.to)!.passages].flatMap((p) => numbers(text.get(p)!)));
      return numbers(l.why).filter((n) => !known.has(n)).map((n) => `${l.from} to ${l.to}: ${n}`);
    });
    expect(missing).toEqual([]);
  });
  it("says who acts: the study, never we", () => {
    for (const words of [...claims.flatMap((c) => [c.name, c.says]), ...links.map((l) => l.why)]) expect(words).not.toMatch(/\b(we|our|ours|us)\b/i);
  });
  it("shows a claim again when its passage is lit", () => {
    for (const c of claims) expect(statedBy(claims, c.passages[0])?.id).toBe(c.id);
  });
  it("shows the nearest claim before a passage that states none", () => {
    expect(claimFor({ claims }, order.paper, "ref.3")).toMatchObject({ claim: { id: "advice" }, from: "7.7", own: false });
    expect(claimFor({ claims }, order.paper)).toMatchObject({ claim: { id: "question" }, own: true });
    for (const doc of ["paper", "supplement"]) for (const p of order[doc]) expect(docOf(claimFor({ claims }, order[doc], p).from)).toBe(doc);
  });
});
