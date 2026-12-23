// The study explained in order, for a reader who knows nothing about it: nine steps, each acted out by the same players with
// the same card of words, one sentence at a time. The numbers come from scripts/overview.ts.
import { use, type ReactNode } from "react";
import type { Overview as Numbers } from "../../scripts/overview";
import { fmt } from "../chart";
import { toFigure, toPassage } from "../router";
import { load } from "../study/load";
import { FIGURE, PAPER, type FigureId } from "../words";
import { promptText, RULES } from "./game";
import { Round } from "./Round";
import { Advice, Betting, Changing, Many, Marking, Scaling, UsesClue, Which } from "./scenes";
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
        <p>Researchers change parts of a language model to find out what those parts do. They often judge a change by comparing the probabilities of two words. In this paper from December 2026, Will Cook multiplied the outputs of eight components of a model by two, and tested the model on a guessing game. The correct word became more probable compared with one wrong word, but the model gave fewer correct guesses. This page explains the study in nine short steps.</p>
      </header>
      <Step n={1} title="The game" scene={<Round data={o.round[0]} />}>
        <p className="step__note">Any player can be the Chameleon, and three to eight people can play. In the full game the Chameleon also has to say a clue, and the players then vote on who the Chameleon is. The study uses only the model’s guess, and its clues were written for the study. <a href={RULES}>Rules from the publisher (PDF)</a></p>
      </Step>
      <Step n={2} title="Two ways to score the guess" figure="prompt" passage="2.2" scene={<Marking round={o.round} film={o.cases.film} rounds={o.rounds} />}>
        <details className="asked-text"><summary>Show the text given to the model (the prompt)</summary><pre>{promptText(o.round[0].names, o.round[0].clues)}</pre></details>
      </Step>
      <Step n={3} title="Doubling eight attention heads" figure="prompt" passage="2.2" scene={<Changing cases={o.cases} looks={o.looks} />} />
      <Step n={4} title="Results over 96 rounds" figure="groups" passage="5.2" scene={<Many cases={o.cases} rounds={o.rounds} groups={o.groups} />}>
        <p className="step__note">“In a typical round” is the geometric mean of the 96 rounds. The paper gives its natural logarithm, called the pairwise margin: {fmt(o.groups.unedited.D)} nats before and {fmt(o.groups.points[0].D)} after.</p>
      </Step>
      <Step n={5} title="Effect of the earlier and later heads" figure="heads" passage="3.2" scene={<Which heads={o.heads} />}>
        <p className="step__note">In the 96 new rounds, doubling all eight made the secret word {fmt(Math.exp(o.groups.points[0].D - o.groups.unedited.D), 1)} times as probable as before, compared with its rival. In the first {o.first.prompts} rounds it also gave more correct guesses: {o.first.after}, up from {o.first.before}. In the new rounds it did not.</p>
      </Step>
      <Step n={6} title="Swapping the two correct answers" figure="swap" passage="2.3" scene={<UsesClue round={o.round} swap={o.swap} />} />
      <Step n={7} title="A larger ratio to the rival, with the same guess" figure="scale" passage="5.1" scene={<Scaling film={o.cases.film} groups={o.groups} />}>
        <p className="step__note">The method that evens out the probabilities is called temperature scaling.</p>
      </Step>
      <Step n={8} title="A second task: betting" figure="bets" passage="6.2" scene={<Betting bets={o.bets} />} />
      <Step n={9} title="Recommendation" passage="7.7" scene={<Advice rounds={o.rounds} changed={o.changed} groups={o.groups} />} />
    </div>
  );
}
