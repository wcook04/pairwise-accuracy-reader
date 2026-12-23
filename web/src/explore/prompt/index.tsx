// One prompt put to the model, worked in full: the task, the paired prompt, the model's probabilities, and the two
// comparisons the paper reports. The same probabilities can give a pairwise win and a wrong answer.
import { useState, type CSSProperties, type ReactNode } from "react";
import { Fig, fmt, Seg, type Explanation, type Option } from "../../chart";
import { useHeads } from "../../study/load";
import { hitsOf, winsOf } from "../../study/score";
import type { FigureView, ViewProps } from "../views";
import { count, odds, pct, place, thing } from "./calc";
import { Ranked, type Part } from "./Ranked";
import { usePrompt, type SetId, type State } from "./state";
import { Strip } from "./Strip";
import "./prompt.css";

const Name = ({ part, children }: { part: Part; children: ReactNode }) => <span className="nm" data-part={part}>{children}</span>;
const partOf = (s: State) => (i: number): Part =>
  i === s.row.ti ? "target" : i === s.row.ri ? "rival" : i === s.row.top || (s.edited && i === s.before.top) ? "third" : "other";
const capital = (x: string) => x[0].toUpperCase() + x.slice(1);

/** What was done to the outputs, as the control says it. */
const by = (s: State) => ({ doubled: "multiplied by 2", zeroed: "multiplied by 0", changed: "changed" })[s.change.done];

function Task({ s }: { s: State }) {
  const one = thing(s.prompt.topic);
  return (
    <p className="one__task">
      This is one round of <a href="#/">the party game The Chameleon</a>. One of sixteen {s.many} is the secret word. Three players know it, and each has given a clue. The language model {s.model} is the Chameleon, who does not know it and has to guess.
      It gives each {one} a probability, and its answer is the {one} with the highest. The secret word is called the <b>target</b>. Here it is <Name part="target">{s.prompt.target}</Name>.
    </p>
  );
}
function Finding({ s }: { s: State }) {
  const { row, p, prompt: { target, names } } = s, first = names[row.top];
  return (
    <h1 className="finding">
      {s.edited && `With the outputs of ${s.change.heads} ${by(s)}, `}{s.model} gave {first} the highest probability, {pct(p[row.top])}.{" "}
      {row.hit ? `${target} is the correct answer.` : `The correct answer is ${target}, so the model’s answer is wrong.`}
    </h1>
  );
}

function Clues({ s, panel }: { s: State; panel?: boolean }) {
  const { prompt, twin, differs } = s, [more, setMore] = useState(false);
  const other = s.run.prompts.find((x) => x.pair === prompt.pair && x.side === prompt.side && x.order !== prompt.order);
  return (
    <>
      <div className="asked__clues">{prompt.clues.map((clue, i) => <div key={i} className="asked__clue" data-differs={i === differs || undefined}><b>{clue}</b></div>)}</div>
      {panel ? <p className="asked__pair"><Name part="target">{prompt.target}</Name> is the correct answer, called the <b>target</b>. <Name part="rival">{prompt.rival}</Name>, the <b>rival</b>, is the correct answer when <i>{twin.clues[differs]}</i> replaces <i>{prompt.clues[differs]}</i>.</p>
        : <p className="asked__pair">A paired prompt has the clue <i>{twin.clues[differs]}</i> in place of <i>{prompt.clues[differs]}</i>. Its correct answer is <Name part="rival">{prompt.rival}</Name>, which is called the <b>rival</b> of {prompt.target}.</p>}
      <div className="asked__do">
        <button type="button" className="control" onClick={() => s.go(twin.id)}>Change {prompt.clues[differs]} to {twin.clues[differs]}</button>
        {other && <button type="button" className="control control--plain" aria-expanded={more} onClick={() => setMore(!more)}>{more ? "Fewer settings" : "More settings"}</button>}
      </div>
      {more && other && <div className="asked__more">
        <p>The study gave every prompt twice, with the clue that differs first and last, to check that the order of the clues does not decide the result.</p>
        <Seg label="Position of that clue" value={prompt.order} options={[{ id: "early", label: "First" }, { id: "late", label: "Last" }]} onChange={() => s.go(other.id)} />
      </div>}
    </>
  );
}

/** The prompt as the model is given it: the clues, then the board. */
function Asked({ s, lit, onPoint }: { s: State; lit?: number; onPoint(i?: number): void }) {
  const { prompt, row } = s, part = partOf(s);
  return (
    <section className="asked" aria-label="The prompt">
      <h2 className="one__h">The three clues</h2>
      <Clues s={s} />
      <h2 className="one__h">The sixteen {s.many}</h2>
      <div className="asked__board" role="list" onPointerLeave={() => onPoint()}>
        {prompt.names.map((name, i) => {
          const role = i === row.ti ? "Target" : i === row.ri ? "Rival" : "", first = i === row.top;
          const words = role && first ? `${role} and answer` : role || (first ? "Model’s answer" : "");
          return (
            <div key={name} role="listitem" className="asked__cell" data-part={part(i)} data-named={words ? "" : undefined} data-lit={lit === i || undefined} onPointerEnter={() => onPoint(i)}>
              <span>{name}</span>{words && <small>{words}</small>}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** What the study did to the model, why, and what it did to this prompt. */
function Change({ s, panel }: { s: State; panel?: boolean }) {
  const { prompt, row, before, p, p0 } = s, size = useHeads()[s.id === "new17b" ? "new17b" : "new4b"], usual = ["unedited", "doubled", "zeroed"].includes(s.arm);
  const options: Option<string>[] = [{ id: "zeroed", label: "Multiplied by 0" }, { id: "unedited", label: "Unchanged" }, { id: "doubled", label: "Multiplied by 2" }];
  if (!usual) options.push({ id: s.arm, label: `${capital(s.change.heads.replace(/^the (eight heads of )?/, ""))} ${s.change.done}` });
  const second = [before.top, row.top, row.ri].find((i) => i !== row.ti)!;
  const went = (i: number) => pct(p0[i]) === pct(p[i]) ? <>stayed at {pct(p[i])}</> : <>{p[i] > p0[i] ? "rose" : "fell"} from {pct(p0[i])} to {pct(p[i])}</>;
  const test = (was: boolean, is: boolean) => was === is ? `still ${is ? "passes" : "fails"}` : is ? "failed before and now passes" : "passed before and now fails";
  return (
    <section className="change" aria-label="The change to the model">
      {!panel && <p>The study changed the model to see whether it would give more correct answers. It took eight of the model’s {(size.layers * size.heads).toLocaleString("en-GB")} <b>attention heads</b>, components that each add a list of numbers to the model’s running calculation, and multiplied their outputs by two, which is called <b>doubling</b>. It also tried multiplying them by zero, called <b>zeroing</b>.
        {s.arm.startsWith("ctrl_") ? <> The setting shown doubles a control group, eight heads drawn from the same layers, for comparison.</> : !usual && <> The setting shown changes {s.change.heads} only.</>}</p>}
      <div>
        <Seg label="Outputs of the eight heads" value={s.arm} options={options} onChange={s.setArm} />
        <p aria-live="polite">{s.edited
          ? <>The probability of <Name part="target">{prompt.target}</Name> {went(row.ti)}, and that of <Name part={partOf(s)(second)}>{prompt.names[second]}</Name> {went(second)}. The pairwise test {test(before.win, row.win)}. The top‑1 test {test(before.hit, row.hit)}.</>
          : <>The probabilities shown are those of the model with nothing changed.</>}</p>
      </div>
    </section>
  );
}

function explain(s: State): Explanation {
  const { prompt, row, before, p, p0 } = s, t = prompt.target;
  return {
    shows: <>The probability that {s.model} gave to each of the sixteen {s.many}. The study scored each complete name, and scaled the sixteen probabilities to add up to 100%.</>,
    read: <>Each row is one {thing(prompt.topic)}, with the most probable at the top. A longer bar is a higher probability. After a change to the model, a dashed outline shows the probability before the change, and a line on the left joins the old rank to the new one.</>,
    example: <>{t} has a probability of {pct(p[row.ti])} and is {place(Math.round(row.rank))} of sixteen{s.edited && <>. Before the change it had {pct(p0[row.ti])} and was {place(Math.round(before.rank))}</>}.</>,
    care: <>Doubling multiplies what the heads add to the model’s working by two, at every word it reads. The model is not trained again. No other multiples were measured on these prompts.</>,
  };
}
function Bars({ s, lit, onPoint, level }: { s: State; lit?: number; onPoint(i?: number): void; level?: 2 | 3 }) {
  const { prompt, row, before } = s;
  return (
    <Fig level={level} className="one__bars" title={`Probability of each of the sixteen ${s.many}`} explain={explain(s)}>
      <Ranked board={`${s.id} ${prompt.names.join()}`} names={prompt.names} p={s.p} z={row.z} was={s.edited ? { p: s.p0, z: before.z } : undefined} states={["Before", "After"]} part={partOf(s)} lit={lit} onPoint={onPoint}
        title="Probability given by the model"
        tag={(i) => [i === row.ti && "target", i === row.ri && "rival", i === row.top ? (i === row.ti || i === row.ri ? "answer" : "model’s answer") : s.edited && i === before.top && "answer before"].filter(Boolean).join(", ")} />
    </Fig>
  );
}

/** The two comparisons, in the same form: the target's probability against another answer's. */
function Tests({ s }: { s: State }) {
  const { prompt, row, p, other } = s, part = partOf(s), t = prompt.target;
  const share = (i: number) => ({ "--w": `${100 * p[i]}%` }) as CSSProperties;
  const versus = (i: number, pass: boolean) => (
    <p className="test__sum"><span data-part="target" style={share(row.ti)}><Name part="target">{t}</Name><b>{pct(p[row.ti])}</b></span><i>{pass ? "is above" : "is below"}</i><span data-part={part(i)} style={share(i)}><Name part={part(i)}>{prompt.names[i]}</Name><b>{pct(p[i])}</b></span></p>
  );
  const verdict = (yes: boolean, name: string) => <strong className="verdict" data-yes={yes || undefined}><span aria-hidden="true">{yes ? "✓" : "✕"}</span>{yes ? capital(name) : `No ${name}`}</strong>;
  return (
    <div className="tests">
      <section className="test">
        <header><h3>Pairwise test: against its rival</h3>{verdict(row.win, "pairwise win")}</header>
        {versus(row.ri, row.win)}
        <p>{row.win ? t : prompt.rival} is {odds(row.margin)} times as probable as {row.win ? prompt.rival : t}. The natural logarithm of {row.win ? "this ratio" : `${t}’s probability divided by ${prompt.rival}’s`} is the <b>pairwise margin</b>, here {fmt(row.margin)} nats.</p>
      </section>
      <section className="test">
        <header><h3>Top‑1 test: against the other 15</h3>{verdict(row.hit, "top‑1 hit")}</header>
        {versus(other, row.hit)}
        <p>A <b>top‑1 hit</b> means that the target has the highest probability of the sixteen, so the model’s answer is correct.</p>
      </section>
      <p className="tests__means">{row.win && !row.hit
        ? <>A report of pairwise wins alone would count this prompt as correct, although the model’s answer is {prompt.names[row.top]}.</>
        : row.win ? <>Both tests count this prompt as correct.</> : <>Both tests count this prompt as wrong.</>}</p>
    </div>
  );
}

function every(s: State): string {
  const n = s.rows.length;
  if (!s.edited) return `Results on all ${n} prompts: ${winsOf(s.rows)} pairwise wins and ${hitsOf(s.rows)} top‑1 hits`;
  const gained = s.rows.filter((r, i) => r.hit && !s.plain[i].hit).length, lost = s.rows.filter((r, i) => !r.hit && s.plain[i].hit).length;
  const verb = { doubled: "Doubling", zeroed: "Zeroing", changed: "Changing" }[s.change.done];
  return `${verb} ${s.change.heads} corrected ${count(gained)} of the ${n} answers and made ${count(lost)} wrong`;
}
const SETS: Option<SetId>[] = [{ id: "original", label: "48 prompts the study began with" }, { id: "new4b", label: "96 new prompts" }, { id: "new17b", label: "96 new prompts, smaller model Qwen3‑1.7B" }];
function Every({ s, picker = true }: { s: State; picker?: boolean }) {
  return (
    <section className="every" aria-label="All prompts">
      <header>
        <h2 className="fig__title">{every(s)}</h2>
        {picker && <Seg label="Set of prompts" shown={false} value={s.id} options={SETS} onChange={s.setRun} />}
      </header>
      <Strip s={s} />
    </section>
  );
}

function Page(props: ViewProps) {
  const s = usePrompt(props), [lit, setLit] = useState<number>();
  return (
    <div className="one">
      <header className="one__head"><Task s={s} /><Finding s={s} /></header>
      <div className="one__main"><Asked s={s} lit={lit} onPoint={setLit} /><Bars s={s} lit={lit} onPoint={setLit} /><Tests s={s} /></div>
      <Change s={s} />
      <Every s={s} />
    </div>
  );
}
function Panel(props: ViewProps) {
  const s = usePrompt(props), [lit, setLit] = useState<number>();
  return (
    <div className="one one--panel">
      <Finding s={s} />
      <div><Clues s={s} panel /></div>
      <Change s={s} panel />
      <Bars s={s} lit={lit} onPoint={setLit} level={3} />
      <Tests s={s} />
      <Every s={s} picker={false} />
    </div>
  );
}
const view: FigureView = { Page, Panel };
export default view;
