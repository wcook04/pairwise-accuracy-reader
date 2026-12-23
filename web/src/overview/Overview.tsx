// The study explained in order, for a reader who knows nothing about it. Each step says what was done, what was measured and
// what happened, and the drawing beside it shows those same numbers (scripts/overview.ts).
import { use, type ReactNode } from "react";
import type { Overview as Numbers } from "../../scripts/overview";
import { fmt } from "../chart";
import { toFigure, toPassage } from "../router";
import { load } from "../study/load";
import { FIGURE, PAPER, type FigureId } from "../words";
import { promptText, RULES } from "./game";
import { Bets, Changed, Groups, Heads, Marks, Scale, Swap } from "./minis";
import { Round } from "./Round";
import "./overview.css";

function Step({ n, title, figure, passage, draw, children }: { n: number; title: string; figure?: FigureId; passage: string; draw: ReactNode; children: ReactNode }) {
  return (
    <section className="step" data-tone={figure} aria-labelledby={`step-${n}`}>
      <div className="step__text">
        <h2 id={`step-${n}`}><span>{n}</span>{title}</h2>
        {children}
        <p className="step__go">
          {figure && <a className="control" href={toFigure(figure)}>Open the figure: {FIGURE[figure].name}</a>}
          <a className="control control--plain" href={toPassage("paper", passage)}>Read section {passage.split(".")[0]} of the paper</a>
        </p>
      </div>
      <div className="step__draw">{draw}</div>
    </section>
  );
}

export function Overview() {
  const o = use(load<Numbers>("overview.json"));
  const [selected, ...controls] = o.groups.points, more = controls.filter((c) => c.hits > selected.hits).length;
  const same = o.bets.kinds.filter((k) => k === "Repeats").length, pairs = o.bets.kinds.length;
  return (
    <div className="over">
      <header className="over__top">
        <h1>{PAPER}</h1>
        <p>In this paper from December 2026, Will Cook changed a language model and tested it on a guessing game. This page explains the study in eight short steps.</p>
      </header>

      <section className="step step--wide" aria-labelledby="step-1">
        <h2 id="step-1"><span>1</span>The game</h2>
        <Round data={o.round[0]} />
        <p className="round__note">The clues were written for the study, which uses only the guess. In the full game the Chameleon also gives a clue, and the players vote on who the Chameleon is. <a href={RULES}>Rules from the publisher (PDF)</a></p>
      </section>

      <Step n={2} title="Two ways to mark the guess" figure="prompt" passage="2.2" draw={<Marks {...o.prompt} round={o.round} />}>
        <p>The rounds come in pairs that differ in one clue. With <i>clownfish</i> in place of <i>cowboy</i>, the secret word is Finding Nemo. It is called the rival of Toy Story.</p>
        <p><b>Pairwise accuracy</b> checks only whether the secret word is more probable than its rival. Here it is, so this round counts as correct.</p>
        <p><b>Top-1 accuracy</b> checks whether the secret word is more probable than all fifteen other words. Here Titanic is more probable, so the same round counts as wrong.</p>
        <details className="asked-text"><summary>Show the text given to the model (the prompt)</summary><pre>{promptText(o.round[0].names, o.round[0].clues)}</pre></details>
      </Step>

      <Step n={3} title="Changing the model" figure="groups" passage="5.2" draw={<Groups {...o.groups} />}>
        <p>The model, Qwen3-4B, contains 1,152 small units called attention heads. Each one outputs a list of numbers that the rest of the model uses. The study selected eight heads that had a large effect on the model’s answers in an earlier test, and multiplied their outputs by two.</p>
        <p>In 96 new rounds, the secret word became more probable compared with its rival. This is measured by the <b>pairwise margin</b>, which rose from {fmt(o.groups.unedited.D)} to {fmt(selected.D)} nats on average. One nat more means that the secret word is about 2.7 times as probable compared with its rival as before.</p>
        <p>The number of correct guesses did not rise. It was {o.groups.unedited.hits} before and {selected.hits} after.</p>
        <p>The study also doubled 19 control groups, each with eight heads picked at random. None had as large a margin as the selected group, and {number(more).toLowerCase()} had more correct guesses.</p>
      </Step>

      <Step n={4} title="Which of the eight heads raise the margin" figure="heads" passage="3.2" draw={<Heads {...o.heads} />}>
        <p>The model works in 36 stages, called layers. Four of the eight heads are in earlier layers and four are in later ones.</p>
        <p>In the first {o.first.prompts} rounds of the study, doubling only the four earlier heads gave most of the rise in the margin. Doubling only the four later heads gave almost none.</p>
        <p>In these first rounds, doubling all eight did raise the number of correct guesses, from {o.first.before} to {o.first.after}. In the 96 new rounds it did not.</p>
      </Step>

      <Step n={5} title="Checking that the model uses the clue" figure="swap" passage="2.3" draw={<Swap {...o.swap} />}>
        <p>Suppose that the model guesses Finding Nemo in both rounds of a pair. One guess is correct, although the model ignored the clue that differs.</p>
        <p>To check for this, the study counted two things: how often the model guessed the secret word of the round, and how often it guessed the secret word of the other round in the pair. If the model always ignored the clue, the two counts would be equal.</p>
        <p>They were {o.swap.before.matched} and {o.swap.before.swapped} before the change, and {o.swap.after.matched} and {o.swap.after.swapped} after it. So the model often used the clue, both before and after.</p>
      </Step>

      <Step n={6} title="A margin can grow without changing any guess" figure="scale" passage="5.1" draw={<Scale {...o.prompt} />}>
        <p>Each probability can be written as a score, its natural logarithm. The score of 100% is 0, and smaller probabilities have lower scores. The margin is the score of the secret word minus the score of its rival.</p>
        <p>If every score is multiplied by two, the margin doubles. The word with the highest score stays the same, so the guess does too.</p>
        <p>To allow for this, the study multiplied the scores of each version of the model by the number that best fitted them to the correct answers. This is called <b>temperature scaling</b>. The selected group still had the largest margin, {fmt(selected.scaled)} nats, compared with {fmt(o.groups.unedited.scaled)} for the unedited model.</p>
      </Step>

      <Step n={7} title="A second test: bets" figure="bets" passage="6.2" draw={<Bets {...o.bets} />}>
        <p>In this test the Chameleon has been caught and has one last guess. There are no clues. The secret word is drawn from 100 tickets, and the model is told how many tickets each word has and what each guess pays.</p>
        <p>Each case is given twice. In the example, when a wrong guess pays 0, Pizza is the best guess. When a wrong guess pays 3, Cake is.</p>
        <p>The study set the output of one head to zero. The model stopped guessing Fish, which has only two tickets, and its average payment rose from {fmt(o.bets.before.paid)} to {fmt(o.bets.after.paid)}. In {same} of {pairs} pairs it still made the same guess both times, so it was not choosing the best guess for each case.</p>
      </Step>

      <Step n={8} title="What the paper recommends" passage="7.7" draw={<Changed {...o.changed} />}>
        <p>In the 96 new rounds, the change corrected {o.changed.corrected} guesses and made {o.changed.errors} wrong. Pairwise accuracy was 72 of 96 both before and after, so it does not show this.</p>
        <p>When the aim is for a model to choose correct answers, the paper recommends three things: report top-1 accuracy together with the pairwise margin, count the answers that a change corrects, and count the answers that it makes wrong.</p>
        <p>In a smaller model, Qwen3-1.7B, the same kind of change did raise the number of correct guesses, from 10 to 14 of 96. Only these two models were tested.</p>
      </Step>
    </div>
  );
}

const number = (n: number): string => ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"][n];
