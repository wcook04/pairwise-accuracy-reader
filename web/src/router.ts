// The address names the page and what is chosen on it, so every state can be linked and Back works.
//   #/                                  the overview: the six figures on one screen
//   #/figure/<id>?<state>               one figure in full; its state is its own (explore/<id>/state.ts)
//   #/paper/<passage>?v=graph           the paper, with a passage chosen, and the tab open beside it
//   #/supplement/<passage>
//   #/glossary?t=<word>

import { useSyncExternalStore } from "react";
import { wayState } from "./way/way";
import { FIGURES, type FigureId } from "./words";

export type Query = Readonly<Record<string, string | undefined>>;
export type DocId = "paper" | "supplement";
export type Tab = "figure" | "graph";
export type Route =
  | { view: "map" }
  | { view: "figure"; id: FigureId; q: Query }
  | { view: "read"; doc: DocId; passage?: string; tab: Tab }
  | { view: "glossary"; term?: string };

export function parse(hash: string): Route {
  const [path, query = ""] = hash.replace(/^#\/?/, "").split("?");
  const parts = path.split("/").filter(Boolean).map((p) => { try { return decodeURIComponent(p); } catch { return ""; } });
  const q = Object.fromEntries(new URLSearchParams(query));
  if (parts[0] === "figure") return { view: "figure", id: FIGURES.find((id) => id === parts[1]) ?? "prompt", q };
  if (parts[0] === "paper" || parts[0] === "supplement") return { view: "read", doc: parts[0], passage: parts[1], tab: q.v === "graph" ? "graph" : "figure" };
  if (parts[0] === "glossary") return { view: "glossary", term: q.t };
  return { view: "map" };
}

const search = (q: Query) => {
  const s = new URLSearchParams(Object.entries(q).filter((e): e is [string, string] => !!e[1])).toString();
  return s ? `?${s}` : "";
};
export function href(route: Route): string {
  if (route.view === "map") return "#/";
  if (route.view === "figure") return `#/figure/${route.id}${search(route.q)}`;
  if (route.view === "read") return `#/${route.doc}${route.passage ? `/${encodeURIComponent(route.passage)}` : ""}${search({ v: route.tab === "graph" ? "graph" : undefined })}`;
  return `#/glossary${search({ t: route.term })}`;
}
export const toFigure = (id: FigureId, q: Query = {}): string => href({ view: "figure", id, q });
export const toPassage = (doc: DocId, passage?: string): string => href({ view: "read", doc, passage, tab: "figure" });

/** The page an address is on, without what is chosen there. */
export const pageName = (r: Route): string => (r.view === "figure" ? `figure:${r.id}` : r.view === "read" ? r.doc : r.view);
export const pageOf = (hash: string): string => pageName(parse(hash));

/** `replace` for a choice on the page in hand: Back then leaves the page rather than stepping through sliders. */
export function navigate(route: Route, { replace = false } = {}): void {
  const next = href(route);
  if (next === window.location.hash) return;
  window.history[replace ? "replaceState" : "pushState"](replace ? wayState() : null, "", next);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

let address = typeof window === "undefined" ? "" : window.location.hash;
let shown = parse(address);
const listeners = new Set<() => void>();
export function installRoutes(turn: (from: Route, to: Route, change: () => void) => void): void {
  const arrive = () => {
    if (window.location.hash === address) return;
    address = window.location.hash;
    const to = parse(address);
    turn(shown, to, () => { shown = to; for (const l of [...listeners]) l(); });
  };
  window.addEventListener("hashchange", arrive);
  window.addEventListener("popstate", arrive);
}
export const useRoute = (): Route => useSyncExternalStore((l) => { listeners.add(l); return () => void listeners.delete(l); }, () => shown);
