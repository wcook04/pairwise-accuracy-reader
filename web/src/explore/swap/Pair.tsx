// One pair, worked in full: two prompts, the model's two answers, which never move, and the two targets, which change places.
import { useLayoutEffect, useRef, type RefObject } from "react";
import { pairOf, reading, type Chosen } from "./state";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Carries the two targets across to each other's rows when the pair in hand is swapped or put back. */
function useCrossing(c: Chosen): [RefObject<HTMLDivElement | null>, RefObject<HTMLDivElement | null>] {
  const top = useRef<HTMLDivElement>(null), foot = useRef<HTMLDivElement>(null), was = useRef(c);
  const swapped = c.flips[c.at];
  useLayoutEffect(() => {
    const before = was.current;
    was.current = c;
    if (before.study !== c.study || before.flips[c.at] === swapped || still() || !top.current || !foot.current) return;
    const dy = foot.current.offsetTop - top.current.offsetTop;
    const go = (el: HTMLElement, from: number, out: number) => el.animate([{ transform: `translate(0, ${from}px)` }, { transform: `translate(${out}px, ${from / 2}px)` }, { transform: "none" }], { duration: 560, easing: "cubic-bezier(0.45, 0, 0.2, 1)" });
    go(top.current, dy, 26);
    go(foot.current, -dy, -26);
  });
  return [top, foot];
}

export function Pair({ c, onSwap }: { c: Chosen; onSwap(): void }) {
  const { a, b, answers, targets, clue } = pairOf(c, c.at), swapped = c.flips[c.at], places = useCrossing(c);
  const marked = swapped ? [targets[1], targets[0]] : targets, right = answers.map((x, i) => x === marked[i]), n = right.filter(Boolean).length;
  return (
    <div className="sw-pair">
      <div className="sw-pair__grid" role="table" aria-label="The pair in hand">
        <div role="row" className="sw-pair__head"><span role="columnheader">Prompt</span><span role="columnheader">Model’s answer</span><span role="columnheader">{swapped ? "Swapped target" : "Matched target"}</span><span role="columnheader">Marked</span></div>
        {[a, b].map((r, i) => (
          <div role="row" key={i} className="sw-pair__row">
            <span role="cell" className="sw-clues"><small>{i + 1}</small>{r.prompt.clues.map((w, k) => <span key={k} data-differs={k === clue || undefined}>{w}</span>)}</span>
            <span role="cell" className="sw-answer">{answers[i]}</span>
            <div role="cell" className="sw-target" ref={places[i]}>{marked[i]}<small>target of prompt {swapped ? 2 - i : i + 1}</small></div>
            <span role="cell" className="sw-mark" data-right={right[i] || undefined} key={`${swapped}${right[i]}`}>{right[i] ? "Correct" : "Incorrect"}</span>
          </div>
        ))}
      </div>
      <div className="sw-pair__foot">
        <button type="button" className="control" onClick={onSwap}>{swapped ? "Return the two targets" : "Swap the two targets"}</button>
        <p><b>{n} of 2 correct</b> against the {swapped ? "swapped" : "matched"} targets</p>
      </div>
      <p className="sw-reading">{reading(c)}</p>
    </div>
  );
}

/** The same pair before and after doubling, with both markings: Figure 2 of the paper in four numbers. */
export function PairTable({ c }: { c: Chosen }) {
  const row = (arm: "unedited" | "doubled") => {
    const side = c.study[arm], o = side.orders[c.at], { answers } = pairOf({ study: c.study, side }, c.at);
    return <tr key={arm} data-now={arm === c.arm || undefined}><th scope="row">{arm === "unedited" ? "Unedited" : "Doubled"}</th><td>{answers[0]}</td><td>{answers[1]}</td><td><b>{o.kept}</b></td><td><b>{o.swapped}</b></td></tr>;
  };
  return (
    <table className="sw-table">
      <thead><tr><td /><th scope="col">Answer 1</th><th scope="col">Answer 2</th><th scope="col">Correct, matched</th><th scope="col">Correct, swapped</th></tr></thead>
      <tbody>{row("unedited")}{row("doubled")}</tbody>
    </table>
  );
}
