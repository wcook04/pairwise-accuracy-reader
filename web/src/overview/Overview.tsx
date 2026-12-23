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
  const score = (name: string) => Math.log(o.prompt.before.find((f) => f.name === name)!.p), margin = score("Toy Story") - score("Finding Nemo");
  return (
    <div className="over">
      <header className="over__top">
        <h1>{PAPER}</h1>
        <p>This is a paper by Will Cook from December 2026. Researchers have tested language models by checking whether they prefer the correct answer to one particular wrong answer. In this study, a change to a model made that preference larger, and the model then chose the correct answer out of sixteen less often: {selected.hits} times in 96, down from {o.groups.unedited.hits}.</p>
        <p>This page explains the study in eight steps. Each step links to a figure that you can work through and to the section of the paper it comes from.</p>
      </header>

      <Step n={1} title="The task given to the model" figure="prompt" passage="1.1" draw={<Answers {...o.prompt} />}>
        <p>The study tests a language model called Qwen3-4B. A prompt is the text given to the model. Each prompt here has three clues and a list of sixteen names, and the model has to say which name the clues describe.</p>
        <p>In this prompt the clues are <i>cowboy</i>, <i>pixar</i> and <i>rescue</i>, and the names are films. The correct answer is Toy Story.</p>
        <p>The model gives each film a probability. The film with the highest probability is taken as the model’s answer. Titanic has the highest, {p("Titanic")}, so the model’s answer is wrong.</p>
      </Step>

      <Step n={2} title="Pairwise accuracy and top-1 accuracy" figure="prompt" passage="2.2" draw={<Marks {...o.prompt} />}>
        <p>Each prompt has a paired prompt with one clue changed. If <i>cowboy</i> is changed to <i>clownfish</i>, the correct answer becomes Finding Nemo. For the first prompt, Toy Story is called the target and Finding Nemo is called the rival.</p>
        <p>A pairwise test compares only the target and the rival. The two prompts differ by one clue, so this comparison shows whether the model uses that clue. Pairwise accuracy is the share of prompts on which the target has the higher probability. Here Toy Story has {p("Toy Story")} and Finding Nemo has {p("Finding Nemo")}, so the prompt counts as correct.</p>
        <p>Top-1 accuracy is the share of prompts on which the target has the highest probability of all sixteen names. Here Titanic is higher, so the same prompt counts as wrong.</p>
      </Step>

      <Step n={3} title="Doubling eight attention heads" figure="groups" passage="5.2" draw={<Groups {...o.groups} />}>
        <p>The study then changed the model. Qwen3-4B is a long calculation made of many small ones. 1,152 of these are called attention heads. Each head produces a list of numbers, its output, which later parts of the calculation use. The study picked eight heads and multiplied their outputs by two. This is called doubling the heads.</p>
        <p>The eight heads, called the selected group, were chosen on a different task because their outputs had the largest effect on the model’s answer there. For comparison, the study also doubled 19 control groups. Each has eight heads picked at random from the same layers of the model.</p>
        <p>The pairwise margin says how far the target is ahead of the rival. A margin of 1 nat means that the target has about 2.7 times the probability of the rival, as Toy Story has in step 2 ({p("Toy Story")} and {p("Finding Nemo")}). A margin of 2 nats means about 7.4 times.</p>
        <p>The study measured both on 96 new prompts, none of which had been used before. The selected group had the largest mean margin of the twenty groups, {fmt(selected.D)} nats. It had {selected.hits} correct answers, and the unedited model had {o.groups.unedited.hits}. {number(more)} of the 19 control groups had more correct answers than the selected group. So the group with the largest margin did not have the most correct answers.</p>
      </Step>

      <Step n={4} title="Doubling four of the eight heads at a time" figure="heads" passage="3.2" draw={<Heads {...o.heads} />}>
        <p>The study next asked which of the eight heads increase the margin. The model’s calculation has 36 stages called layers, one after another, with 32 heads in each. Four of the selected heads are in layers 21 to 24, and the other four are in layers 29 to 35.</p>
        <p>The study doubled each four separately. This test used the 48 prompts that the study began with, so its numbers differ from those in step 3, which come from the 96 new prompts.</p>
        <p>Doubling all eight heads increased the mean margin by {fmt(all, 3)} nats. Doubling only the four earlier heads increased it by {fmt(early, 3)} nats, which is {percent(early / all)} of that. Doubling only the four later heads increased it by {fmt(late, 3)} nats, which is {percent(late / all)}. The remaining {percent(1 - early / all - late / all)} appears only when all eight are doubled together. So nearly all of the increase can be produced by the four earlier heads alone.</p>
      </Step>

      <Step n={5} title="Marking the answers against swapped targets" figure="swap" passage="2.3" draw={<Swap {...o.swap} />}>
        <p>A model can be correct on one prompt of a pair without using the clue that differs. Suppose it answered Finding Nemo to both prompts. One of the two answers would be correct. The table shows this made-up case.</p>
        <p>To find out how often correct answers depend on the clue, the study kept the model’s answers and exchanged the two targets of each pair. It then counted the correct answers again. If a model gave the same answer to both prompts of every pair, the two counts would be equal.</p>
        <p>On the 96 new prompts the unedited model has {o.swap.before.matched} correct answers with the matched targets and {o.swap.before.swapped} with the swapped targets, a difference of {o.swap.before.matched - o.swap.before.swapped}. With the selected group doubled, the counts are {o.swap.after.matched} and {o.swap.after.swapped}, a difference of {o.swap.after.matched - o.swap.after.swapped}. So after doubling, the answers depended slightly more on the clue that differs, although fewer of them were correct.</p>
      </Step>

      <Step n={6} title="Multiplying every score by the same number" figure="scale" passage="5.1" draw={<Scale {...o.prompt} />}>
        <p>This step shows one way in which the margin can grow while every answer stays the same. The model’s score for an answer is the natural logarithm of its probability. A probability of 100% has a score of 0, and smaller probabilities have scores further below 0. The margin is the target’s score minus the rival’s score.</p>
        <p>The table multiplies every score by two. The margin of Toy Story over Finding Nemo goes from {fmt(margin)} to {fmt(2 * margin)} nats. Titanic still has the highest score, so the model’s answer is still Titanic. The same happens on every prompt.</p>
        <p>Doubling a group of heads might increase the margin only in this way. To check, the study found, for each group, the one number to multiply all its scores by that made the model’s probabilities fit the correct answers best. This is called temperature scaling. After it, the selected group still had the largest margin, {fmt(selected.scaled)} nats, and the highest control group had {fmt(Math.max(...controls.map((c) => c.scaled)))}.</p>
      </Step>

      <Step n={7} title="Setting one head to zero in a betting task" figure="bets" passage="6.2" draw={<Bets {...o.bets} />}>
        <p>The study also checked whether a better average result can hide the fact that a model isn’t using the information it is given. In this second task the model bets on the food that will be drawn from 100 tickets. In the example, 54 tickets say Pizza, 18 say Cake, and fourteen other foods, including Fish, have two each. A correct bet pays 7 points for Cake and 4 points for any other food.</p>
        <p>Each game is played twice, with one rule changed. When a wrong bet pays 0 points, Pizza earns the most on average. When a wrong bet pays 3 points, Cake earns the most. A model that used this rule would change its bet.</p>
        <p>The study tested 224 heads and chose the one whose removal helped the bets most: layer 32, head 0, written 32.0. It isn’t one of the eight heads in step 3. Setting its output to zero raised the average payout from {fmt(o.bets.before.paid)} to {fmt(o.bets.after.paid)} points. The model had bet on Fish, which has only two tickets, {o.bets.before.fish} times, and it stopped doing so.</p>
        <p>In {same} of the {pairs} pairs of games it still made the same bet under both rules. So the higher payout does not show that the model had begun to use the rule.</p>
      </Step>

      <Step n={8} title="What changed, and what the paper recommends" passage="7.7" draw={<Changed {...o.changed} />}>
        <p>On the 96 new prompts, doubling the selected group corrected {o.changed.corrected} answers and made {o.changed.errors} others wrong. Pairwise accuracy was 72 out of 96 before and after, so it showed no change, and the mean margin increased. Only top-1 accuracy showed that the model had fewer correct answers.</p>
        <p>When the aim is for a model to choose correct answers, the paper recommends reporting top-1 accuracy over all the possible answers together with the pairwise margin. It also recommends counting separately the answers that a change corrects and the answers it makes wrong.</p>
        <p>The result was different in a smaller model, Qwen3-1.7B. There the selected group had both the largest margin and the most correct answers of its twenty groups. The study tested only these two models, which belong to one family, on prompts written by hand.</p>
      </Step>
    </div>
  );
}

const number = (n: number): string => ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"][n];
