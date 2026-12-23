// The two texts as tools/build_text.py writes them, the site's own note on each passage, and what follows from both.
import { load } from "../study/load";
import type { DocId } from "../router";

export type Kind = "text" | "equation" | "figure" | "table" | "links" | "ref";
export interface Passage { id: string; kind: Kind; html: string; head?: string; n?: string; page: number }
export interface Section { id: string; number: string | null; title: string; passages: Passage[] }
export interface Text { doc: DocId; title: [string, string]; author: string; date: string; front: string; pdf: string; sections: Section[] }
export interface Note { note: string; terms: string[] }

export const loadText = (doc: DocId): Promise<Text> => load<Text>(`text-${doc}.json`);
/** The notes are written passage by passage, so a file or an entry that is not there yet is no error. */
let notes: Promise<Record<string, Note>> | undefined;
export const loadNotes = () => (notes ??= load<Record<string, Note>>("plain.json").catch(() => ({})));
export const noteOf = (all: Record<string, Note>, doc: DocId, id: string): Note | undefined => {
  const n = all[`${doc}:${id}`];
  return n && typeof n.note === "string" && n.note.trim() ? n : undefined;
};

/** The graph of claims has a file of its own. Until it is there the pane has one view and no tabs. */
let graph: Promise<boolean> | undefined;
export const hasGraph = () => (graph ??= load<unknown>("claims.json").then(() => true, () => false));

export interface Place { section: Section; passage: Passage; at: number }
export function placesOf(text: Text): Map<string, Place> {
  const all = new Map<string, Place>();
  for (const section of text.sections) for (const passage of section.passages) all.set(passage.id, { section, passage, at: all.size });
  return all;
}
/** An address names a passage, or a section, which stands for its first passage. */
export const find = (text: Text, id: string | undefined): string | undefined => {
  if (!id) return undefined;
  for (const s of text.sections) if (s.id === id || s.passages.some((p) => p.id === id)) return s.id === id ? s.passages[0]?.id : id;
  return undefined;
};
export const sectionName = (s: Section): string => (s.number ? `Section ${s.number}` : s.title);
/** What a passage is called where only its name is shown. */
export const passageName = ({ section, passage }: Place): string =>
  passage.kind === "ref" ? `Reference ${passage.id.slice(4)}` : passage.n ? `${passage.kind === "figure" ? "Figure" : "Table"} ${passage.n}` : section.number ? `Passage ${passage.id}` : section.title;
