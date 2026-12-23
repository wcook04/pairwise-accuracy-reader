// The first screen: one round of the game, played in the Chameleon's seat against the model's recorded guesses, and then the
// study's 96 rounds at once, before and after the change to the model.
import { use, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { Play as Rounds } from "../../scripts/overview";
import { percent, Seg, tip } from "../chart";
import { load } from "../study/load";
import { reducedMotion } from "../theme";
import { Field } from "./Field";
import { Player } from "./Player";
import { PLAYED, ratio, typical, verdict, type Played } from "./rounds";
import { fly } from "./Scene";
import { NoCard, Seats, Secret } from "./Table";
import "./play.css";

const MODEL = "Qwen3‑4B";
const VERSIONS = [{ id: "0", label: "Unchanged" }, { id: "1", label: "Changed" }] as const;
/** What the one button does next: the round, the 96 rounds, the same with the model changed, and the guesses that changed. */
const [ROUND, ALL, AFTER, TURNED] = [0, 1, 2, 3];
const NEXT = ["See all 96 rounds", "Show the changed model", "Show the guesses that changed", "Go to the study in nine steps"];

export function Play() {
  const { cards, rounds } = use(load<Rounds>("play.json")), mine = rounds.find((r) => r.id === PLAYED)!;
  const [at, setAt] = useState(ROUND), [pick, setPick] = useState<number>(), [version, setVersion] = useState<"0" | "1">("0"), [r, setR] = useState<Played>(mine);
  const stage = useRef<HTMLElement>(null), next = useRef<HTMLButtonElement>(null);
  const k = +version as 0 | 1, names = cards[r.card], done = pick !== undefined, all = at !== ROUND, p = r.p[k], guesses = [pick, ...mine.guess];
  const sums = useMemo(() => {
    const right = (v: 0 | 1) => rounds.filter((x) => x.guess[v] === x.target).length, wins = (v: 0 | 1) => rounds.filter((x) => ratio(x, v) > 0).length;
    return { n: rounds.length, right: [right(0), right(1)], wins: [wins(0), wins(1)], times: [typical(rounds, 0), typical(rounds, 1)].map(Math.round), gained: rounds.filter((x) => x.guess[0] !== x.target && x.guess[1] === x.target).length, lost: rounds.filter((x) => x.guess[0] === x.target && x.guess[1] !== x.target).length,
      /** The longest sentences, which hold the room for the others, so that nothing moves from one dot to the next. */
      longest: [0, 1].map((n) => rounds.map((x) => verdict(x, cards[x.card])[n]).sort((a, b) => b.length - a.length)[0]) };
  }, [rounds, cards]);

  const choose = (i: number) => {
    if (done) return;
    setPick(i);
    const box = stage.current!, card = (j: number) => box.querySelectorAll(".deal")[j], slot = box.querySelectorAll(".slot__word");
    if (!reducedMotion()) [i, ...mine.guess].forEach((j, n) => fly(box, names[j], card(j), slot[n], n * 550));
  };
  // The button takes the keyboard once a guess has made it usable.
  useEffect(() => { if (done) next.current?.focus({ preventScroll: true }); }, [done]);
  const go = (to: number) => {
    tip.hide();
    if (to > TURNED) return document.getElementById("step-1")?.closest("section")?.scrollIntoView({ behavior: reducedMotion() ? "instant" : "smooth" });
    setAt(to); setVersion(to >= AFTER ? "1" : "0"); if (to <= ALL || to === TURNED) setR(mine);
    if (stage.current!.getBoundingClientRect().top < 0) stage.current!.scrollIntoView({ behavior: "instant" });
  };
  const people = r.clues.map((clue, i) => ({ name: `Player ${i + 1}`, says: clue, pose: done ? "look" as const : "speak" as const, card: done ? <Secret word={names[r.target]} /> : <>Secret word<b className="seat__hidden">hidden</b></> }));
  const you = { name: "You", you: true, says: done ? names[pick] : "?", thinks: true, card: <NoCard /> };
  const [pair, change] = done ? verdict(r, names) : [];
  const tag = (i: number) => [i === r.target ? (i === r.guess[k] ? "correct guess" : "secret word") : i === r.guess[k] && "model’s guess", i === r.rival && "rival"].filter(Boolean).join(", ") || (!all && i === pick ? "your guess" : "");
  const own = cards[mine.card][mine.target];

  return (
    <section className="play" ref={stage} aria-labelledby="play-says" data-done={done || undefined} data-all={all || undefined}>
      <h2 id="play-says" aria-live="polite">{
        at === TURNED ? <>{sums.gained + sums.lost} guesses changed: {sums.gained} became correct and {sums.lost} became wrong. {own} is one of the {sums.lost}. Pairwise accuracy is {sums.wins[1]} of {sums.n} before and after, so a study that aims for more correct guesses has to count them as well.</>
        : at === AFTER ? <>After the change, the secret word is {sums.times[1]} times as probable as its rival in a typical round, up from {sums.times[0]}. But {sums.right[1]} guesses are correct, down from {sums.right[0]}.</>
        : at === ALL ? <>Each dot is one of the study’s {sums.n} rounds, and one of them is the round you played. The model guesses the secret word in {sums.right[0]}. Pairwise accuracy counts {sums.wins[0]} as correct, because it compares the secret word with only one other word, its rival.</>
        : done ? <>The secret word is <b data-is="target">{names[r.target]}</b>. Your guess{pick === r.target ? " is correct" : <>, {names[pick]}, is wrong</>}. The model’s guess is {names[r.guess[0]]}, which is {r.guess[0] === r.target ? "correct" : "wrong"}. After the study’s change to the model, its guess is {names[r.guess[1]]}, which is {r.guess[1] === r.target ? "correct" : "wrong"}.</>
        : <>You are the Chameleon. The other three players know which word is the secret word, and each has said one clue about it. Choose the word you think it is.</>}</h2>
      <div className="play__left">
        {all ? <Field rounds={rounds} cards={cards} version={k} only={at === TURNED} chosen={r} onChoose={setR} /> : <>
          <Seats sitters={[...people, you]} />
          <ol className="slots">
            {[<>You</>, <>{MODEL}, a language model</>, <>{MODEL}, changed by the study</>].map((name, n) => {
              const g = done ? guesses[n]! : undefined, correct = g === r.target;
              return (
                <li key={n} className="slot" data-model={n > 0 || undefined} style={{ "--k": n } as CSSProperties}>
                  <i aria-hidden="true"><Player seated model={n > 0} pose="idle" /></i>
                  <span>{name}</span>
                  <p className="slot__word">{g !== undefined && <b data-right={correct || undefined}>{names[g]}<small>{correct ? "✓ correct" : "✗ wrong"}</small></b>}</p>
                </li>
              );
            })}
          </ol>
        </>}
      </div>
      <div className="play__table felt">
        <div className="play__card">{done ? <><span>{all && <b>{r.clues.join(", ")}</b>}Probability that the model gave each word</span><Seg<"0" | "1"> label="Version of the model" shown={false} value={version} options={VERSIONS} onChange={(v) => { setVersion(v); if (at === ALL && v === "1") setAt(AFTER); if (at === AFTER && v === "0") setAt(ALL); }} /></> : <span>The sixteen words on the table</span>}</div>
        <div className="deals">
          {names.map((name, i) => (
            <button key={i} type="button" className="deal" aria-disabled={done || undefined} data-secret={(done && i === r.target) || undefined} data-rival={(done && i === r.rival) || undefined} data-guess={(done && i === r.guess[k]) || undefined} data-pick={(done && !all && i === pick) || undefined} data-shares={done || undefined}
              style={{ "--p": done ? p[i] : 0, "--i": i } as CSSProperties} onClick={() => choose(i)}>
              <span>{name}</span>{done && <><b>{p[i] < 0.01 ? "<1%" : p[i] > 0.995 ? ">99%" : percent(p[i], 0)}</b><small>{tag(i)}</small></>}
            </button>
          ))}
        </div>
      </div>
      <div className="play__end">
        {done ? <dl><div><dt>Pairwise accuracy</dt><dd><span>{pair}</span><span aria-hidden="true">{sums.longest[0]}</span></dd></div><div><dt>The change to the model</dt><dd><span>{change}</span><span aria-hidden="true">{sums.longest[1]}</span></dd></div></dl>
          : <p>{MODEL} was given the same clues and the same sixteen words. The study then changed the model and gave it the clues again: the outputs of eight of its 1,152 attention heads, which are components of the model, were multiplied by two. Both of its guesses appear after yours.</p>}
        <div className="play__keys">
          {all && <button type="button" className="control control--plain" onClick={() => go(at - 1)}>Back</button>}
          <button ref={next} type="button" className="control play__next" onClick={() => go(at + 1)} disabled={!done}>{NEXT[at]}</button>
        </div>
      </div>
    </section>
  );
}
