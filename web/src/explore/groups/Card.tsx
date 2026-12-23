// The group in hand in words: what it did to the two measures, and every question whose answer it changed.
import { fmt } from "../../chart";
import { toFigure } from "../../router";
import { rowsOf } from "../../study/score";
import { count, cap, digitsOf, nameOf, placeWords, type Chosen } from "./state";

export function Facts({ c }: { c: Chosen }) {
  const { g, field: { unedited: u } } = c, d = digitsOf(c);
  const rows = [
    ["Pairwise margin, nats", fmt(u.margin, d), fmt(g.margin, d), g.places.margin],
    ["Correct answers (top-1)", u.hits, g.hits, g.places.hits],
  ] as const;
  return (
    <table className="gr__table">
      <thead><tr><td /><th scope="col">Unedited</th><th scope="col">Doubled</th><th scope="col">Rank of 20</th></tr></thead>
      <tbody>{rows.map(([name, before, after, place]) => <tr key={name}><th scope="row">{name}</th><td>{before}</td><td><b>{after}</b></td><td>{placeWords(place)}</td></tr>)}</tbody>
    </table>
  );
}

export function Changes({ c }: { c: Chosen }) {
  const { g, run, m } = c, before = rowsOf(run, "unedited"), after = rowsOf(run, g.arm);
  const list = (title: string, sign: string, at: number[]) => at.length > 0 && (
    <section>
      <h4>{title}</h4>
      <ul>
        {at.map((i) => {
          const b = before[i], a = after[i], p = b.prompt;
          return (
            <li key={p.id}>
              <a href={toFigure("prompt", { set: m, p: p.id, arm: g.arm })} title="Open this prompt">
                <i aria-hidden="true">{sign}</i>
                <span className="gr__clues">{p.clues.join(", ")}</span>
                <span className="gr__answers"><span data-right={b.hit || undefined}>{p.names[b.top]}</span> → <span data-right={a.hit || undefined}>{p.names[a.top]}</span></span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
  const s = (n: number) => (n === 1 ? "" : "s"), [up, down] = [g.gained.length, g.lost.length];
  return (
    <div className="gr__changes">
      <p>{up + down} of the {c.field.n} prompts changed between correct and incorrect. The <em>target</em> is blue.</p>
      <p className="gr__heads"><span>Clues</span><span>Answer before → answer after</span></p>
      {list(`${cap(count(up))} answer${s(up)} became correct`, "+", g.gained)}
      {list(`${cap(count(down))} answer${s(down)} became incorrect`, "−", g.lost)}
    </div>
  );
}

export const Card = ({ c }: { c: Chosen }) => <div className="gr__card"><h3>{nameOf(c.g.arm)}</h3><Facts c={c} /><Changes c={c} /></div>;
/** Beside the paper there is room for the two measures alone. */
export const Short = ({ c }: { c: Chosen }) => <div className="gr__card"><h3>{nameOf(c.g.arm)}</h3><Facts c={c} /><p className="gr__note">After doubling, {count(c.g.gained.length)} answer{c.g.gained.length === 1 ? "" : "s"} became correct and {count(c.g.lost.length)} became incorrect.</p></div>;
