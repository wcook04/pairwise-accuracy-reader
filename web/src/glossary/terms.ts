// The glossary as data: public/data/glossary.json, and the marking of its terms in a piece of text.
import { use } from "react";
import { load } from "../study/load";
import type { FigureId } from "../words";

export interface Source { cite: string; url?: string; where?: string; says?: string }
export interface Term { id: string; term: string; also?: string[]; plain: string; example?: string; here?: string; passages?: string[]; figure?: FigureId | null; sources?: Source[] }

/** Entries arrive one by one, so whatever is not a whole entry is passed over. */
export const readTerms = (raw: unknown): Term[] => (Array.isArray(raw) ? raw.filter((t): t is Term => !!t && typeof t.id === "string" && typeof t.term === "string" && typeof t.plain === "string") : []);
let kept: Promise<Term[]> | undefined;
export const loadTerms = () => (kept ??= load<unknown>("glossary.json").then(readTerms, () => []));
export const useTerms = (): Term[] => use(loadTerms());

/** How the paper writes a term where that is not its name in the glossary. */
const WRITTEN: Record<string, string[]> = {
  "top-1-accuracy": ["top-1", "top-1 hit"],
  "correction-new-error": ["correction", "new error"],
  "attention-head": ["head"],
  layer: ["block"],
  "scaling-doubling": ["doubling", "double"],
  ablation: ["ablate", "ablating", "zero one head"],
  "activation-patching": ["patching", "patch", "patches"],
  "control-group": ["control", "layer-matched control", "matched control"],
  "matched-swapped-targets": ["swapped target", "swapping targets", "swap targets"],
  "random-assignment": ["random swap", "assigned at random"],
  "temperature-scaling": ["temperature"],
  "direct-logit-attribution": ["DLA"],
  "blackwell-deficiency": ["deficiency", "deficiencies", "directed deficiency", "Blackwell-dominates"],
  "probability-over-sixteen": ["softmax"],
  "leave-one-board-out": ["LOTO", "omitting one board", "omit one board"],
  "linear-readout": ["linear classifier"],
};
/** The ways a term is written: "Ablation (zeroing)" is also "zeroing" and "zeroed", "Board and roll" is two words. Of its other
    names only those of several words are looked for: "score" or "place" alone usually means something else. */
export function formsOf(t: Term): string[] {
  const out = new Set<string>();
  const bare = (s: string) => s.replace(/\([^)]*\)/g, "").trim();
  const names = [bare(t.term), ...[...t.term.matchAll(/\(([^)]*)\)/g)].map((m) => m[1]), ...(/^\S+ and \S+$/.test(t.term) ? t.term.split(" and ") : []),
    ...(t.also ?? []).map(bare).filter((n) => /\s/.test(n)), ...(WRITTEN[t.id] ?? [])];
  for (const name of names) {
    const word = name.toLowerCase();
    if (word.length < 3) continue;
    out.add(word);
    if (/[a-z]$/.test(word) && !/(s|ing|ed)$/.test(word)) out.add(`${word}s`);
    if (!/[\s-]/.test(word) && /..ing$/.test(word)) out.add(`${word.slice(0, -3)}ed`);
  }
  return [...out];
}

export interface Marker { find: RegExp; id: Map<string, string> }
export function markerOf(terms: readonly Term[]): Marker | null {
  const id = new Map<string, string>();
  for (const t of terms) id.set(t.term.toLowerCase(), t.id);
  for (const t of terms) for (const f of formsOf(t)) if (!id.has(f)) id.set(f, t.id);
  if (!id.size) return null;
  const words = [...id.keys()].sort((a, b) => b.length - a.length).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "[ \u00a0]"));
  return { id, find: new RegExp(`(?<![\\p{L}\\p{N}-])(?:${words.join("|")})(?![\\p{L}\\p{N}-])`, "giu") };
}

const CLOSED = /^<(?:a |code|table|span class="(?:mx|num|refno|cites)"|div class="eq"|strong)/;
/** Marks each term where it first occurs, in running text only: never in a link, a heading, a formula or a table, or in bold. */
export function mark(html: string, marker: Marker | null, seen: Set<string>): string {
  if (!marker) return html;
  let depth = 0;
  return html.split(/(<[^>]*>)/).map((part) => {
    if (part.startsWith("<")) {
      if (depth) depth += part.endsWith("/>") || part.startsWith("<br") ? 0 : part.startsWith("</") ? -1 : 1;
      else if (CLOSED.test(part)) depth = 1;
      return part;
    }
    return depth ? part : part.replace(marker.find, (word) => {
      const id = marker.id.get(word.toLowerCase().replace(/\u00a0/g, " "));
      if (!id || seen.has(id)) return word;
      seen.add(id);
      return `<span class="term" data-term="${id}" tabindex="0">${word}</span>`;
    });
  }).join("");
}
export const escape = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
