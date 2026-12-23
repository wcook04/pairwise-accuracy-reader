// What stands on the table: the four players in a row, the card of sixteen words, the dice and the code card.
import type { CSSProperties, ReactNode } from "react";
import { percent } from "../chart";
import { CODES, COLUMNS, ROLL } from "./game";
import { Player, type PoseName } from "./Player";

export interface Sitter { name: string; says?: string; thinks?: boolean; is?: "third" | "target" | "rival"; card?: ReactNode; pose?: PoseName; /** The fourth seat is the visitor's, on the first screen. */ you?: boolean; /** Whether this player is known to be the Chameleon. */ tail?: boolean }
/** The players behind the table, their cards on it. The model sits fourth. */
export const Seats = ({ sitters }: { sitters: readonly Sitter[] }) => (
  <div className="round__seats">
    <span className="round__felt" aria-hidden="true" />
    {sitters.map(({ name, says = "", thinks, is, card, pose = "look", you, tail = true }, i) => (
      <div key={i} className="seat" data-model={(i === 3 && !you) || undefined} data-you={you || undefined} style={{ "--i": i } as CSSProperties}>
        <span className="seat__says" data-shown={says !== "" || undefined} data-thought={thinks || undefined} data-is={is}><span key={says}>{says}</span></span>
        <Player seated model={i === 3 && !you} pose={pose} who={i < 3 ? (i as 0 | 1 | 2) : undefined} tail={i === 3 && tail} />
        <b className="seat__name">{name}</b>
        <span className="seat__card" data-shown={card !== undefined || undefined} data-chameleon={i === 3 || undefined}>{card}</span>
      </div>
    ))}
  </div>
);
export const Secret = ({ word, is = "target" }: { word: string; is?: "target" | "rival" }) => <>Secret word<b key={word} className="seat__secret" data-is={is}>{word}</b></>;
export const NoCard = () => <>Chameleon<small>no card</small></>;

export function Board({ names, p, target, guess, edge }: { names: readonly string[]; p?: readonly number[]; target?: string; guess?: string; edge?: string }) {
  return (
    <div className="round__board felt">
      {COLUMNS.map((c) => <span key={c} className="round__edge" data-on={c === edge?.[0] || undefined}>{c}</span>)}
      {names.map((name, i) => [
        i % 4 === 0 && <span key={`row-${i}`} className="round__edge round__edge--row" data-on={String(i / 4 + 1) === edge?.[1] || undefined}>{i / 4 + 1}</span>,
        <span key={name} className="round__word" data-secret={name === target || undefined} data-guess={name === guess || undefined} style={{ "--p": p ? p[i] : 0 } as CSSProperties}>
          <span>{name}</span><small data-shown={p !== undefined || undefined}>{p && (p[i] < 0.01 ? "<1%" : percent(p[i], 0))}</small>
        </span>,
      ])}
    </div>
  );
}

const PIPS: Record<number, readonly (readonly [number, number])[]> = { 1: [[20, 20]], 2: [[11, 11], [29, 29]] };
/** The two dice, blank until they are rolled. */
export const Dice = ({ rolled }: { rolled: boolean }) => (
  <div className="round__dice" role="img" aria-label={rolled ? `Yellow die ${ROLL[0]}, blue die ${ROLL[1]}` : "A yellow die and a blue die, not rolled yet"} data-rolled={rolled || undefined}>
    {ROLL.map((n, i) => (
      <span key={i} data-die={i}>
        <svg viewBox="0 0 40 40"><rect x="1.2" y="1.2" width="37.6" height="37.6" rx="8" />{rolled && PIPS[n].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4.1" />)}</svg>
        <b>{["Yellow", "Blue"][i]} die{rolled && `: ${n}`}</b>
      </span>
    ))}
  </div>
);

/** A code card held up large. The column of the yellow die lights first, then the row of the blue one, then the place where they meet. */
export const CodeCard = () => (
  <table className="codes" aria-label={`Code card. Yellow ${ROLL[0]} and blue ${ROLL[1]} give ${CODES[ROLL[1] - 1][ROLL[0] - 1]}`}>
    <thead><tr><td />{CODES[0].map((_, x) => <th key={x} scope="col" data-on={x + 1 === ROLL[0] || undefined}>{x + 1}</th>)}</tr></thead>
    <tbody>{CODES.map((row, y) => <tr key={y}><th scope="row" data-on={y + 1 === ROLL[1] || undefined}>{y + 1}</th>{row.map((code, x) => <td key={x} data-column={x + 1 === ROLL[0] || undefined} data-row={y + 1 === ROLL[1] || undefined}>{code}</td>)}</tr>)}</tbody>
  </table>
);
