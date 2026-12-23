// The study explained in order, for a reader who knows nothing about it. Each step says what was done, what was measured and
// what happened, and the drawing beside it shows those same numbers (scripts/overview.ts).
import { use, type ReactNode } from "react";
import type { Overview as Numbers } from "../../scripts/overview";
import { fmt, percent } from "../chart";
import { toFigure, toPassage } from "../router";
import { load } from "../study/load";
import { FIGURE, PAPER, type FigureId } from "../words";
import { Answers, Bets, Changed, Groups, Heads, Marks, Scale, Swap } from "./minis";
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
  const p = (name: string) => percent(o.prompt.before.find((f) => f.name === name)!.p, 0);
  const [selected, ...controls] = o.groups.points, more = controls.filter((c) => c.hits > selected.hits).length;
  const same = o.bets.kinds.filter((k) => k === "Repeats").length, pairs = o.bets.kinds.length;
  const { early, late, all } = o.heads;
  return (
    <div className="over">
      <header className="over__top">
        <h1>{PAPER}</h1>
        <p>This is a paper by Will Cook from December 2026. This page explains the study in eight steps, starting with one prompt. Each step links to a figure that you can work through and to the section of the paper it comes from.</p>
      </header>

      <Step n={1} title="The task given to the model" figure="prompt" passage="1.1" draw={<Answers {...o.prompt} />}>
        <p>The study tests a language model called Qwen3-4B. A prompt is the text given to the model. Each prompt here has three clues and a list of sixteen names, and the model has to say which name the clues describe.</p>
        <p>In this prompt the clues are <i>cowboy</i>, <i>pixar</i> and <i>rescue</i>, and the names are films. The correct answer is Toy Story.</p>
        <p>The model gives each film a probability. The film with the highest probability is taken as the model’s answer. Titanic has the highest, {p("Titanic")}, so the model’s answer is wrong.</p>
      </Step>

      <Step n={2} title="Pairwise accuracy and top-1 accuracy" figure="prompt" passage="2.2" draw={<Marks {...o.prompt} />}>
        <p>Each prompt has a paired prompt with one clue changed. If <i>cowboy</i> is changed to <i>clownfish</i>, the correct answer becomes Finding Nemo. For the first prompt, Toy Story is called the target and Finding Nemo is called the rival.</p>
        <p>A pairwise test compares only the target and the rival. Pairwise accuracy is the share of prompts on which the target has the higher probability. Here Toy Story has {p("Toy Story")} and Finding Nemo has {p("Finding Nemo")}, so the prompt counts as correct.</p>
        <p>Top-1 accuracy is the share of prompts on which the target has the highest probability of all sixteen names. Here Titanic is higher, so the same prompt counts as wrong.</p>
      </Step>

      <Step n={3} title="Changing the model and measuring both" figure="groups" passage="5.2" draw={<Groups {...o.groups} />}>
        <p>Qwen3-4B contains 1,152 units called attention heads. Each head computes an output that is added to the model’s internal state for the text, and this affects the answer. The study tested 42 heads on a separate task and selected the eight whose outputs changed the model’s answer most. It then doubled these eight heads, which means it multiplied their outputs by two.</p>
        <p>It did the same with 19 control groups of eight other heads, to see what doubling eight heads does when they have not been selected.</p>
        <p>The pairwise margin measures how much higher the model scores the target than the rival. It is measured in nats, the unit of a natural logarithm. Of the twenty groups, the selected group gave the largest mean margin, {fmt(selected.D)} nats. It also gave {selected.hits} correct answers out of 96, fewer than the unedited model’s {o.groups.unedited.hits}. {number(more)} of the 19 control groups gave more than {selected.hits}.</p>
      </Step>

      <Step n={4} title="Which of the eight heads change the margin" figure="heads" passage="3.2" draw={<Heads {...o.heads} />}>
        <p>The model processes text in 36 layers, one after another, and each layer has 32 attention heads. Four of the selected heads are in layers 21 to 24. The other four are in layers 29 to 35.</p>
        <p>The study doubled each four separately, on the 48 prompts it started with. Doubling the four earlier heads increased the margin by {fmt(early, 3)} nats, which is {percent(early / all)} of the increase from doubling all eight. Doubling the four later heads increased it by {fmt(late, 3)} nats, or {percent(late / all)}.</p>
        <p>The remaining {percent(1 - early / all - late / all)} appears only when all eight are doubled together.</p>
      </Step>

      <Step n={5} title="Marking the answers against swapped targets" figure="swap" passage="2.3" draw={<Swap {...o.swap} />}>
        <p>A model can be correct on one prompt of a pair without using the clue that differs. If it answers Finding Nemo to both prompts, one of the two answers is correct.</p>
        <p>To measure this, the study kept the model’s answers and exchanged the two targets of each pair. It then counted the correct answers again. A model that gave the same answer to both prompts of every pair would have the same count both times.</p>
        <p>The unedited model has {o.swap.before.matched} correct answers with the matched targets and {o.swap.before.swapped} with the swapped targets. The difference shows that many of its answers depend on the clue that differs.</p>
      </Step>

      <Step n={6} title="Multiplying every score by the same number" figure="scale" passage="5.1" draw={<Scale {...o.scale} />}>
        <p>A model’s score for an answer is the logarithm of its probability. The pairwise margin is the difference between two scores. If every score is multiplied by two, every difference doubles, so the margin doubles.</p>
        <p>The order of the sixteen scores stays the same, so the highest one is still the highest and every answer is unchanged. A larger margin can therefore mean only that the model gives more extreme probabilities.</p>
        <p>To allow for this, the study rescales the scores of each group before comparing margins. This method is called temperature scaling. The selected group still has the largest margin afterwards.</p>
      </Step>

      <Step n={7} title="The same comparison on a betting task" figure="bets" passage="6.2" draw={<Bets {...o.bets} />}>
        <p>In a second task the model bets on the food that will be drawn from 100 tickets. In this example 54 tickets say Pizza, 18 say Cake, and fourteen other foods, including Fish, have two each. A correct bet pays 7 for Cake and 4 for any other food.</p>
        <p>Each game is played under two rules. When a miss pays 0, Pizza has the highest expected payout. When a miss pays 3, Cake has the highest. The expected payout is what a bet would earn on average over many draws. A model that used the rule would change its bet.</p>
        <p>The study set the output of one head, number 32.0, to zero. The mean expected payout rose from {fmt(o.bets.before.paid)} to {fmt(o.bets.after.paid)}. Before the change the model bet on Fish {o.bets.before.fish} times, and afterwards never. In {same} of the {pairs} pairs of games it still made the same bet under both rules.</p>
      </Step>

      <Step n={8} title="What the study recommends" passage="7.7" draw={<Changed {...o.changed} />}>
        <p>When the aim is for a model to choose correct answers, the paper recommends reporting top-1 accuracy over all the possible answers together with the pairwise margin. It also recommends counting separately the answers that a change corrects and the answers it makes wrong.</p>
        <p>Doubling the selected group corrected {o.changed.corrected} answers and made {o.changed.errors} others wrong. Pairwise accuracy was 72 out of 96 both times.</p>
        <p>The study tested two models from one family, on prompts written by hand. In the smaller model, Qwen3-1.7B, the selected group came first on both the margin and top-1 accuracy.</p>
      </Step>
    </div>
  );
}

const number = (n: number): string => ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"][n];
