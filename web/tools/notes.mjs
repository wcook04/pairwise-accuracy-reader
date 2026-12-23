// Checks a draft of explanations by the rules of src/read/plain.test.ts and prints what is wrong with each.
//   node tools/notes.mjs <draft.json>      { "paper:2.7": { "note": "…", "terms": [], "sources": { "23.4": "where it is from" } } }
import { readFileSync } from "node:fs";
import { blocksOf, heavyIn, resultsOf, wrongIn } from "../src/read/note.ts";
const read = (f) => JSON.parse(readFileSync(new URL(`../public/data/${f}`, import.meta.url), "utf8"));
const draft = JSON.parse(readFileSync(process.argv[2], "utf8")), terms = new Set(read("glossary.json").map((e) => e.id));
const numbers = (t) => (t.replaceAll("−", "-").match(/(?<![\d.\w)])-?\d+(?:,\d{3})*(?:\.\d+)?|\d+(?:,\d{3})*(?:\.\d+)?/g) ?? []).map((n) => n.replaceAll(",", ""));
const words = (h) => h.replace(/<span class="mx[^"]*" data-tex="([^"]*)"/g, (all, tex) => ` ${tex} ${all}`).replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/g, " ");
const passages = ["paper", "supplement"].flatMap((doc) => read(`text-${doc}.json`).sections.flatMap((s) => s.passages.map((p) => ({ key: `${doc}:${p.id}`, ...p }))));
const printed = new Set(passages.filter((p) => p.kind !== "ref" && p.kind !== "links").flatMap((p) => numbers(words(p.html))));
let bad = 0;
for (const [key, { note, terms: own = [], sources = {} }] of Object.entries(draft)) {
  const known = new Set([...Object.keys(sources), ...resultsOf(note).flatMap(numbers)]), out = [...heavyIn(note), ...blocksOf(note).flatMap((b) => (b.kind === "sums" ? b.lines : [])).flatMap(wrongIn)];
  if (!passages.some((p) => p.key === key)) out.push("no such passage");
  for (const t of own) if (!terms.has(t)) out.push(`not in the glossary: ${t}`);
  for (const n of numbers(note)) if (!known.has(n) && !printed.has(n) && !(!n.startsWith("-") && printed.has(`-${n}`))) out.push(`${n} is not printed in the paper, is no result and has no source`);
  for (const n of Object.keys(sources)) if (!numbers(note).includes(n)) out.push(`source for ${n}, which the note does not print`);
  if (/\b(?:we|our|ours|us|ourselves)\b/i.test(note)) out.push("says “we”");
  const word = note.match(/—|\brests? on\b|\bleaves? out\b|\bsilent|\breveal|\bcrucial|\bkey insight|, not (?:a|the|an) /i); if (word) out.push(`banned: ${word[0]}`);
  if (/<(?!\/?(?:i|sub|sup)>)/.test(note)) out.push("a tag that is not i, sub or sup");
  for (const o of new Set(out)) { bad++; console.log(key, "|", o); }
}
console.log(`${Object.keys(draft).length} notes, ${bad} faults`);
