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

const IS: Record<string, [Bar["is"], string]> = { "Toy Story": ["target", "secret word"], "Finding Nemo": ["rival", "rival"], Titanic: ["third", "the model’s guess"] };

export function Marks({ before, round }: Overview["prompt"] & { round: Overview["round"] }) {
  const row = (name: string): Bar => { const f = before.find((g) => g.name === name)!; return { name, x: f.p, says: percent(f.p, 0), is: IS[name]?.[0], note: IS[name]?.[1] }; };
  return <>
    <Table caption="Two rounds that differ in one clue" head={["Clues", "Secret word"]} rows={round.map((r) => [<><strong>{r.clues[0]}</strong>, {r.clues.slice(1).join(", ")}</>, r.target])} />
    <div className="mark"><Bars title="Pairwise test: compare two films" max={0.4} rows={["Toy Story", "Finding Nemo"].map(row)} /><p>Toy Story has the higher probability. This counts as <strong>correct</strong>.</p></div>
    <div className="mark"><Bars title="Top-1 test: compare all sixteen films" max={0.4} rows={["Titanic", "Toy Story"].map(row)} /><p>Titanic has the highest probability. This counts as <strong>wrong</strong>.</p></div>
  </>;
}

export function Groups({ unedited, points }: Overview["groups"]) {
  const [selected, ...controls] = points, D = Math.max(...controls.map((p) => p.D)), hits = Math.max(...controls.map((p) => p.hits));
  const names = (best: string) => ["Unedited model", "Selected group doubled", `Control group with the ${best}`];
  return <>
    <Bars title="Mean pairwise margin, in nats (96 rounds)" max={selected.D * 1.12} rows={[unedited.D, selected.D, D].map((x, i) => ({ name: names("largest margin")[i], x, says: fmt(x), is: i === 1 ? "after" : undefined }))} />
    <Bars title="Correct guesses, out of 96 rounds" max={hits * 1.12} rows={[unedited.hits, selected.hits, hits].map((x, i) => ({ name: names("most correct guesses")[i], x, says: String(x), is: i === 1 ? "after" : undefined }))} />
  </>;
}

export const Heads = ({ early, late, all }: Overview["heads"]) => (
  <Bars title="Increase in the mean pairwise margin, in nats (first 48 rounds)" max={all * 1.12} rows={[{ name: "Four earlier heads doubled", x: early, says: fmt(early, 3) }, { name: "Four later heads doubled", x: late, says: fmt(late, 3) }, { name: "All eight heads doubled", x: all, says: fmt(all, 3), is: "after" }]} />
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

export const Swap = ({ before, after }: Overview["swap"]) => <>
  <Table caption="Made-up example: the same guess in both rounds" head={["Clues", "Model’s guess", "This round’s word", "The other round’s word"]}
    rows={[["cowboy, pixar, rescue", "Finding Nemo", "Toy Story: wrong", <strong key="a">Finding Nemo: correct</strong>], ["clownfish, pixar, rescue", "Finding Nemo", <strong key="b">Finding Nemo: correct</strong>, "Toy Story: wrong"]]} />
{([["Unedited model", before], ["Selected group doubled", after]] as const).map(([name, t]) => <Bars key={name} title={`${name}: guesses out of 96`} max={before.matched * 1.12} rows={[{ name: "This round’s word", x: t.matched, says: String(t.matched), is: "after" }, { name: "The other round’s word", x: t.swapped, says: String(t.swapped) }]} />)}
</>;

export function Scale({ before }: Overview["prompt"]) {
  const score = (name: string) => Math.log(before.find((f) => f.name === name)!.p);
  return <Table caption="Scores for the clues cowboy, pixar, rescue" head={["", "Probability", "Score", "Score multiplied by 2"]}
    rows={[...["Titanic", "Toy Story", "Finding Nemo"].map((name) => [name, percent(Math.exp(score(name)), 0), fmt(score(name)), fmt(2 * score(name))]),
      ["Highest score", "", ...Array(2).fill(<strong>Titanic</strong>)],
      ["Margin, Toy Story minus Finding Nemo", "", ...[1, 2].map((k) => <strong key={k}>{fmt(k * (score("Toy Story") - score("Finding Nemo")))} nats</strong>)]]} />;
}

/** What a guess earns on average: its share of the tickets times its prize, plus the rest times the payment for a wrong guess. */
const earns = (tickets: number, prize: number, wrong: number) => fmt((tickets * prize + (100 - tickets) * wrong) / 100);
export const Bets = ({ before, after, example }: Overview["bets"]) => <>
  <Table caption="Average payment for each guess, in points" head={["A wrong guess pays", "Pizza (54 tickets, pays 4)", "Cake (18 tickets, pays 7)", "Fish (2 tickets, pays 4)"]} rows={[0, 3].map((w, i) => [String(w), ...([["Pizza", 54, 4], ["Cake", 18, 7], ["Fish", 2, 4]] as const).map(([food, n, prize]) => example.best[i] === food ? <strong key={food}>{earns(n, prize, w)} (best)</strong> : earns(n, prize, w))])} />
  <Table caption="The model’s guesses in this example" head={["A wrong guess pays", "Unedited model", "Head 32.0 set to zero"]} rows={["0", "3"].map((w, i) => [w, example.before[i], example.after[i]])} />
  <Bars title="Average payment over all 72 pairs, in points" max={3.2} rows={[{ name: "Unedited model", x: before.paid, says: fmt(before.paid) }, { name: "Head 32.0 set to zero", x: after.paid, says: fmt(after.paid), is: "after" }]} />
</>;

export const Changed = ({ both, corrected, errors, prompts }: Overview["changed"]) => (
  <Bars title={`What doubling did to the ${prompts} guesses`} max={both + errors} rows={[["Correct before and after", both], ["Wrong before, correct after", corrected], ["Correct before, wrong after", errors], ["Wrong before and after", prompts - both - corrected - errors]].map(([name, x]) => ({ name: name as string, x: x as number, says: String(x) }))} />
);
