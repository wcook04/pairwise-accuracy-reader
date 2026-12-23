// Figure 3: the eight heads. The wiring diagram with its two controls and the margin of the four settings lead. Under it stand
// the eight heads one at a time, their direct effects, the runs with copied outputs, and the prompts whose answer changes.
import { Fig, fmt, percent, Seg, type Explanation } from "../../chart";
import { useHeads, useRun } from "../../study/load";
import type { FigureView, ViewProps } from "../views";
import { Copied, type Comparison } from "./Copied";
import { Lead } from "./Lead";
import { Rows } from "./Rows";
import { RoundOf, Steps, type Step } from "./Steps";
import { allSettings, changing, copies, headsOf, measure, queryOf, settingOf, type Gain, type Head, type Measured } from "./model";
import "./heads.css";

function useFigure(q: ViewProps["q"]) {
  const run = useRun("rerun"), file = useHeads();
  const all = allSettings(run), heads = headsOf(run, file), setting = settingOf(q);
  const now = measure(run, setting), base = measure(run, { early: 1, late: 1 }), own = measure(run, { ...setting, from: undefined });
  const early = measure(run, { early: 2, late: 1 }), eight = measure(run, { early: 2, late: 2 }), late = measure(run, { early: 1, late: 2 });
  // In the order of their bars, from the unedited model to all eight.
  const four = [base, late, early, eight];
  const pairs: Comparison[] = four.map((own) => ({ own, copied: measure(run, { ...own.setting, from: (3 - own.setting.early) as Gain }) }));
  const head = heads.find((h) => h.id === q.head) ?? heads[0];
  return { all, four, pairs, heads, layers: file.new4b.layers, perLayer: file.new4b.heads, now, base, own, head, share: (early.D - base.D) / (eight.D - base.D), gain: { early: early.D - base.D, late: late.D - base.D, eight: eight.D - base.D }, scores: base.rows.length * base.rows[0].z.length };
}
type Figure = ReturnType<typeof useFigure>;

const ordinary = (g: 1 | 2) => (g === 2 ? "doubled" : "at their normal output");
/** The prompt worked in full, and where it stands in the run. */
const EXAMPLE = "1-early-0";
/** How many heads were tried when the eight were chosen (section 3 of the paper). */
const TRIED = 42;

function example({ base }: Figure) {
  const { prompt, margin } = base.rows.find((r) => r.prompt.id === EXAMPLE)!;
  const twin = base.rows.find((r) => r.prompt.pair === prompt.pair && r.prompt.order === prompt.order && r.prompt.side !== prompt.side)!.prompt;
  const k = prompt.clues.findIndex((c, i) => c !== twin.clues[i]);
  return { prompt, margin, clue: prompt.clues[k], instead: twin.clues[k] };
}
function steps(f: Figure, show: Shown): Step[] {
  const { now, own, base, layers, perLayer, gain, share, heads } = f, { prompt, margin, clue, instead } = example(f);
  const span = (group: Head["group"]) => { const l = heads.filter((h) => h.group === group).map((h) => Number(h.id.split(".")[0])); return `${Math.min(...l)} to ${Math.max(...l)}`; };
  const task: Step = { name: "The task", short: <>The language model Qwen3-4B guesses which of sixteen words is the secret word from three clues. Here the correct answer is <b data-is="target">{prompt.target}</b>.</>, says: <>The language model Qwen3-4B plays <a href="#/">the party game The Chameleon</a>. It has to guess which of sixteen words is the secret word from three clues. The text of one round is called a <b>prompt</b>. For <i>{prompt.clues.join(", ")}</i> the correct answer is <b data-is="target">{prompt.target}</b>.</> };
  const measured: Step = { name: "Metric", short: <>The <b>pairwise margin</b> is how much higher the model scores the correct answer than its rival, here <b data-is="rival">{prompt.rival}</b>: {fmt(margin)} nats, the unit of a natural logarithm. This is the study’s second run of the 48 prompts, so margins differ slightly from the first.</>, says: <>The model gives each name a score, and a higher score means a more probable name. With <i>{instead}</i> in place of <i>{clue}</i> the correct answer would be <b data-is="rival">{prompt.rival}</b>, which is called the rival. The <b>pairwise margin</b> compares these two names only: it is the score of the correct answer minus the score of the rival, here {fmt(margin)} nats in the unedited model.{show !== "copy" && <> At 1 nat the correct answer is about {Math.E.toFixed(1)} times as probable as the rival.</>} The study takes the mean over {base.rows.length} prompts.</> };
  if (show === "copy") {
    const second = ordinary((3 - now.setting.early) as Gain), first = ordinary(now.setting.early), { copied } = f.pairs.find((p) => p.own.arm === own.arm)!;
    return [
      task, measured,
      { name: "Activation patching", short: <>The four late <b>attention heads</b> read a result that already contains the outputs of the four early ones. The study copies outputs to measure how much of the early heads’ effect passes through the late ones.</>, says: <>An <b>attention head</b> is a component of the model that reads the running result and adds its output to it. The four late heads read a result that already contains what the four early heads added. The study copies outputs to measure how much of the early heads’ effect passes through the late ones.</> },
      { name: "Patched outputs", short: <>Each prompt is run twice, with the early heads {first} and then {second}. The late heads’ outputs in the first run are replaced with those of the second.</>, says: <>Each prompt is run twice. In this run the four early heads are {first}, and in the second run {second}. The outputs of the four late heads in this run are replaced with their outputs from the second run. This is called <b>activation patching</b>.</> },
      { name: "Result", says: <>With their own outputs the mean margin is {fmt(own.D, 3)} nats. With the copied outputs it is {fmt(copied.D, 3)}, a change of {fmt(copied.D - own.D, 3, true)}.</> },
      { name: "Interpretation", says: <>If the late heads did not respond to the early ones, copying their outputs would change nothing. The change shows that part of the early heads’ effect on the margin passes through these four late heads. The study did not test other groups of late heads.</> },
    ];
  }
  return [
    task, measured,
    { name: "Intervention", short: <>The study doubled the outputs of eight <b>attention heads</b>, components of the model. It also set the output of each to zero.</>, says: <>The model works through {layers} layers in order, each with {perLayer} <b>attention heads</b>. A head reads the running result and adds its output to it. The study tested {TRIED} heads beforehand and chose the eight that had the largest effect on the model’s answers. Four are in layers {span("early")} and four in layers {span("late")}. <b>Doubling</b> a head multiplies its output by 2. <b>Zeroing</b> a head multiplies its output by 0.</> },
    { name: "Result", short: <>Doubling all eight raised the mean margin by {fmt(gain.eight, 3)} nats, and doubling the early four alone raised it by {fmt(gain.early, 3)}.</>, says: <>Doubling all eight raised the mean margin by {fmt(gain.eight, 3)} nats. Doubling the early four alone raised it by {fmt(gain.early, 3)}, which is {percent(share)} of that, and the late four alone by {fmt(gain.late, 3)}.</> },
    { name: "Interpretation", short: <>The largest margin did not come with the most correct answers: {f.four[3].hits} of {base.rows.length} with all eight doubled, and {f.four[2].hits} with the early four.</>, says: <>Doubling the early four alone gave {percent(share)} of the increase, so of the eight heads these change the margin the most. The largest margin did not come with the most correct answers: with all eight doubled {f.four[3].hits} of {base.rows.length} answers were correct, and with the early four doubled {f.four[2].hits}.</> },
  ];
}
function Example({ f }: { f: Figure }) { const { prompt, top } = f.base.rows.find((r) => r.prompt.id === EXAMPLE)!; return <RoundOf clues={prompt.clues} target={prompt.target} answer={prompt.names[top]} />; }
function finding({ now, base, own }: Figure) {
  const { early, late, from } = now.setting;
  const go = (a: Measured, name = "mean pairwise margin") => `the ${name} from ${fmt(a.D)} to ${fmt(now.D)} nats`;
  if (copies(now.setting)) return <>Copying the late heads’ outputs {now.D > own.D ? "raises" : "lowers"} {go(own, "mean margin")}.</>;
  if (from) return <>Copying from a run with the same setting leaves the mean pairwise margin at {fmt(now.D)} nats.</>;
  if (early === 1 && late === 1) return <>The unedited model has a mean pairwise margin of {fmt(base.D)} nats over the {base.rows.length} prompts.</>;
  return <>Doubling {early === 2 ? (late === 2 ? "all eight heads" : "the four early heads") : "the four late heads"} raises {go(base)}.</>;
}

const leadExplain = ({ now, base, own, scores }: Figure): Explanation => ({
  shows: `The diagram shows how the model turns a prompt into scores for the sixteen answers. The line along the bottom is the running result, which the literature calls the residual stream. The bars show the mean pairwise margin over ${base.rows.length} prompts in the four settings.`,
  read: "A box is one of the eight heads, and a number such as 21.19 means head 19 of layer 21, counting from 0. The thin strips are layers in which nothing is changed. A thick line marked ×2 is an output multiplied by 2. A longer bar is a larger margin. While outputs are copied, a dashed line marks the margin with the heads’ own outputs. The last column counts the prompts on which the correct answer has the highest score of the sixteen, which is called a top-1 hit.",
  example: copies(now.setting)
    ? `Copying alone changes the margin by ${fmt(now.D - own.D, 3, true)} nats, from ${fmt(own.D, 3)} to ${fmt(now.D, 3)}. ${now.hits} of ${now.rows.length} answers are correct with the copy and ${own.hits} without it.`
    : `With ${now.name === "None" ? "no heads" : now.name === "All eight" ? "all eight heads" : `the ${now.name.toLowerCase()} heads`} doubled, the mean margin is ${fmt(now.D)} nats and ${now.hits} of ${now.rows.length} answers are correct. In the unedited model the margin is ${fmt(base.D)} and ${base.hits} answers are correct.`,
  care: `A larger margin does not have to mean more correct answers. Doubling all eight heads gives the largest margin, and doubling the early four gives the most correct answers. The study scored these prompts twice. This figure uses the second run. In the first the unedited model had a mean margin of 7.08 nats. As a check on the method, the study copied the unedited model’s own outputs into it, and all ${scores} scores came out the same.`,
});

function headTitle(h: Head) {
  const by = (x: number) => (Math.abs(x) < 0.005 ? "does not change it" : `${x < 0 ? "lowers" : "raises"} it by ${fmt(Math.abs(x))}`);
  return `Zeroing head ${h.id} ${by(h.zeroed).replace("it", "the mean margin")} nats, and doubling it ${by(h.doubled)}`;
}
const directTitle = (h: Head) => `The output of head ${h.id} itself adds ${fmt(h.direct)} to the correct answer’s score minus the rival’s`;
function headSub(h: Head, direct: boolean) {
  if (direct) return `The direct effect is measured in logits, the scores before they are turned into probabilities. It leaves aside the changes a head causes in later layers. Of what head ${h.id} reads (its attention), ${percent(h.clues, 0)} is on the clues.`;
  const [layer, place] = h.id.split(".");
  return `${h.id} is head ${place} of layer ${layer}, counting from 0. Each row changes one head and leaves the others as they are.`;
}
const copiedExplain = ({ pairs: [{ own, copied }] }: Figure): Explanation => ({
  shows: "Four comparisons, one for each setting of the eight heads. In each, the second run has the other setting of the early heads: doubled where this run has them normal, and normal where this run has them doubled.",
  read: "The open circle is the mean margin when the late heads keep their own outputs. The filled circle is the mean margin when their outputs are copied from the second run. The line between them is the effect of copying alone.",
  example: `With no heads doubled the margin is ${fmt(own.D, 3)} nats. With the late heads’ outputs copied from the run in which the early four are doubled it is ${fmt(copied.D, 3)}.`,
  care: "Copying changes four outputs only. What the early heads add still reaches the scores by every other route.",
});
const rowsExplain = (h: Head): Explanation => ({
  shows: "The study zeroed and then doubled each head alone, with the other seven unchanged, to see how much the margin depends on it. The direct effect (direct logit attribution) is what the head’s own output adds to the correct answer’s score over the rival’s. A logit is a score before it is turned into a probability.",
  read: "The open circle is the change in the margin with the head zeroed, the filled circle with it doubled. Left of 0 the margin is smaller than in the unedited model. The bars for direct effect and attention are measured in the unedited model.",
  example: `Head ${h.id}: ${fmt(h.zeroed, 2, true)} nats when zeroed and ${fmt(h.doubled, 2, true)} nats when doubled.`,
  care: "A head with a small direct effect can still change the margin, because later layers read what it writes. The effects of single heads do not add up to the effect of a group.",
});

function Prompts({ all, now, base }: Figure) {
  const eight = changing(all), others = base.rows.filter((_, i) => !eight.includes(i));
  const rows = eight.map((i) => ({ b: base.rows[i], n: now.rows[i] }));
  const moved = rows.filter(({ b, n }) => b.top !== n.top).length, fixed = rows.filter(({ b, n }) => !b.hit && n.hit).length, broken = rows.filter(({ b, n }) => b.hit && !n.hit).length;
  return (
    <Fig className="hd-prompts" title={moved ? `${now.hits} of ${now.rows.length} answers are correct, and ${base.hits} in the unedited model: ${fixed} corrected, ${broken || "none"} newly wrong` : `${now.hits} of ${now.rows.length} answers are correct in the unedited model`}
      sub={`The model’s answer is the name it gives the highest probability. It differs between settings on these ${eight.length} prompts only.`}
      explain={{
        shows: `The model answers ${now.rows.length} prompts, choosing from sixteen names each time. On ${others.length} of them its answer is the same in all eight settings, and ${others.filter((r) => r.hit).length} of those answers are correct. The table has the other ${eight.length}.`,
        read: "Each row has the three clues, the correct answer, the answer of the unedited model and the answer in the setting chosen above. Correct answers are blue. A plus marks a correction and a minus a new error.",
        example: `For ${rows[2].b.prompt.clues.join(", ")} the unedited model answers ${nameAt(rows[2].b)}. The correct answer is ${rows[2].b.prompt.target}.`,
        care: "In this run the unedited model gives Titanic and Toy Story almost the same probability, so a very small change corrects that answer.",
      }}>
      <table>
        <thead><tr><th>Clues</th><th>Correct answer</th><th>Unedited model</th><th /><th>This setting</th></tr></thead>
        <tbody>
          {rows.map(({ b, n }) => {
            const same = b.top === n.top;
            return (
              <tr key={b.prompt.id} data-same={same || undefined}>
                <td>{b.prompt.clues.join(", ")}</td>
                <td data-hit="">{b.prompt.target}</td>
                <td data-hit={b.hit || undefined}>{nameAt(b)}</td>
                <td className="hd-sign">{same ? "" : n.hit ? "+" : b.hit ? "−" : ""}</td>
                <td data-hit={n.hit || undefined}>{same ? <span>the same</span> : nameAt(n)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Fig>
  );
}
const nameAt = (r: Measured["rows"][number]) => r.prompt.names[r.top];

const SHOWN = [{ id: "each", label: "Each head alone" }, { id: "direct", label: "Direct effect on the scores" }, { id: "copy", label: "Copying outputs between runs (activation patching)" }, { id: "answers", label: "Answers that changed" }] as const;
const SHORT = [SHOWN[0], { id: "copy", label: "Copying outputs between runs" }] as const;
type Shown = (typeof SHOWN)[number]["id"];

function Body({ q, set, panel = false }: ViewProps & { panel?: boolean }) {
  const f = useFigure(q), { heads, layers, four, pairs, now, base, own, head } = f;
  const asked: Shown = now.setting.from ? "copy" : (SHOWN.find((s) => s.id === q.show)?.id ?? "each");
  const show = panel && asked !== "copy" ? "each" : asked;
  // The tab opens on the copied outputs. Leaving it gives the late heads their own outputs again.
  const open = (id: Shown) => set(id === "copy" ? { show: id, ...queryOf({ ...now.setting, from: (3 - now.setting.early) as Gain }) } : { show: id === "each" ? undefined : id, ...queryOf({ ...now.setting, from: undefined }) });
  return (
    <div className={panel ? "hd hd--panel" : "hd"}>
      {!panel && <Steps steps={steps(f, show)} round={<Example f={f} />} />}
      <div className="hd__draw">
        <Fig className="hd__lead" title={panel ? finding(f) : <span className="finding">{finding(f)}</span>} sub={panel ? `The margin is the correct answer’s score minus the rival’s, as a mean over ${base.rows.length} prompts.` : undefined} explain={leadExplain(f)}>
          <Lead {...{ heads, layers, four, now, base, own, set }} clues={example(f).prompt.clues} head={head.id} stacked={panel} />
        </Fig>
        <div className="hd__pick"><Seg<Shown> label="Show" shown={false} value={show} options={panel ? SHORT : SHOWN} onChange={open} /></div>
        {show === "answers" ? <Prompts {...f} />
          : show === "copy" ? <Fig className="hd-each" title="The mean margin with the late heads’ own outputs and with copied outputs" explain={copiedExplain(f)}><Copied pairs={pairs} now={now} set={set} /></Fig>
          : <Fig className="hd-each" title={show === "direct" ? directTitle(head) : headTitle(head)} sub={panel ? "Zeroing multiplies a head’s output by 0, and doubling multiplies it by 2. Each row changes one head." : headSub(head, show === "direct")} explain={rowsExplain(head)}><Rows heads={heads} head={head.id} set={set} more={show === "direct"} /></Fig>}
      </div>
    </div>
  );
}
const Page = (props: ViewProps) => <Body {...props} />;
const Panel = (props: ViewProps) => <Body {...props} panel />;
const view: FigureView = { Page, Panel };
export default view;
