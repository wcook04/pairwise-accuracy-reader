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
        <p>This is a paper by Will Cook from December 2026. Researchers have tested language models by checking whether they prefer the correct answer to one particular wrong answer. In this study, multiplying the outputs of eight small units of a model by two made that preference stronger on average. The model then chose the correct answer out of sixteen {selected.hits} times in 96, down from {o.groups.unedited.hits}.</p>
        <p>This page explains the study in eight steps. Each step links to a figure that you can work through and to the section of the paper it comes from.</p>
      </header>

      <Step n={1} title="The task given to the model" figure="prompt" passage="1.1" draw={<Answers {...o.prompt} />}>
        <p>The study tests a language model called Qwen3-4B. A prompt is the text given to the model. Each prompt here has three clues and a list of sixteen names, and the model has to say which name the clues describe.</p>
        <p>In this prompt the clues are <i>cowboy</i>, <i>pixar</i> and <i>rescue</i>, and the names are films. The correct answer is Toy Story.</p>
        <p>The model gives each film a probability. The film with the highest probability is taken as the model’s answer. Titanic has the highest, {p("Titanic")}, so the model’s answer is wrong.</p>
      </Step>

      <Step n={2} title="Pairwise accuracy and top-1 accuracy" figure="prompt" passage="2.2" draw={<Marks {...o.prompt} />}>
        <p>Each prompt has a paired prompt with one clue changed. If <i>cowboy</i> is changed to <i>clownfish</i>, the correct answer becomes Finding Nemo. For the prompt with <i>cowboy</i>, Toy Story is called the target and Finding Nemo is called the rival.</p>
        <p>A pairwise test compares only the target and the rival. The two prompts differ by one clue, so this comparison shows whether the model uses that clue. Pairwise accuracy is the share of prompts on which the target has the higher probability. Here Toy Story has {p("Toy Story")} and Finding Nemo has {p("Finding Nemo")}, so the prompt counts as correct.</p>
        <p>Top-1 accuracy is the share of prompts on which the target has the highest probability of all sixteen names. Here Titanic is higher, so the same prompt counts as wrong.</p>
      </Step>

      <Step n={3} title="Doubling eight attention heads" figure="groups" passage="5.2" draw={<Groups {...o.groups} />}>
        <p>The study then changed the model. Qwen3-4B is a long calculation made of many small ones. 1,152 of these are called attention heads. Each head produces a list of numbers, its output, which later parts of the calculation use. The study picked eight heads and multiplied their outputs by two. This is called doubling the heads.</p>
        <p>These eight heads are called the selected group. They were chosen on another task, in which the model used a code card to turn a word into a letter, because their outputs had the largest effect on its answer. For comparison, the study also doubled 19 control groups. Each has eight heads picked at random from the same stages of the calculation.</p>
        <p>The pairwise margin measures how much more probable the target is than the rival. Its unit is the nat. At a margin of 0 nats the two are equally probable. Each further nat makes the target about 2.7 times as probable compared with the rival. In step 2 the margin is {fmt(margin)} nats, because Toy Story has {percent(Math.exp(score("Toy Story")))} and Finding Nemo has {percent(Math.exp(score("Finding Nemo")))}.</p>
        <p>The study measured the margin and the correct answers on 96 new prompts. The selected group had the largest mean margin of the twenty groups, {fmt(selected.D)} nats. It had {selected.hits} correct answers, and {number(more).toLowerCase()} of the 19 control groups had more. So the group with the largest margin did not have the most correct answers.</p>
        <p>The unedited model had {o.groups.unedited.hits} correct answers. A fall of {number(o.groups.unedited.hits - selected.hits).toLowerCase()} in 96 is small, so it does not show that doubling these heads makes the model worse. It shows that a much larger margin came without more correct answers.</p>
      </Step>

      <Step n={4} title="Doubling four of the eight heads at a time" figure="heads" passage="3.2" draw={<Heads {...o.heads} />}>
        <p>The study next asked which of the eight heads increase the margin. The model’s calculation has 36 stages, called layers, one after another. Each has 32 heads. The study split the selected heads into the four in the earlier layers and the four in the later layers, and doubled each four separately.</p>
        <p>This test used the 48 prompts that the study began with. Doubling all eight heads raised the mean margin by {fmt(all, 3)} nats there, about twice the rise on the 96 new prompts in step 3. Doubling only the four earlier heads raised it by {fmt(early, 3)} nats. Doubling only the four later heads raised it by {fmt(late, 3)} nats. So the four earlier heads alone produce nearly all of the increase.</p>
      </Step>

      <Step n={5} title="Testing whether the answers depend on the clue that differs" figure="swap" passage="2.3" draw={<Swap {...o.swap} />}>
        <p>The two prompts of a pair differ in one clue and have different correct answers. A model that ignores this clue can still get one of them right. Suppose that it answers Finding Nemo to both prompts. The answer is wrong for <i>cowboy</i> and correct for <i>clownfish</i>. The table shows this made-up case.</p>
        <p>The study therefore marked every answer twice. The first time it used the correct answer to the prompt itself, called the matched target. The second time it used the correct answer to the other prompt of the pair, called the swapped target. A model that ignored the clue would give the same answer to both prompts of every pair, and the two counts would be equal.</p>
        <p>On the 96 new prompts, the unedited model gave the matched target {o.swap.before.matched} times and the swapped target {o.swap.before.swapped} times. The difference is {o.swap.before.matched - o.swap.before.swapped}, so many of its answers depend on the clue. With the selected group doubled, the counts were {o.swap.after.matched} and {o.swap.after.swapped}. The difference is {o.swap.after.matched - o.swap.after.swapped}, which is {number(o.swap.after.matched - o.swap.after.swapped - o.swap.before.matched + o.swap.before.swapped).toLowerCase()} more, although fewer answers were correct.</p>
      </Step>

      <Step n={6} title="Checking whether larger scores alone explain the larger margin" figure="scale" passage="5.1" draw={<Scale {...o.prompt} />}>
        <p>A margin can also grow while every answer stays the same. The model has a score for each answer, which is the natural logarithm of its probability. A probability of 100% has a score of 0. Each time a probability is divided by about 2.7, its score falls by 1. The margin is the target’s score minus the rival’s score.</p>
        <p>The table multiplies every score by two. The margin of Toy Story over Finding Nemo goes from {fmt(margin)} to {fmt(2 * margin)} nats. Titanic still has the highest score, so the model’s answer is still Titanic.</p>
        <p>The study checked whether this was the only reason for the larger margin of the selected group. It multiplied all the scores of each group by one number, chosen to give the correct answers the highest scores on average. This is called temperature scaling, and it removes the differences in margin that come only from the size of the scores. The margins are smaller after it. The unedited model has {fmt(o.groups.unedited.scaled)} nats, the selected group {fmt(selected.scaled)}, and the highest of the control groups {fmt(Math.max(...controls.map((c) => c.scaled)))}. The selected group still has the largest margin, so larger scores alone do not explain it.</p>
      </Step>

      <Step n={7} title="Setting one head to zero in a betting task" figure="bets" passage="6.2" draw={<Bets {...o.bets} />}>
        <p>The study then asked the same question of a second task: can an average result improve although the model does not use the information that it is given? In this task 100 tickets each carry the name of a food, and one ticket is drawn at random. The model is told how many tickets each food has and what a bet pays, and it bets on one food. In the example, 54 tickets say Pizza, 18 say Cake, and fourteen other foods, including Fish, have two each. A correct bet on Cake pays 7 points. A correct bet on any other food pays 4 points.</p>
        <p>Each game is played twice, with a different rule for wrong bets. Under the first rule a wrong bet pays 0 points, and Pizza earns the most on average. Under the second a wrong bet pays 3 points, and Cake earns the most. A model that used the rule would change its bet.</p>
        <p>The study set the output of one head to zero. It is head 0 of layer 32, written 32.0, and it was chosen from 224 heads because removing it helped the bets most. The average payout, over both rules, rose from {fmt(o.bets.before.paid)} to {fmt(o.bets.after.paid)} points. The model had bet on Fish, which has only two tickets, {o.bets.before.fish} times, and it stopped doing so.</p>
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
