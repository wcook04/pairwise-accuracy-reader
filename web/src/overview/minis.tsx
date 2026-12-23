// The drawings of the overview. Each shows only what the paragraph beside it says, with a name and a value on every mark.
import type { CSSProperties, ReactNode } from "react";
import type { Overview } from "../../scripts/overview";
import { fmt, percent } from "../chart";

export interface Bar { name: string; x: number; says: string; is?: "target" | "rival" | "third" | "after"; note?: string; quiet?: boolean }
export function Bars({ title, rows, max }: { title: string; rows: Bar[]; max: number }) {
  return (
    <figure className="bars">
      <figcaption>{title}</figcaption>
      <ol>
        {rows.map((r) => (
          <li key={r.name} data-is={r.is} data-quiet={r.quiet ? "" : undefined}>
            <span>{r.name}{r.note && <small>{r.note}</small>}</span>
            <i style={{ "--x": Math.max(0.004, r.x / max) } as CSSProperties}><b>{r.says}</b></i>
          </li>
        ))}
      </ol>
    </figure>
  );
}

const IS: Record<string, [Bar["is"], string]> = { "Toy Story": ["target", "correct answer"], "Finding Nemo": ["rival", "correct answer to the other prompt"], Titanic: ["third", "the model’s answer"] };

export function Answers({ before }: Overview["prompt"]) {
  const rest = 1 - before.reduce((a, f) => a + f.p, 0);
  return <>
    <Clues words={["cowboy", "pixar", "rescue"]} />
    <Bars title="Probability the model gives to each film" max={0.4} rows={[...before.map((f): Bar => ({ name: f.name, x: f.p, says: percent(f.p, 0), is: IS[f.name]?.[0], note: f.name === "Finding Nemo" ? undefined : IS[f.name]?.[1] })).map((r) => (r.name === "Finding Nemo" ? { ...r, is: undefined } : r)), { name: "The other eleven films", x: rest, says: `${percent(rest, 0)} in total`, quiet: true }]} />
  </>;
}
export const Clues = ({ words, changed }: { words: string[]; changed?: string }) => <p className="clues">{words.map((w) => <b key={w} data-changed={w === changed ? "" : undefined}>{w}</b>)}</p>;

export function Marks({ before }: Overview["prompt"]) {
  const row = (name: string): Bar => { const f = before.find((g) => g.name === name)!; return { name, x: f.p, says: percent(f.p, 0), is: IS[name]?.[0], note: IS[name]?.[1] }; };
  return <>
    <div className="mark"><Bars title="Pairwise test: compare two films" max={0.4} rows={["Toy Story", "Finding Nemo"].map(row)} /><p>Toy Story has the higher probability. The prompt counts as <strong>correct</strong>.</p></div>
    <div className="mark"><Bars title="Top-1 test: compare all sixteen films" max={0.4} rows={["Titanic", "Toy Story"].map(row)} /><p>Titanic has the highest probability. The prompt counts as <strong>wrong</strong>.</p></div>
  </>;
}

export function Groups({ unedited, points }: Overview["groups"]) {
  const [selected, ...controls] = points, D = Math.max(...controls.map((p) => p.D)), hits = Math.max(...controls.map((p) => p.hits));
  const names = ["Unedited model", "Selected group doubled", "Highest of the 19 control groups"];
  return <>
    <Bars title="Mean pairwise margin, in nats" max={selected.D * 1.12} rows={[unedited.D, selected.D, D].map((x, i) => ({ name: names[i], x, says: fmt(x), is: i === 1 ? "after" : undefined }))} />
    <Bars title="Correct answers, out of 96 prompts" max={hits * 1.12} rows={[unedited.hits, selected.hits, hits].map((x, i) => ({ name: names[i], x, says: String(x), is: i === 1 ? "after" : undefined }))} />
  </>;
}

export const Heads = ({ early, late, all }: Overview["heads"]) => (
  <Bars title="Increase in the mean pairwise margin, in nats" max={all * 1.12} rows={[{ name: "Four earlier heads doubled", x: early, says: fmt(early, 3) }, { name: "Four later heads doubled", x: late, says: fmt(late, 3) }, { name: "All eight heads doubled", x: all, says: fmt(all, 3), is: "after" }]} />
);

function Table({ caption, head, rows }: { caption: string; head: ReactNode[]; rows: ReactNode[][] }) {
  return (
    <table className="plain">
      <caption>{caption}</caption>
      <thead><tr>{head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => (j ? <td key={j}>{c}</td> : <th key={j} scope="row">{c}</th>))}</tr>)}</tbody>
    </table>
  );
}

export const Swap = ({ before }: Overview["swap"]) => <>
  <Table caption="Example: the model gives the same answer to both prompts" head={["Prompt", "Model’s answer", "Matched target", "Swapped target"]}
    rows={[["cowboy, pixar, rescue", "Finding Nemo", "Toy Story: wrong", <strong key="a">Finding Nemo: correct</strong>], ["clownfish, pixar, rescue", "Finding Nemo", <strong key="b">Finding Nemo: correct</strong>, "Toy Story: wrong"]]} />
  <Bars title="Correct answers of the unedited model, out of 96 prompts" max={before.matched * 1.12} rows={[{ name: "Matched targets", x: before.matched, says: String(before.matched), is: "after" }, { name: "Swapped targets", x: before.swapped, says: String(before.swapped) }]} />
</>;

export const Scale = ({ D, hits }: Overview["scale"]) => <>
  <Bars title="Mean pairwise margin, in nats" max={2 * D * 1.12} rows={[{ name: "Scores as measured", x: D, says: fmt(D) }, { name: "Every score multiplied by 2", x: 2 * D, says: fmt(2 * D), is: "after" }]} />
  <Bars title="Correct answers, out of 96 prompts" max={96} rows={[{ name: "Scores as measured", x: hits, says: String(hits) }, { name: "Every score multiplied by 2", x: hits, says: String(hits), is: "after" }]} />
</>;

export const Bets = ({ before, after, example }: Overview["bets"]) => <>
  <Table caption="Example: one pair of games" head={["Rule", "Best bet", "Model’s bet", "Model’s bet with head 32.0 set to zero"]} rows={["A miss pays 0", "A miss pays 3"].map((rule, i) => [rule, example.best[i], example.before[i], example.after[i]])} />
  <Bars title="Mean expected payout of a bet, over 72 pairs of games" max={3.2} rows={[{ name: "Unedited model", x: before.paid, says: fmt(before.paid) }, { name: "Head 32.0 set to zero", x: after.paid, says: fmt(after.paid), is: "after" }]} />
</>;

export const Changed = ({ both, corrected, errors, prompts }: Overview["changed"]) => (
  <Table caption={`Qwen3-4B on the ${prompts} new prompts`} head={["", "Unedited model", "Selected group doubled"]}
    rows={[["Correct both times", both, both], ["Corrected by doubling", "0", corrected], ["Made wrong by doubling", errors, "0"], [<strong key="t">Correct answers</strong>, <strong key="u">{both + errors}</strong>, <strong key="v">{both + corrected}</strong>]]} />
);
