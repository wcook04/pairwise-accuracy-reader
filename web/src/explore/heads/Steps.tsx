// What a reader needs before and beside a drawing, in the order it happened: the task, what was measured, what was changed,
// what followed. The round is drawn with the players of the overview. Each part is a sentence or two, with the whole of it
// behind "More", one open at a time. Shared by Figures 2, 3, 4 and 6.
import { useState, type ReactNode } from "react";
import { Seats, Secret, type Sitter } from "../../overview/Table";
import "../../overview/round.css";
import "../../overview/play.css";
import "./steps.css";

export interface Step { name: string; /** The whole of it. */ says: ReactNode; /** The same in a sentence or two. Without it the whole is shown. */ short?: ReactNode }
export function Steps({ steps, round }: { steps: readonly Step[]; round?: ReactNode }) {
  const [open, setOpen] = useState<string>();
  return (
    <div className="steps">
      {round}
      {steps.map((s) => (
        <section key={s.name}>
          <h2>{s.name}{s.short && <button type="button" aria-expanded={open === s.name} aria-label={`${open === s.name ? "Less" : "More"} on ${s.name.toLowerCase()}`} onClick={() => setOpen(open === s.name ? undefined : s.name)}>{open === s.name ? "Less" : "More"}</button>}</h2>
          <p>{s.short && open !== s.name ? s.short : s.says}</p>
        </section>
      ))}
    </div>
  );
}

/** One round of the game: three clues, the secret word, and the model's answer. */
export function RoundOf({ clues, target, answer }: { clues: readonly string[]; target: string; answer: string }) {
  const model: Sitter = { name: "Model", says: answer, thinks: true, is: answer === target ? "target" : "third", card: <>Chameleon<small>no card</small></> };
  return <><div className="brief" role="img" aria-label={`Three players give the clues ${clues.join(", ")}. The secret word is ${target}. The model’s answer is ${answer}.`}><Seats sitters={[...clues.map((says, i) => ({ name: `Player ${i + 1}`, says, card: <Secret word={target} /> })), model]} /></div><p className="brief__terms">The paper calls a round a prompt, the secret word the <b data-is="target">target</b>, and the model’s guess its answer.</p></>;
}
