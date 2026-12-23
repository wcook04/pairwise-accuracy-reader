// Figure 2: twenty groups of eight heads, each doubled in turn, with the pairwise margin and the correct answers of each.
// The page explains the task on one prompt, the two measurements and the edit, then shows the twenty points and one group in full. The 190 comparisons, and the choices a researcher
// makes (which margin, which boards), stand behind the choice over the right-hand column.
import { useCallback, useState } from "react";
import { Fig, fmt, Seg, tip, type Explanation } from "../../chart";
import { useHeads } from "../../study/load";
import type { Row } from "../../study/score";
import { MODEL, topicName } from "../../words";
import { RoundOf, Steps, type Step } from "../heads/Steps";
import type { FigureView, ViewProps } from "../views";
import { Card, Short } from "./Card";
import { Cloud } from "./Cloud";
import { HeadMap, headsOf } from "./HeadMap";
import { against, fieldOf, SELECTED } from "./measures";
import { cap, digitsOf, exampleOf, headline, inText, meaning, placeWords, said, some, useChosen, type Chosen, type ModelId } from "./state";
import { Triangle } from "./Triangle";
import "./groups.css";

const MODELS = [{ id: "new4b", label: MODEL.new4b }, { id: "new17b", label: `${MODEL.new17b} (smaller)` }] as const;
const SIDES = ["group", "pairs", "more"] as const;
type Side = (typeof SIDES)[number];

function useFigure({ q, set }: ViewProps) {
  const c = useChosen(q);
  const [over, setOver] = useState<readonly string[]>([]);
  const onOver = useCallback((arms: readonly string[]) => setOver((was) => (was.join() === arms.join() ? was : arms)), []);
  const only = (arm: string) => (arm === SELECTED ? undefined : arm);
  const side: Side = SIDES.find((s) => s === q.see) ?? (c.h ? "pairs" : "group");
  return {
    c, over, onOver, side, set,
    model: <Seg<ModelId> label="Model" value={c.m} options={MODELS} onChange={(m) => { setOver([]); tip.hide(); set({ m: m === "new4b" ? undefined : m, g: undefined, h: undefined }); }} />,
    choose: (arm: string) => set({ g: only(arm), h: undefined }),
    compare: (a: string, b: string) => set(c.g.arm === b ? { h: a, see: "pairs" } : { g: only(a), h: b, see: "pairs" }),
  };
}
type Figure = ReturnType<typeof useFigure>;

const Title = ({ c }: { c: Chosen }) => <span className="finding">{headline(c)}</span>;

function explain(c: Chosen): Explanation {
  const { field, g } = c, d = digitsOf(c), side = against(field, g.arm);
  return {
    shows: <>The study doubled eight attention heads at a time and scored the same {field.n} prompts after each edit. One point is one group of eight heads. There are twenty: the selected group and 19 control groups.</>,
    read: <>A point further right has a larger pairwise margin, so on average the difference between the target’s score and the rival’s is larger. A point higher up has more correct answers. The dashed line is the number of correct answers of the unedited model. If a larger margin always came with more correct answers, each point would be higher than every point to its left.</>,
    example: <>{cap(inText(g.arm))} has a pairwise margin of {g.margin.toFixed(d).replace("-", "−")} nats, {placeWords(g.places.margin)} of the twenty, and {g.hits} correct answers, {placeWords(g.places.hits)}. {some(side.above)} of the other groups gave more correct answers and {some(side.below).toLowerCase()} gave fewer. A prompt on which the target scores higher than the rival is called a pairwise win. {cap(inText(g.arm))} has {g.wins} pairwise wins, {placeWords(g.places.wins)} of the twenty, and the unedited model has {field.unedited.wins}.</>,
    care: <>The twenty points are not twenty independent experiments. Some control groups share heads, and all groups were scored on the same prompts. Both models are from one family, and the prompts were written by hand.</>,
  };
}
function explainPairs(c: Chosen): Explanation {
  const { groups, tally } = c.field;
  return {
    shows: <>Twenty groups make 190 pairs of groups. In each pair, one group has the larger pairwise margin. The square shows whether that group also gave more correct answers.</>,
    read: <>The groups are in order of margin, and number 1 has the largest. The row is the group with the larger margin, and the column is the other group. In the squares that the key calls “fewer correct answers”, the group with the larger margin gave fewer correct answers.</>,
    example: <>The first square of the top row: {said(groups[0], groups[1], digitsOf(c)).replace(/^./, (s) => s.toLowerCase())}</>,
    care: <>These {tally.fewer} squares are not {tally.fewer} independent results. Each group is in 19 pairs, some control groups share heads, and all groups were scored on the same prompts.</>,
  };
}

function Pairs({ f: { c, over, onOver, compare } }: { f: Figure }) {
  const find = (arm: string) => c.field.groups.find((p) => p.arm === arm)!;
  const pair = over.length === 2 ? [find(over[0]), find(over[1])] : !over.length && c.h ? [c.g, c.h] : null;
  const one = over.length === 1 ? find(over[0]) : c.g, side = against(c.field, one.arm);
  return (
    <Fig level={3} title={<>In {c.field.tally.fewer} of the 190 pairs of groups, the one with the larger margin gave fewer correct answers</>} explain={explainPairs(c)}
      sub={`The margins are ${c.raw ? "as measured. After" : "after temperature scaling. As measured"}${c.raw ? " temperature scaling" : ""}, the number is ${fieldOf(c.run, !c.raw, c.omit).tally.fewer}.`}>
      <Triangle c={c} over={over} onOver={onOver} onChoose={compare} />
      <p className="gr__said" aria-live="polite">
        {pair ? said(pair[0], pair[1], digitsOf(c)) : <>The outlined squares compare {inText(one.arm)} with each other group. {some(side.above)} of the 19 gave more correct answers.</>}
      </p>
    </Fig>
  );
}

function More({ f: { c, over, set } }: { f: Figure }) {
  const heads = useHeads()[c.m], all = [SELECTED, ...Object.keys(heads.controls)].flatMap((arm) => headsOf(heads, arm));
  return (
    <div className="gr__extra">
      <section>
        <h3>The eight heads of {inText(over.length === 1 ? over[0] : c.g.arm)}</h3>
        <p>{MODEL[c.m]} has {heads.layers} layers with {heads.heads} attention heads in each. Every group has the same number of heads in each layer. The twenty groups use {new Set(all).size} different heads, so some control groups share heads.</p>
        <HeadMap c={c} over={over} />
      </section>
      <section>
        <h3>Leave out one board</h3>
        <p>A board is a list of sixteen possible answers on one topic. Leaving out its prompts shows whether the result depends on that topic.</p>
        <Seg label="Board omitted" shown={false} value={c.omit ?? "none"} options={[{ id: "none", label: "None" }, ...c.topics.map((id) => ({ id, label: topicName(id) }))]} onChange={(id) => set({ omit: id === "none" ? undefined : id })} />
      </section>
    </div>
  );
}

/** Which margin the axis shows, with the reason for temperature scaling when it is chosen. */
function Margin({ f: { c, set } }: { f: Figure }) {
  const of = (raw: boolean) => fmt(fieldOf(c.run, raw, c.omit).groups.find((g) => g.arm === c.g.arm)!.margin, raw ? 2 : digitsOf({ m: c.m, raw }));
  return (
    <div className="gr__margin">
      <Seg label="Margin" value={c.raw ? "raw" : "scaled"} options={[{ id: "raw", label: "As measured" }, { id: "scaled", label: "After temperature scaling" }]} onChange={(x) => set({ x: x === "scaled" ? x : undefined })} />
      {!c.raw && <p>Multiplying every score by one number above 1 raises the margin and changes no answer. <b>Temperature scaling</b> removes this effect: it multiplies the scores of each group by the one number that makes its probabilities fit the correct answers best. The number for each board is fitted on the other boards. The margins become smaller. For {inText(c.g.arm)}, {of(true)} nats becomes {of(false)}.</p>}
    </div>
  );
}

const Tabs = ({ f: { c, side, set } }: { f: Figure }) => (
  <Seg<Side> label="Shown beside the drawing" shown={false} value={side} options={[{ id: "group", label: "The chosen group" }, { id: "pairs", label: "Every two groups compared" }, { id: "more", label: "Where the heads are, and leaving out a board" }]}
    onChange={(see) => set({ see: see === "group" ? undefined : see, h: see === "pairs" ? c.h?.arm : undefined })} />
);
const Beside = ({ f, short }: { f: Figure; short?: boolean }) => <div className="gr__side">{f.side === "group" ? short ? <Short c={f.c} /> : <><Card c={f.c} /><section className="gr__tall"><h4>The layer and number of each of its eight heads</h4><HeadMap c={f.c} over={f.over} /></section></> : f.side === "pairs" ? <Pairs f={f} /> : <More f={f} />}</div>;

function Method({ c }: { c: Chosen }) {
  const e = exampleOf(c.run), { layers, heads } = useHeads()[c.m], name = (r: Row) => r.prompt.names[r.top], x = (r: Row) => fmt(r.margin, 1);
  const steps: Step[] = [
    { name: "The task", short: <>The language model {MODEL[c.m]} guesses which of sixteen words is the secret word from three clues. The correct answer here, the <b data-is="target">target</b>, is {e.target}. The <b data-is="rival">rival</b>, {e.rival}, would be correct if <i>{e.clue}</i> were <i>{e.other}</i>.</>, says: <>The language model {MODEL[c.m]} played {c.run.prompts.length} rounds of <a href="#/">the party game The Chameleon</a>. In each it has to guess which of sixteen words is the secret word from three clues. Its answer is the word it scores highest. For the clues <i>{e.clues.join(", ")}</i> the correct answer, called the <b data-is="target">target</b>, is {e.target}. The <b data-is="rival">rival</b> is {e.rival}, which would be correct if <i>{e.clue}</i> were <i>{e.other}</i>.</> },
    { name: "The two measurements", short: <>The <b>pairwise margin</b> is how much higher the model scores the target than the rival, in nats, the unit of a natural logarithm. <b>Top-1 accuracy</b> counts the prompts where the target scores highest of all sixteen.</>, says: <>The <b>pairwise margin</b> is how much higher the model scores the target than the rival. A margin of 1 nat means that the target is 2.7 times as probable as the rival. <b>Top-1 accuracy</b> counts the prompts where the target scores highest of all sixteen. The study measures both, because the margin compares only two of the sixteen answers.</> },
    { name: "The edit", short: <><b>Doubling</b> multiplies the outputs of eight <b>attention heads</b>, components of the model, by two. The <b>selected group</b> was chosen in an earlier test. The 19 <b>control groups</b> were picked at random.</>, says: <>{MODEL[c.m]} works through the text in {layers} stages, called <b>layers</b>. Each layer has {heads} <b>attention heads</b>, components that carry information from earlier words to later ones. <b>Doubling</b> multiplies a head’s output by two. The study doubled eight heads at a time. The <b>selected group</b> is eight heads {c.m === "new4b" ? "that had the largest effect on the model’s answers in an earlier test" : "that raised the margin most when each was doubled alone, on 48 earlier prompts"}. The 19 <b>control groups</b> are eight heads picked at random from the same layers, for comparison.</> },
    { name: "One prompt before and after the edit", short: <>Doubling the selected group raised the margin of {e.target} over {e.rival} from {x(e.before)} to {x(e.after)} nats. The answer changed from {name(e.before)}, which is correct, to {name(e.after)}, which is incorrect.</>, says: <>For <i>{e.clues.join(", ")}</i>, doubling the selected group raised the margin of {e.target} over {e.rival} from {x(e.before)} to {x(e.after)} nats. It also made {name(e.after)} score higher than {e.target}. The model’s answer changed from {name(e.before)}, which is correct, to {name(e.after)}, which is incorrect.</> },
  ];
  return <Steps steps={steps} round={<RoundOf clues={e.clues} target={e.target} answer={name(e.before)} />} />;
}

function Page(props: ViewProps) {
  const f = useFigure(props), { c } = f;
  return (
    <div className="gr">
      <Method c={c} />
      <Fig title={<Title c={c} />} explain={explain(c)} sub={meaning(c)}>
        <div className="gr__grid">
          <div className="gr__lead">{f.model}<Cloud c={c} over={f.over} onOver={f.onOver} onChoose={f.choose} /><Margin f={f} /></div>
          <div className="gr__beside"><Tabs f={f} /><Beside f={f} /></div>
        </div>
      </Fig>
    </div>
  );
}

function Panel(props: ViewProps) {
  const f = useFigure(props), { c } = f;
  return (
    <div className="gr gr--panel">
      <Fig title={<Title c={c} />} explain={explain(c)} controls={f.model}
        sub="One point is the model after doubling the output of one group of eight attention heads.">
        <Cloud c={c} over={f.over} onOver={f.onOver} onChoose={f.choose} />
        <Margin f={f} />
        <Tabs f={f} />
        <Beside f={f} short />
      </Fig>
    </div>
  );
}

const view: FigureView = { Page, Panel };
export default view;
