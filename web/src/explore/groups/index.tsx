// Figure 2: twenty groups of eight heads, each doubled in turn, with the pairwise margin and the correct answers of each.
// The page explains the task on one prompt, the two measurements and the edit, then shows the twenty points and one group in full. The 190 comparisons, and the choices a researcher
// makes (which margin, which boards), stand behind the choice over the right-hand column.
import { useCallback, useState } from "react";
import { Fig, fmt, Seg, tip, type Explanation } from "../../chart";
import { useHeads } from "../../study/load";
import type { Row } from "../../study/score";
import { MODEL, topicName } from "../../words";
import type { FigureView, ViewProps } from "../views";
import { Card, Short } from "./Card";
import { Cloud } from "./Cloud";
import { HeadMap, headsOf } from "./HeadMap";
import { against, SELECTED } from "./measures";
import { cap, digitsOf, exampleOf, headline, inText, meaning, nameOf, placeWords, said, some, useChosen, type Chosen, type ModelId } from "./state";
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
    read: <>A point further right has a larger pairwise margin, so the target scores further above the rival on average. A point higher up has more correct answers. The dashed line is the number of correct answers of the unedited model. If a larger margin always came with more correct answers, each point would be higher than every point to its left.</>,
    example: <>{cap(inText(g.arm))} has a pairwise margin of {g.margin.toFixed(d).replace("-", "−")} nats, {placeWords(g.places.margin)} of the twenty, and {g.hits} correct answers, {placeWords(g.places.hits)}. {some(side.above)} of the other groups gave more correct answers and {some(side.below).toLowerCase()} gave fewer.</>,
    care: <>The twenty points are not twenty independent experiments. Some control groups share heads, and all groups were scored on the same prompts. Both models are from one family, and the prompts were written by hand.</>,
  };
}
function explainPairs(c: Chosen): Explanation {
  const { groups, tally } = c.field;
  return {
    shows: <>Twenty groups make 190 pairs of groups. In each pair, one group has the larger pairwise margin. The square shows whether that group also gave more correct answers.</>,
    read: <>The groups are in order of margin, and number 1 has the largest. The row is the group with the larger margin, and the column is the other group. In a dark square, the group with the larger margin gave fewer correct answers.</>,
    example: <>The first square of the top row: {said(groups[0], groups[1], digitsOf(c)).replace(/^./, (s) => s.toLowerCase())}</>,
    care: <>The {tally.fewer} dark squares are not {tally.fewer} independent results. Each group is in 19 pairs, some control groups share heads, and all groups were scored on the same prompts.</>,
  };
}

function Pairs({ f: { c, over, onOver, compare } }: { f: Figure }) {
  const find = (arm: string) => c.field.groups.find((p) => p.arm === arm)!;
  const pair = over.length === 2 ? [find(over[0]), find(over[1])] : !over.length && c.h ? [c.g, c.h] : null;
  const one = over.length === 1 ? find(over[0]) : c.g, side = against(c.field, one.arm);
  return (
    <Fig level={3} title={<>In {c.field.tally.fewer} of the 190 pairs of groups, the one with the larger margin gave fewer correct answers</>} explain={explainPairs(c)}>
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
        <h3>Omit one board (a set of sixteen answers)</h3>
        <Seg label="Board omitted" shown={false} value={c.omit ?? "none"} options={[{ id: "none", label: "None" }, ...c.topics.map((id) => ({ id, label: topicName(id) }))]} onChange={(id) => set({ omit: id === "none" ? undefined : id })} />
      </section>
      <section>
        <h3>Margin with or without temperature scaling</h3>
        <Seg label="Margin" shown={false} value={c.raw ? "raw" : "scaled"} options={[{ id: "scaled", label: "After temperature scaling" }, { id: "raw", label: "As scored" }]} onChange={(x) => set({ x: x === "raw" ? x : undefined })} />
        <p>The number that multiplies a group’s scores on one board is fitted on its scores on the other boards.</p>
      </section>
    </div>
  );
}

const Tabs = ({ f: { c, side, set } }: { f: Figure }) => (
  <Seg<Side> label="Shown beside the drawing" shown={false} value={side} options={[{ id: "group", label: nameOf(c.g.arm) }, { id: "pairs", label: "All pairs of groups" }, { id: "more", label: "Heads and scaling" }]}
    onChange={(see) => set({ see: see === "group" ? undefined : see, h: see === "pairs" ? c.h?.arm : undefined })} />
);
const Beside = ({ f, short }: { f: Figure; short?: boolean }) => <div className="gr__side">{f.side === "group" ? short ? <Short c={f.c} /> : <><Card c={f.c} /><section className="gr__tall"><h4>The layer and number of each of its eight heads</h4><HeadMap c={f.c} over={f.over} /></section></> : f.side === "pairs" ? <Pairs f={f} /> : <More f={f} />}</div>;

function Method({ c }: { c: Chosen }) {
  const e = exampleOf(c.run), name = (r: Row) => r.prompt.names[r.top], x = (r: Row) => fmt(r.margin, 1);
  return (
    <div className="gr__method">
      <section>
        <h3>The task</h3>
        <p>The language model {MODEL[c.m]} was given {c.run.prompts.length} prompts. Each has three clues and sixteen possible answers. The model chooses the answer it scores highest. For the clues <i>{e.clues.join(", ")}</i> the correct answer, called the <b data-is="target">target</b>, is {e.target}. The <b data-is="rival">rival</b> is {e.rival}, which would be correct if <i>{e.clue}</i> were <i>{e.other}</i>.</p>
      </section>
      <section>
        <h3>The two measurements</h3>
        <p>The <b>pairwise margin</b> is how much higher the model scores the target than the rival. A margin of 1 nat means that the target is 2.7 times as probable as the rival. <b>Top-1 accuracy</b> counts the prompts where the target scores highest of all sixteen. The study measures both, because the margin compares only two of the sixteen answers.</p>
        <p>The chart shows the margin {c.raw ? "as scored, without" : "after"} <b>temperature scaling</b>. Temperature scaling multiplies all scores of a group by one number, so that a group does not have a larger margin only because its scores are further apart. It changes no answer.</p>
      </section>
      <section>
        <h3>The edit</h3>
        <p>An <b>attention head</b> is one of the model’s units that carry information from earlier words to later ones. <b>Doubling</b> multiplies a head’s output by two. The study doubled eight heads at a time. The <b>selected group</b> is eight heads {c.m === "new4b" ? "with the largest effect on the model’s answers in a separate task" : "that raised the margin most, one at a time, on earlier prompts"}. The 19 <b>control groups</b> are eight heads picked at random from the same layers, for comparison.</p>
      </section>
      <section>
        <h3>One prompt before and after the edit</h3>
        <p>For <i>{e.clues.join(", ")}</i>, doubling the selected group raised the margin of {e.target} over {e.rival} from {x(e.before)} to {x(e.after)} nats. It also made {name(e.after)} score higher than {e.target}. The model’s answer changed from {name(e.before)}, which is correct, to {name(e.after)}, which is incorrect.</p>
      </section>
    </div>
  );
}

function Page(props: ViewProps) {
  const f = useFigure(props), { c } = f;
  return (
    <div className="gr">
      <Method c={c} />
      <Fig title={<Title c={c} />} explain={explain(c)} sub={meaning(c)}>
        <div className="gr__grid">
          {f.model}<Tabs f={f} />
          <Cloud c={c} over={f.over} onOver={f.onOver} onChoose={f.choose} />
          <Beside f={f} />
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
        sub="The pairwise margin is how much higher the model scores the correct answer, the target, than the rival, which would be correct if one clue were different. Each point is the model after doubling the output of one group of eight attention heads.">
        <Cloud c={c} over={f.over} onOver={f.onOver} onChoose={f.choose} />
        <Tabs f={f} />
        <Beside f={f} short />
      </Fig>
    </div>
  );
}

const view: FigureView = { Page, Panel };
export default view;
