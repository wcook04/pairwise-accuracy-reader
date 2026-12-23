// Figure 4: matched and swapped targets. The model's answers stay as they are, and each pair of prompts is marked twice.
import { Fig, fmt, Seg, type Explanation } from "../../chart";
import { RoundOf, Steps, type Step } from "../heads/Steps";
import type { FigureView, ViewProps } from "../views";
import { Pair, PairTable } from "./Pair";
import { Scale } from "./Scale";
import { ARM, half, headline, meaning, modelOf, pairOf, result, sameAnswer, together, useChosen, type Chosen, type See, type SetId } from "./state";
import { encode, split, type Arm } from "./swaps";
import { Tiles } from "./Tiles";
import "./swap.css";

const SETS: { id: SetId; label: string }[] = [{ id: "original", label: "48 original" }, { id: "new4b", label: "96 new" }, { id: "new17b", label: "96 new, Qwen3-1.7B" }];

function useFigure({ q, set }: ViewProps) {
  const c = useChosen(q);
  const flip = (i: number) => c.flips.map((f, k) => (k === i ? !f : f));
  return {
    c, set,
    prompts: <Seg<SetId> label="Prompts" value={c.set} options={SETS} onChange={(id) => set({ set: id === "original" ? undefined : id, pair: undefined, flip: undefined })} />,
    model: <Seg<Arm> label="Model" value={c.arm} options={(["unedited", "doubled"] as const).map((id) => ({ id, label: ARM[id] }))} onChange={(arm) => set({ arm: arm === "doubled" ? undefined : arm })} />,
    swap: () => set({ flip: encode(flip(c.at)) }),
    show: (i: number) => set({ pair: c.study.pairs[i].key }),
    press: (i: number) => set({ pair: c.study.pairs[i].key, flip: encode(flip(i)) }),
    flips: (f: boolean[]) => set({ flip: encode(f) }),
  };
}
type Figure = ReturnType<typeof useFigure>;

function explain(c: Chosen): Explanation {
  const { study, side } = c, t = side.totals, { answers, targets } = pairOf(c, c.at);
  return {
    shows: <>The {study.run.prompts.length} prompts form {study.pairs.length} pairs. The two prompts of a pair differ in one clue and have different targets. The study scores the model’s two answers twice, first against the matched targets and then with the two targets swapped. The model is not run again, and its answers do not change.</>,
    read: <>An answer is correct when it is the same as the target beside it. Under “Show all pairs”, the first number of a square is the count against the matched targets and the second is the count against the swapped targets. In the chart, the bar between the two marks of a model is longer when its answers depend more on the clue that changes.</>,
    example: <>For the targets {targets[0]} and {targets[1]}, the model answered {answers[0]} and {answers[1]}. That is {side.orders[c.at].kept} correct against the matched targets and {side.orders[c.at].swapped} against the swapped targets. Over all pairs the counts are {t.matched} and {t.swapped}.</>,
    care: <>A low count against the swapped targets is not a fault of the model. An answer that is correct for its own prompt is always incorrect for the other prompt. The largest total chooses the better assignment for each pair after seeing the answers, so it is a limit and could not be used as a method.</>,
  };
}

function Method({ f: { c, show } }: { f: Figure }) {
  const same = sameAnswer(c), twin = same < 0 ? null : pairOf(c, same);
  const { study, set, at } = c, { a, b, targets, clue } = pairOf(c, at), n = study.run.prompts.length;
  const steps: Step[] = [
    { name: "The task", short: <>{modelOf(set)} is a language model. The {n} prompts form pairs that differ in one clue. With <i>{a.prompt.clues[clue]}</i> the target is {targets[0]}, and with <i>{b.prompt.clues[clue]}</i> it is {targets[1]}.</>, says: <>The language model {modelOf(set)} played {n} rounds of <a href="#/">the party game The Chameleon</a>. In each it has to guess which of sixteen words is the secret word from three clues. The text of a round is called a prompt, and the secret word is called the <b data-is="target">target</b>. The prompts form {study.pairs.length} pairs. The two prompts of a pair differ in one clue. In the pair shown here, the target is {targets[0]} when the clue is <i>{a.prompt.clues[clue]}</i>, and {targets[1]} when it is <i>{b.prompt.clues[clue]}</i>.</> },
    { name: "Matched and swapped targets", short: <>Each answer is scored against its own prompt’s target, the <b>matched target</b>, and then against the other prompt’s, the <b>swapped target</b>.</>, says: <>The study first scores each answer against the target of its own prompt, its <b>matched target</b>. This count is the usual <span className="sw-one">top-1</span> accuracy. It then exchanges the two targets of each pair and scores the same answers again, against the <b>swapped targets</b>.</> },
    { name: "Purpose of the swapped targets", short: <>A model that ignored the clue that changes would have the same count both times. A larger difference means that more answers depend on it.</>, says: <>A model can be correct without using the clue that changes. {twin && <>For the pair <button type="button" onClick={() => show(same)}>{twin.targets.join(" and ")}</button>, the clues are <i>{twin.a.prompt.clues.join(", ")}</i> and <i>{twin.b.prompt.clues.join(", ")}</i>. The model{c.arm === "doubled" ? " after doubling" : ""} answered {twin.answers[0]} to both prompts. {twin.answers[0]} is the target of one of the two prompts, so one answer is correct, and one is still correct after the targets are swapped. </>}If the model gave one answer to both prompts of every pair, the two counts would be equal. The larger their difference, the more often the model changed its answer to fit the clue.</> },
    { name: "The edit and its result", says: <><b>Doubling</b> multiplies the outputs of eight <b>attention heads</b>, components of the model, by two. {result(c)}</> },
    { name: "Interpretation", says: <>{together(c)}</> },
  ];
  return <Steps steps={steps} round={<RoundOf clues={a.prompt.clues} target={targets[0]} answer={pairOf(c, at).answers[0]} />} />;
}

function Random({ c }: { c: Chosen }) {
  const { M, R, B } = split(c.study), { unedited: u, doubled: d } = c.study, f = (x: number) => (Number.isInteger(x) ? fmt(x, 0, true) : fmt(x, 1, true));
  return (
    <div className="sw-random"><h3>Random assignment</h3><p>
      In <b>random assignment</b>, the targets of each pair are swapped with probability one half. The bars in the chart show the probability of each total. The expected total is halfway between the matched and the swapped count. The <b>matching benefit</b> is the matched count minus this expected count: {half(u.totals.benefit)} for the unedited model and {half(d.totals.benefit)} after doubling.
    </p><p>Doubling changed the matched count by {f(M)} <small>(ΔM)</small>. This is the change of {f(R)} in the expected count under random assignment <small>(ΔR)</small> plus the change of {f(B)} in the matching benefit <small>(ΔB)</small>.</p></div>
  );
}

const Totals = ({ c }: { c: Chosen }) => <section className="sw-totals"><h3>Correct answers of the model before and after doubling</h3><Scale c={c} /></section>;

function Side({ f: { c, set, press, flips } }: { f: Figure }) {
  return (
    <section className="sw-side">
      <Seg<See> label="Shown beside the pair" shown={false} value={c.see} options={[{ id: "pair", label: "This pair" }, { id: "pairs", label: `Show all ${c.study.pairs.length} pairs` }, { id: "random", label: "Random assignment" }]} onChange={(see) => set({ see: see === "pair" ? undefined : see })} />
      {c.see === "pair" ? <div><h3>This pair before and after doubling</h3><PairTable c={c} /></div> : c.see === "pairs" ? <Tiles c={c} onPress={press} onFlips={flips} /> : <Random c={c} />}
    </section>
  );
}

function Page(props: ViewProps) {
  const f = useFigure(props), { c } = f;
  return (
    <div className="sw">
      <Method f={f} />
      <Fig title={<span className="finding">{headline(c)}</span>} sub={meaning(c)} explain={explain(c)}>
        <div className="sw__controls">{f.prompts}{f.model}</div>
        <div className="sw__grid" data-see={c.see}>
          <Pair c={c} onSwap={f.swap} />
          <Side f={f} />
          <Totals c={c} />
        </div>
      </Fig>
    </div>
  );
}

function Panel(props: ViewProps) {
  const f = useFigure(props), { c } = f;
  return (
    <div className="sw sw--panel">
      <Fig title={<span className="finding">{headline(c)}</span>} explain={explain(c)}
        sub="Matched: each answer is scored against the target of its own prompt. Swapped: it is scored against the target of the paired prompt.">
        <div className="sw__controls">{f.prompts}{f.model}</div>
        <Pair c={c} onSwap={f.swap} />
        <Side f={f} />
        <Totals c={c} />
      </Fig>
    </div>
  );
}

const view: FigureView = { Page, Panel };
export default view;
