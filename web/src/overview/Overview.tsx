// The study explained in order, for a reader who knows nothing about it: nine steps, each acted out by the same players with
// the same card of words, one sentence at a time. The numbers come from scripts/overview.ts.
import { use, useEffect, useState, type ReactNode } from "react";
import type { Overview as Numbers } from "../../scripts/overview";
import { fmt } from "../chart";
import { toFigure, toPassage } from "../router";
import { load } from "../study/load";
import { reducedMotion } from "../theme";
import { FIGURE, PAPER, type FigureId } from "../words";
import { promptText, RULES } from "./game";
import { Play } from "./Play";
import { Round } from "./Round";
import { Advice, Betting, Changing, Many, Marking, Scaling, UsesClue, Which } from "./scenes";
import "./overview.css";

function Step({ n, figure, passage, scene, children }: { n: number; figure?: FigureId; passage?: string; scene: ReactNode; children?: ReactNode }) {
  return (
    <section className="step" data-tone={figure} aria-labelledby={`step-${n}`}>
      <h2 id={`step-${n}`}><span>{n}</span>{STEPS[n - 1]}</h2>
      {scene}
      {children}
      {passage && <p className="step__go">
        {figure && <a className="control" href={toFigure(figure)}>Open the figure: {FIGURE[figure].name}</a>}
        <a className="control control--plain" href={toPassage("paper", passage)}>Read section {passage.split(".")[0]} of the paper</a>
      </p>}
    </section>
  );
}

const STEPS = ["The game", "Two ways to score the guess", "Doubling eight attention heads", "Results over 96 rounds", "Effect of the earlier and late heads", "Swapping the two correct answers", "A larger ratio to the rival, with the same guess", "A second task: betting", "Recommendation"] as const;

/** The nine steps in one row that stays under the bar, with the name of the step in sight. */
function Rail() {
  const [at, setAt] = useState(0);
  useEffect(() => {
    let frame = 0;
    const look = () => { frame = 0; setAt([...document.querySelectorAll(".step")].filter((s) => s.getBoundingClientRect().top < innerHeight * 0.45).length); };
    const later = () => { frame ||= requestAnimationFrame(look); };
    look(); addEventListener("scroll", later, { passive: true }); addEventListener("resize", later);
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", later); removeEventListener("resize", later); };
  }, []);
  const go = (n: number) => document.getElementById(`step-${n}`)?.closest("section")?.scrollIntoView({ behavior: reducedMotion() ? "instant" : "smooth" });
  return (
    <nav className="rail" aria-label="The nine steps">
      <p><b>The study in nine steps</b><span>{at > 0 && STEPS[at - 1]}</span></p>
      <ol>{STEPS.map((name, i) => <li key={name}><button type="button" title={name} aria-label={`Step ${i + 1}: ${name}`} aria-current={at === i + 1 ? "step" : undefined} data-past={at > i + 1 || undefined} onClick={() => go(i + 1)}>{i + 1}</button></li>)}</ol>
    </nav>
  );
}

export function Overview() {
  const o = use(load<Numbers>("overview.json"));
  return (
    <div className="over">
      <header className="over__top">
        <h1>{PAPER}</h1>
        <p>Researchers change parts of a language model to find out what those parts do. They often judge a change by how probable it makes the correct word compared with one wrong word. In Will Cook’s paper a change raised that number in a guessing game, but the model gave fewer correct guesses: {o.groups.points[0].hits} of 96, compared with {o.groups.unedited.hits} before.</p>
      </header>
      <Play />
      <Rail />
      <Step n={1} scene={<Round data={o.round[0]} />}>
        <p className="step__note">Any player can be the Chameleon, and three to eight people can play. In the full game the Chameleon also has to say a clue, and the players then vote on who the Chameleon is. The study uses only the model’s guess, and its clues were written for the study. <a href={RULES}>Rules from the publisher (PDF)</a></p>
      </Step>
      <Step n={2} figure="prompt" passage="2.2" scene={<Marking round={o.round} film={o.cases.film} rounds={o.rounds} />}>
        <details className="asked-text"><summary>Show the text given to the model (the prompt)</summary><pre>{promptText(o.round[0].names, o.round[0].clues)}</pre></details>
      </Step>
      <Step n={3} figure="prompt" passage="2.2" scene={<Changing cases={o.cases} looks={o.looks} />}>
        <p className="step__note">The earlier test is called activation patching. The output of one head was copied from one text into another text with a different correct answer. The eight picked heads most raised the probability of the first text’s answer, compared with the second’s.</p>
      </Step>
      <Step n={4} figure="groups" passage="5.2" scene={<Many cases={o.cases} rounds={o.rounds} groups={o.groups} />}>
        <p className="step__note">“In a typical round” is the geometric mean of the 96 rounds. The paper gives its natural logarithm, called the pairwise margin: {fmt(o.groups.unedited.D)} nats before and {fmt(o.groups.points[0].D)} after.</p>
      </Step>
      <Step n={5} figure="heads" passage="3.2" scene={<Which heads={o.heads} />}>
        <p className="step__note">In the 96 new rounds, doubling all eight made the secret word {fmt(Math.exp(o.groups.points[0].D - o.groups.unedited.D), 1)} times as probable as before, compared with its rival. In the first {o.first.prompts} rounds it also gave more correct guesses: {o.first.after}, up from {o.first.before}. In the new rounds it did not.</p>
      </Step>
      <Step n={6} figure="swap" passage="2.3" scene={<UsesClue round={o.round} swap={o.swap} />} />
      <Step n={7} figure="scale" passage="5.1" scene={<Scaling film={o.cases.film} groups={o.groups} />}>
        <p className="step__note">The method that evens out the probabilities is called temperature scaling.</p>
      </Step>
      <Step n={8} figure="bets" passage="6.2" scene={<Betting bets={o.bets} />} />
      <Step n={9} passage="7.7" scene={<Advice rounds={o.rounds} changed={o.changed} groups={o.groups} />} />
    </div>
  );
}
