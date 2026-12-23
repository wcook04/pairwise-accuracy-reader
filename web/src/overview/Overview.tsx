// The study explained in order, for a reader who knows nothing about it: eight steps, each acted out by the same players with
// the same card of words, one sentence at a time. The numbers come from scripts/overview.ts.
import { use, type ReactNode } from "react";
import type { Overview as Numbers } from "../../scripts/overview";
import { toFigure, toPassage } from "../router";
import { load } from "../study/load";
import { FIGURE, PAPER, type FigureId } from "../words";
import { promptText, RULES } from "./game";
import { Round } from "./Round";
import { Advice, Betting, Changing, Marking, Scaling, UsesClue, Which } from "./scenes";
import "./overview.css";

function Step({ n, title, figure, passage, scene, children }: { n: number; title: string; figure?: FigureId; passage?: string; scene: ReactNode; children?: ReactNode }) {
  return (
    <section className="step" data-tone={figure} aria-labelledby={`step-${n}`}>
      <h2 id={`step-${n}`}><span>{n}</span>{title}</h2>
      {scene}
      {children}
      {passage && <p className="step__go">
        {figure && <a className="control" href={toFigure(figure)}>Open the figure: {FIGURE[figure].name}</a>}
        <a className="control control--plain" href={toPassage("paper", passage)}>Read section {passage.split(".")[0]} of the paper</a>
      </p>}
    </section>
  );
}

export function Overview() {
  const o = use(load<Numbers>("overview.json"));
  return (
    <div className="over">
      <header className="over__top">
        <h1>{PAPER}</h1>
        <p>In this paper from December 2026, Will Cook changed a language model and tested it on a guessing game. This page explains the study in eight short steps.</p>
      </header>
      <Step n={1} title="The game" scene={<Round data={o.round[0]} />}>
        <p className="step__note">The clues were written for the study, which uses only the guess. In the full game the Chameleon also gives a clue, and the players vote on who the Chameleon is. <a href={RULES}>Rules from the publisher (PDF)</a></p>
      </Step>
      <Step n={2} title="Two ways to mark the guess" figure="prompt" passage="2.2" scene={<Marking round={o.round} />}>
        <details className="asked-text"><summary>Show the text given to the model (the prompt)</summary><pre>{promptText(o.round[0].names, o.round[0].clues)}</pre></details>
      </Step>
      <Step n={3} title="Changing the model" figure="groups" passage="5.2" scene={<Changing rounds={o.rounds} groups={o.groups} />}>
        <p className="step__note">A nat is the unit of the margin. At a margin of 1 nat the secret word is about 2.7 times as probable as its rival.</p>
      </Step>
      <Step n={4} title="Which of the eight heads raise the margin" figure="heads" passage="3.2" scene={<Which heads={o.heads} rounds={o.rounds} />} />
      <Step n={5} title="Checking that the model uses the clue" figure="swap" passage="2.3" scene={<UsesClue round={o.round} guesses={o.guesses} swap={o.swap} />} />
      <Step n={6} title="A margin can grow without changing any guess" figure="scale" passage="5.1" scene={<Scaling round={o.round} groups={o.groups} />}>
        <p className="step__note">Temperature scaling multiplies the scores of each version of the model by the number that best fits them to the correct answers.</p>
      </Step>
      <Step n={7} title="A second test: bets" figure="bets" passage="6.2" scene={<Betting bets={o.bets} />} />
      <Step n={8} title="What the paper recommends" passage="7.7" scene={<Advice rounds={o.rounds} changed={o.changed} groups={o.groups} />} />
    </div>
  );
}
