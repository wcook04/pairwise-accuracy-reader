// The glossary against the paper: its passages exist, its sources say where, its numbers are the paper's, and its terms come in order.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { fitTemperature, rowsOf, softmax, totalsOf, ordersOf, pairsOf, type Run } from "../study/score";

interface Entry {
  id: string; term: string; also: string[]; plain: string; example: string; here: string; passages: string[]; figure: string | null;
  sources: { cite: string; url: string; where: string; says: string }[];
}
const read = (file: string) => readFileSync(new URL(`../../public/data/${file}`, import.meta.url), "utf8");
const terms = JSON.parse(read("glossary.json")) as Entry[];
const known = new Set(readFileSync(new URL("../../../tools/passages.txt", import.meta.url), "utf8").trim().split("\n").map((line) => line.split("\t").slice(0, 2).join(":")));

/** The words of every passage, without its markup. */
const words = new Map<string, string>();
for (const doc of ["paper", "supplement"]) {
  const text = JSON.parse(read(`text-${doc}.json`)) as { sections: { passages: { id: string; html?: string }[] }[] };
  for (const { passages } of text.sections) for (const p of passages) words.set(`${doc}:${p.id}`, plainText(p.html ?? ""));
}
function plainText(html: string): string {
  return html.replace(/<annotation[\s\S]*?<\/annotation>/g, " ").replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/g, " ");
}

const NUMBER: Record<string, string> = Object.fromEntries(
  "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(" ").map((w, i) => [w, String(i)]),
);
/** Every number in a text, in figures or in words, without its sign. Powers of ten written with raised figures are left to the reader's eye. */
const numbers = (text: string): string[] =>
  [...text.toLowerCase().replace(/10[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, " ").replace(/(\d),(?=\d{3}\b)/g, "$1").replace(/qwen3/g, "qwen")
    .matchAll(/\d+(?:\.\d+)?|\b[a-z]+\b/g)].map(([x]) => NUMBER[x] ?? x).filter((x) => /^\d/.test(x));
/** "One" is usually no number ("one of the sixteen"), so only the figure 1 is checked. */
const claimed = (text: string) => numbers(text.replace(/\bone\b/gi, " "));

const original = JSON.parse(read("run-original.json")) as Run;
const big = JSON.parse(read("run-new4b.json")) as Run;
const cowboy = (arm: string) => rowsOf(original, arm).find((r) => r.prompt.id === "1-early-0")!;
const chance = (arm: string, name: string) => { const r = cowboy(arm); return softmax(r.z)[r.prompt.names.indexOf(name)]; };
const hits = (run: Run, arm: string) => totalsOf(pairsOf(run.prompts).map((p) => ordersOf(rowsOf(run, arm), p)));
const heads = JSON.parse(read("heads.json")) as { new4b: { early: string[]; late: string[] } };

/** Numbers that no cited passage prints: each is calculated here from the measured scores. */
const COMPUTED: Record<string, Record<string, () => string>> = {
  "log-probability": {
    "1.08": () => (-cowboy("unedited").z[cowboy("unedited").prompt.names.indexOf("Titanic")]).toFixed(2),
    "1.45": () => (-cowboy("unedited").z[cowboy("unedited").ti]).toFixed(2),
  },
  "probability-over-sixteen": {
    "23.4": () => (100 * chance("unedited", "Toy Story")).toFixed(1),
    "75.2": () => (100 * chance("doubled", "Toy Story")).toFixed(1),
  },
  "log-odds": {
    "23.4": () => (100 * chance("unedited", "Toy Story")).toFixed(1),
    "8.6": () => (100 * chance("unedited", "Finding Nemo")).toFixed(1),
    "1.00": () => Math.log(chance("unedited", "Toy Story") / chance("unedited", "Finding Nemo")).toFixed(2),
  },
  "pairwise-margin": { "1.00": () => cowboy("unedited").margin.toFixed(2), "3.13": () => cowboy("doubled").margin.toFixed(2) },
  "log-loss": {
    "23.4": () => (100 * chance("unedited", "Toy Story")).toFixed(1),
    "75.2": () => (100 * chance("doubled", "Toy Story")).toFixed(1),
    "1.45": () => (-Math.log(chance("unedited", "Toy Story"))).toFixed(2),
    "0.29": () => (-Math.log(chance("doubled", "Toy Story"))).toFixed(2),
  },
  "inverse-temperature": {
    "0.38": () => fitTemperature(rowsOf(big, "unedited")).toFixed(2),
    "0.34": () => fitTemperature(rowsOf(big, "doubled")).toFixed(2),
  },
  // The name of a head is its layer, a point, and its number in that layer: 21.19.
  "attention-head": { "21": () => heads.new4b.early[0].split(".")[0], "19": () => heads.new4b.early[0].split(".")[1] },
  // (38 + 5) / 2 = 21.5
  "random-assignment": { "21.5": () => String(hits(original, "doubled").random) },
  // (33 - 4) / 2 = 14.5 and (38 - 5) / 2 = 16.5, which differ by 2
  "matching-benefit": { "14.5": () => String(hits(original, "unedited").benefit), "16.5": () => String(hits(original, "doubled").benefit) },
};

describe("glossary", () => {
  it("has about forty or fifty terms with different ids", () => {
    expect(terms.length).toBeGreaterThanOrEqual(40);
    expect(new Set(terms.map((t) => t.id)).size).toBe(terms.length);
  });

  it.each(terms.map((t) => [t.id, t] as const))("%s: passages, figure and sources", (_, t) => {
    expect(t.passages.length).toBeGreaterThan(0);
    expect(t.passages.filter((p) => !known.has(p))).toEqual([]);
    expect([null, "prompt", "groups", "heads", "swap", "scale", "bets"]).toContain(t.figure);
    expect(t.sources.length).toBeGreaterThan(0);
    for (const s of t.sources) {
      expect(s.url).toMatch(/^https:\/\//);
      for (const x of [s.cite, s.where, s.says]) expect(x.trim()).not.toBe("");
    }
  });

  it.each(terms.map((t) => [t.id, t] as const))("%s: the example's numbers", (_, t) => {
    const printed = new Set(t.passages.flatMap((p) => numbers(words.get(p) ?? "")));
    const computed = COMPUTED[t.id] ?? {};
    for (const [said, value] of Object.entries(computed)) {
      expect(numbers(t.example)).toContain(said);
      expect(value()).toBe(said);
    }
    expect(claimed(t.example).filter((n) => !printed.has(n) && !(n in computed))).toEqual([]);
  });

  it("names the four later heads as the data does", () => {
    const t = terms.find((x) => x.id === "head-output")!;
    for (const head of heads.new4b.late) expect(t.example).toContain(head);
  });

  it("explains each term before another definition uses it", () => {
    // Words of a term that a definition may not use before the term's own entry. The rest use the term's name.
    const forms: Record<string, RegExp> = {
      layer: /\blayers?\b/i, "attention-head": /\bheads?\b/i, nat: /\bnats?\b/i, board: /\bboards?\b/i,
      "rank-and-tie": /\branks?\b|\btied?\b/i, target: /\btargets?\b/i, rival: /\brivals?\b/i, "correction-new-error": /\bcorrections?\b|\bnew errors?\b/i,
      "head-output": /output of a head|head’s output/i, "scaling-doubling": /\bdoubl(?:e|es|ed|ing)\b/i, ablation: /\bablat|\bzeroing\b/i,
      "discovery-validation": /\bdiscovery\b|\bvalidation\b/i, "matched-swapped-targets": /\bmatched targets?\b|\bswapped targets?\b/i,
      "control-group": /\bcontrol groups?\b/i, "probability-over-sixteen": /\bsoftmax\b|\bnormalis/i, "log-odds": /\blog odds\b/i,
      "both-correct": /\bboth correct\b/i, "assignment-bounds": /\b(?:upper|lower) bounds?\b/i, "rank-disagreement": /\bdisagreements?\b/i,
      "output-projection-readout": /\blogit lens\b/i,
    };
    const early: string[] = [];
    terms.forEach((t, i) => terms.slice(i + 1).forEach((later) => {
      const form = forms[later.id] ?? new RegExp(`\\b${later.term.replace(/[()]/g, "\\$&")}`, "i");
      if (form.test(t.plain)) early.push(`${t.id} uses ${later.id}`);
    }));
    expect(early).toEqual([]);
  });

  it("keeps to the writing rules", () => {
    for (const t of terms) {
      const all = [t.plain, t.example, t.here, ...t.sources.map((s) => s.says)].join(" ");
      expect(all, t.id).not.toMatch(/—|\brests on\b|\bleaves out\b|\bsilent\b|\breveals?\b|\bcrucial\b|\bkey insight\b|\bnormaliz|\bfavor/i);
      // A reader of the site cannot tell who "we" is, so the words are "the study" or "this paper".
      expect([t.term, ...t.also, all].join(" "), t.id).not.toMatch(/\b(?:we|our|ours|us)\b/i);
      expect(t.plain.split(/[.?](?= |$)/).filter((s) => s.trim()).length, t.id).toBeLessThanOrEqual(3);
    }
  });
});
