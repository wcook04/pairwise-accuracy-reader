// Two pieces of arithmetic on the measured log probabilities. All sixteen multiplied by one number: the pairwise margin changes
// and the answer cannot. One other answer changed: the answer can change and the pairwise margin cannot.
import { useEffect, useRef } from "react";
import { Fig, fmt, Seg, Slider, type Explanation } from "../../chart";
import { useRun } from "../../study/load";
import { rowsOf, softmax } from "../../study/score";
import { MODEL } from "../../words";
import type { FigureView, ViewProps } from "../views";
import { count, odds, pct, thing, things, twinOf } from "../prompt/calc";
import { setOf, type SetId } from "../prompt/state";
import { allOf, changedRow, curvesOf, thirdOf } from "./calc";
import { Ladder } from "./Ladder";
import { Sure } from "./Sure";
import "./scale.css";

/** The prompt each set opens on. In all three the correct answer leads its rival, a third answer comes first by less than the
    slider can take away, and all three stand high enough to be seen: Toy Story behind Titanic, Pulsar behind Comet, Whale behind Leopard. */
const OPENS: Record<SetId, string> = { original: "1-early-0", new4b: "3-early-0", new17b: "10-early-1" };
const MOST = 3, REACH = 4;
const number = (s: string | undefined, or: number, lo: number, hi: number, step: number) => {
  const x = s === undefined || s === "" ? NaN : Number(s);
  return Number.isFinite(x) ? +(Math.round(Math.min(hi, Math.max(lo, x)) / step) * step).toPrecision(12) : or;
};

function useScale({ q, set }: ViewProps) {
  const id = setOf(q.set, "original"), run = useRun(id), arm = q.arm === "doubled" ? "doubled" : "unedited";
  const rows = rowsOf(run, arm), wanted = rows.findIndex((r) => r.prompt.id === q.p), at = wanted < 0 ? rows.findIndex((r) => r.prompt.id === OPENS[id]) : wanted;
  const a = number(q.a, 1, 0.05, MOST, 0.01), up = number(q.up, 0, -REACH, REACH, 0.1);
  const row = rows[at], now = changedRow(row, a, up), third = thirdOf(row), p0 = softmax(row.z), measured = p0.map(Math.log), moved = measured.map((x, i) => a * (i === third ? x + up : x)), { names, target, rival, topic } = row.prompt;
  return {
    q, set, id, run, arm, at, a, up, row, now, third, names, target, rival, other: names[third], p0, measured, moved, one: thing(topic), many: things(topic),
    before: allOf(run, arm, 1, 0), all: allOf(run, arm, a, up), fit: curvesOf(rows).fit, model: MODEL[id].replace("-", "‑"),
    go: (i: number) => { const p = rows[(i + rows.length) % rows.length].prompt.id; set({ p: p === OPENS[id] ? undefined : p }); },
  };
}
type State = ReturnType<typeof useScale>;
const same = (x: number, y: number) => Math.abs(x - y) < 1e-9;
const Name = ({ part, children }: { part: "target" | "rival" | "third"; children: string }) => <b className="nm" data-part={part}>{children}</b>;

function Finding({ s }: { s: State }) {
  const { a, up, row, now, other } = s, was = row.prompt.names[row.top], first = s.names[now.top];
  if (a === 1 && up === 0) return <h1 className="finding">Multiplying all sixteen log probabilities by one number changes the pairwise margin and does not change the model’s answer. Adding to the log probability of {other} alone can change the model’s answer and does not change the pairwise margin.</h1>;
  const steps = [up !== 0 && `${up > 0 ? "adding" : "subtracting"} ${fmt(Math.abs(up), 1)} nats ${up > 0 ? "to" : "from"} the log probability of ${other}`, a !== 1 && `multiplying all sixteen log probabilities by ${fmt(a)}`].filter(Boolean).join(" and ");
  return (
    <h1 className="finding">After {steps}, the pairwise margin is {same(now.margin, row.margin) ? `still ${fmt(now.margin)} nats` : `${fmt(now.margin)} nats instead of ${fmt(row.margin)}`}.{" "}
      The model’s answer is {first === was ? `still ${was}` : `${first} instead of ${was}`}.</h1>
  );
}
/** The task, what a log probability is, and what the pairwise margin is, each with this prompt's own numbers. */
function Task({ s }: { s: State }) {
  const { row, target, rival, measured, p0 } = s, { twin, differs } = twinOf(s.run, row.prompt), at = p0[row.ti];
  return (
    <p className="scale__task">
      {s.model}, a language model, plays <a href="#/">the party game The Chameleon</a>. It has to guess which of sixteen {s.many} is the secret word from the clues <i>{row.prompt.clues.join(", ")}</i>.{s.arm === "doubled" && " The outputs of eight of its attention heads were multiplied by two."} It gave each {s.one} a probability, and the highest is its answer.
      The target (the correct answer) is <Name part="target">{target}</Name>, with a probability of {pct(at)}. Its <b>log probability</b> is the natural logarithm of {at < 0.01 ? at.toPrecision(2) : at.toFixed(3)}, which is {fmt(measured[row.ti])}.
      The rival, <Name part="rival">{rival}</Name>, is the correct answer to a paired prompt that has <i>{twin.clues[differs]}</i> in place of <i>{row.prompt.clues[differs]}</i>. Its log probability is {fmt(measured[row.ri])}.
      The <b>pairwise margin</b> is the target’s log probability minus the rival’s: {fmt(row.margin)} nats, the unit of a natural logarithm.
    </p>
  );
}
const Why = () => (
  <div className="scale__why">
    <p>The study changes the outputs of attention heads, components that each add a list of numbers to the model’s running calculation, and measures the pairwise margin again.</p>
    <p>A change can raise the margin by multiplying every log probability, as the first slider does above 1. The study removes this with <b>temperature scaling</b>: it multiplies each version’s log probabilities by the number that best fits the correct answers.</p>
  </div>
);

function Tries({ s, more }: { s: State; more?: boolean }) {
  const { a, up, set } = s, fit = +s.fit.toFixed(2);
  return (
    <div className="tries">
      <section className="try">
        <h2>Multiply all sixteen log probabilities</h2>
        <p>Above 1 the differences between them grow. Below 1 they shrink.</p>
        <Slider label="Multiplied by" value={a} min={0.05} max={MOST} step={0.01} format={(x) => fmt(x)} onChange={(x) => set({ a: x === 1 ? undefined : String(x) })} marks={[...(more ? [{ at: fit, label: `${fmt(fit)} fitted` }] : []), { at: 1, label: "1, as measured" }, { at: 2, label: "2" }]} />
      </section>
      <section className="try">
        <h2>Change the log probability of {s.other} only</h2>
        <p>{s.other} is the most probable {s.one} that is neither the target nor the rival.</p>
        <Slider label="Nats added" value={up} min={-REACH} max={REACH} step={0.1} format={(x) => fmt(x, 1, true)} onChange={(x) => set({ up: x === 0 ? undefined : String(x) })} marks={[{ at: -2, label: "−2" }, { at: 0, label: "0, as measured" }, { at: 2, label: "+2" }]} />
      </section>
    </div>
  );
}

function Outcomes({ s }: { s: State }) {
  const { row, now, before, all, up } = s, first = s.names[now.top], was = s.names[row.top];
  const lead = up !== 0 ? `With the same change to every prompt` : `On all ${all.n} prompts`;
  return (
    <div className="outs">
      <section className="out">
        <h2>Pairwise margin of {s.target} over {s.rival}</h2>
        <p className="out__now"><b>{fmt(now.margin)} nats</b> {same(now.margin, row.margin) ? "as measured" : `${fmt(row.margin)} nats as measured`}</p>
        <p className="out__all">{lead}, the average is {fmt(all.lead)} nats{same(all.lead, before.lead) ? ", as measured" : `, compared with ${fmt(before.lead)} as measured`}.</p>
      </section>
      <section className="out">
        <h2>The model’s answer</h2>
        <p className="out__now"><b>{first}</b> {now.hit ? "correct" : "wrong"}, {first === was ? "as measured" : `${was} as measured`}</p>
        <p className="out__all">{lead}, {all.hits} of {all.n} answers are correct{all.hits === before.hits ? ", as measured" : `, compared with ${before.hits} as measured`}.</p>
      </section>
    </div>
  );
}

function explain(s: State): Explanation {
  const { row, now, target, rival, many, one } = s;
  return {
    shows: <>The log probabilities of the {many} that the model found most probable. The two sliders do arithmetic on these measured numbers. The model was not run again.</>,
    read: <>Each line is one {one}, and its dot is its log probability. Log probabilities are negative, and a dot further right is more probable. The top line is the model’s answer. The black bar at the foot is the pairwise margin. After a change, an empty ring marks the measured value.</>,
    example: <>{target} is at {fmt(s.moved[row.ti])} and {rival} at {fmt(s.moved[row.ri])}. The difference, {fmt(now.margin)} nats, is the pairwise margin. It means that {now.margin < 0 ? rival : target} is {odds(now.margin)} times as probable as {now.margin < 0 ? target : rival}.</>,
    care: <>After a change the sixteen numbers no longer describe probabilities that add up to 100%. They are scaled back to 100% before a probability is given. This moves all sixteen by the same amount, so the margin and the order stay as drawn. In the averages over all prompts, the second slider changes each prompt’s own most probable answer that is neither target nor rival.</>,
  };
}
function Drawing({ s, level, rows = 8, panel }: { s: State; level?: 2 | 3; rows?: number; panel?: boolean }) {
  const { row, now, a, up } = s, { twin, differs } = twinOf(s.run, row.prompt), n = s.run.prompts.length;
  return (
    <Fig level={level} className="scale__draw" title={`Log probability of ${count(rows)} of the sixteen ${s.many}${a !== 1 || up !== 0 ? ", after the change" : ""}`} explain={explain(s)}
      sub={panel && <>The clues are <i>{row.prompt.clues.join(", ")}</i>. The target, {s.target}, is the correct answer. The rival, {s.rival}, is the correct answer when <i>{twin.clues[differs]}</i> replaces <i>{row.prompt.clues[differs]}</i>. The <b>pairwise margin</b> is the target’s log probability minus the rival’s.</>}
      controls={<div className="scale__step"><button type="button" className="control" aria-label="Previous prompt" onClick={() => s.go(s.at - 1)}>←</button><span>Prompt {s.at + 1} of {n}</span><button type="button" className="control" aria-label="Next prompt" onClick={() => s.go(s.at + 1)}>→</button></div>}>
      <Ladder board={`${s.id} ${s.at}`} names={s.names} was={s.measured} now={s.moved} p={softmax(now.z)} target={row.ti} rival={row.ri} third={s.third} most={MOST} rows={rows} title="Log probability (nats). Further right is more probable" />
    </Fig>
  );
}

const SETS = [{ id: "original", label: "48 prompts the study began with" }, { id: "new4b", label: "96 new prompts" }, { id: "new17b", label: "96 new prompts, smaller model Qwen3‑1.7B" }] as const;
function Page(props: ViewProps) {
  const s = useScale(props), open = props.q.more === "1", more = useRef<HTMLDivElement>(null), was = useRef(open);
  useEffect(() => { if (open && !was.current) more.current?.scrollIntoView({ block: "end", behavior: "smooth" }); was.current = open; }, [open]);
  return (
    <div className="scale">
      <header className="scale__head"><Task s={s} /><div><Finding s={s} /></div></header>
      <div className="scale__main"><Drawing s={s} /><div className="scale__side"><Tries s={s} more={open} /><Outcomes s={s} /></div></div>
      <Why />
      <div className="scale__foot">
        <button type="button" className="control" aria-expanded={open} aria-controls="scale-more" onClick={() => s.set({ more: open ? undefined : "1" })}>{open ? "Hide" : "Show"} temperature scaling</button>
        <Seg label="Set of prompts" shown={false} value={s.id} options={SETS} onChange={(id) => s.set({ set: id === "original" ? undefined : id, p: undefined })} />
        {(open || s.arm === "doubled") && <Seg label="Outputs of the eight heads" value={s.arm} options={[{ id: "unedited", label: "Unchanged" }, { id: "doubled", label: "Multiplied by 2" }]} onChange={(arm) => s.set({ arm: arm === "unedited" ? undefined : arm })} />}
      </div>
      {open && <div id="scale-more" ref={more}><Sure run={s.run} a={s.a} /></div>}
    </div>
  );
}
function Panel(props: ViewProps) {
  const s = useScale(props);
  return <div className="scale scale--panel"><Finding s={s} /><Tries s={s} /><Drawing s={s} level={3} rows={7} panel /><Outcomes s={s} /></div>;
}
const view: FigureView = { Page, Panel };
export default view;
