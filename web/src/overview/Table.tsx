// What stands on the table in every scene: the four players in a row, and the card of sixteen words.
import type { CSSProperties, ReactNode } from "react";
import { percent } from "../chart";
import { COLUMNS } from "./game";
import { Player, type PoseName } from "./Player";

export interface Sitter { name: string; says?: string; thinks?: boolean; is?: "third" | "target" | "rival"; card?: ReactNode; pose?: PoseName }
/** The model sits fourth. */
export const Seats = ({ sitters }: { sitters: readonly Sitter[] }) => (
  <div className="round__seats">
    {sitters.map(({ name, says = "", thinks, is, card, pose = "look" }, i) => (
      <div key={i} className="seat" data-model={i === 3 || undefined} style={{ "--i": i } as CSSProperties}>
        <span className="seat__says" data-shown={says !== "" || undefined} data-thought={thinks || undefined} data-is={is}><span key={says}>{says}</span></span>
        <Player model={i === 3} pose={pose} />
        <b className="seat__name">{name}</b>
        <span className="seat__card" data-shown={card !== undefined || undefined} data-chameleon={i === 3 || undefined}>{card}</span>
      </div>
    ))}
  </div>
);
export const Secret = ({ word, is = "target" }: { word: string; is?: "target" | "rival" }) => <>Secret word<b key={word} className="seat__secret" data-is={is}>{word}</b></>;

export function Board({ names, p, target, rival, guess, only, edge }: { names: readonly string[]; p?: readonly number[]; target?: string; rival?: string; guess?: string; only?: readonly string[]; edge?: string }) {
  return (
    <div className="round__board">
      {COLUMNS.map((c) => <span key={c} className="round__edge" data-on={c === edge?.[0] || undefined}>{c}</span>)}
      {names.map((name, i) => [
        i % 4 === 0 && <span key={`row-${i}`} className="round__edge round__edge--row" data-on={String(i / 4 + 1) === edge?.[1] || undefined}>{i / 4 + 1}</span>,
        <span key={name} className="round__word" data-secret={name === target || undefined} data-rival={name === rival || undefined} data-guess={name === guess || undefined} data-out={(only && !only.includes(name)) || undefined} style={{ "--p": p ? p[i] : 0 } as CSSProperties}>
          <span>{name}</span><small data-shown={p !== undefined || undefined}>{p && (p[i] < 0.01 ? "<1%" : percent(p[i], 0))}</small>
        </span>,
      ])}
    </div>
  );
}
