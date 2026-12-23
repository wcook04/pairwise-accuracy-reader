// The data files, each fetched once. A component that asks for one waits inside the page's <Suspense>.
import { use } from "react";
import type { Bets } from "./bets";
import type { Run, RunId } from "./score";

const kept = new Map<string, Promise<unknown>>();
export function load<T>(file: string): Promise<T> {
  let p = kept.get(file);
  if (!p) {
    p = fetch(`${import.meta.env.BASE_URL}data/${file}`).then((r) => { if (!r.ok) throw new Error(`${file}: ${r.status}`); return r.json(); });
    p.catch(() => kept.delete(file));
    kept.set(file, p);
  }
  return p as Promise<T>;
}

export interface HeadGroups { selected: string[]; early: string[]; late: string[]; controls: Record<string, string[]>; layers: number; heads: number }
export interface Heads { new4b: HeadGroups; new17b: HeadGroups; anatomy: Record<string, string | number | null>[]; discovery17b: Record<string, string>[] }
export interface BoardBet { model: string; mode: "full" | "shown" | "compact3"; card: string; grid: string; table: string; favourite: string; miss: 0 | 3; optimal: string; arm: string; trio: [string, string, string]; bet: string }

export const useRun = (id: RunId): Run => use(load<Run>(`run-${id}.json`));
export const useBets = (): Bets => use(load<Bets>("bets.json"));
export const useHeads = (): Heads => use(load<Heads>("heads.json"));
export const useBoards = (): BoardBet[] => use(load<BoardBet[]>("boards.json"));
