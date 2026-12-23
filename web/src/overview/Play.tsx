// The first screen: a round of the game that the visitor plays in the Chameleon's seat, against the model's recorded guesses.
import { use, useRef, useState, type CSSProperties } from "react";
import type { Play as Rounds } from "../../scripts/overview";
import { percent, Seg } from "../chart";
import { load } from "../study/load";
import { reducedMotion } from "../theme";
import { Player } from "./Player";
import { deckOf, verdict, type Played } from "./rounds";
import { fly } from "./Scene";
import { NoCard, Seats, Secret } from "./Table";
import "./play.css";

const MODEL = "Qwen3‑4B";
const VERSIONS = [{ id: "0", label: "Unchanged" }, { id: "1", label: "Changed" }] as const;

export function Play() {
  const { cards, rounds } = use(load<Rounds>("play.json"));
  const [deck, setDeck] = useState(() => deckOf(rounds)), [n, setN] = useState(0), [pick, setPick] = useState<number>(), [won, setWon] = useState([0, 0, 0]), [version, setVersion] = useState<"0" | "1">("0");
  const stage = useRef<HTMLElement>(null), next = useRef<HTMLButtonElement>(null);
  const r: Played = deck[n], names = cards[r.card], done = pick !== undefined, p = r.p[+version], guesses = [pick, ...r.guess];

  const later = rounds.filter((x) => x.id.startsWith("new4b/")), right = (k: 0 | 1) => later.filter((x) => x.guess[k] === x.target).length;

  const choose = (i: number) => {
    if (done) return;
    setPick(i); setWon((w) => w.map((x, k) => x + +([i, ...r.guess][k] === r.target)));
    const box = stage.current!, card = (k: number) => box.querySelectorAll(".deal")[k], slot = box.querySelectorAll(".slot__word");
    if (!reducedMotion()) [i, ...r.guess].forEach((k, at) => fly(box, names[k], card(k), slot[at], at * 550));
    next.current?.focus({ preventScroll: true });
  };
  const on = () => {
    setPick(undefined); setVersion("0");
    if (n + 1 < deck.length) setN(n + 1); else { setDeck(deckOf(rounds)); setN(0); setWon([0, 0, 0]); }
  };
  const people = r.clues.map((clue, i) => ({ name: `Player ${i + 1}`, says: clue, pose: done ? "look" as const : "speak" as const, card: done ? <Secret word={names[r.target]} /> : <>Secret word<b className="seat__hidden">hidden</b></> }));
  const you = { name: "You", you: true, says: done ? names[pick] : "?", thinks: true, card: <NoCard /> };
  const [pair, change] = done ? verdict(r, names) : [];
  const after = n + +done, tag = (i: number) => [i === r.target && "secret word", i === pick && "your guess", i === r.guess[+version] && "model’s guess", i === r.rival && "rival"].filter(Boolean).join(", ");

  return (
    <section className="play" ref={stage} aria-labelledby="play-says" data-done={done || undefined}>
      <h2 id="play-says" aria-live="polite">{done
        ? <>The secret word is <b data-is="target">{names[r.target]}</b>. Your guess{pick === r.target ? " is correct" : <>, {names[pick]}, is wrong</>}. The model’s guess is {names[r.guess[0]]}, which is {r.guess[0] === r.target ? "correct" : "wrong"}. After the study’s change to the model, its guess is {r.guess[0] === r.guess[1] ? "the same" : <>{names[r.guess[1]]}, which is {r.guess[1] === r.target ? "correct" : "wrong"}</>}.</>
        : <>You are the Chameleon. The other three players know which word is the secret word, and each has said one clue about it. Choose the word you think it is.</>}</h2>
      <div className="play__left">
        <Seats sitters={[...people, you]} />
        <ol className="slots">
          {[<>You</>, <>{MODEL}, a language model</>, <>{MODEL}, changed by the study</>].map((name, k) => {
            const g = done ? guesses[k]! : undefined, correct = g === r.target;
            return (
              <li key={k} className="slot" data-model={k > 0 || undefined} data-doubled={k === 2 || undefined} style={{ "--k": k } as CSSProperties}>
                <i aria-hidden="true"><Player seated model={k > 0} pose="idle" /></i>
                <span>{name}</span>
                <p className="slot__word">{g !== undefined && <b key={n} data-right={correct || undefined}>{names[g]}<small>{correct ? "✓ correct" : "✗ wrong"}</small></b>}</p>
                <small>{after > 0 ? `${won[k]} of ${after} correct` : "no guess yet"}</small>
              </li>
            );
          })}
        </ol>
        <p className="play__all">In the study’s {later.length} new rounds the model was correct in {right(0)} unchanged and {right(1)} changed.</p>
      </div>
      <div className="play__table felt">
        <div className="play__card">{done ? <><span>Probability that the model gave each word</span><Seg<"0" | "1"> label="Version of the model" shown={false} value={version} options={VERSIONS} onChange={setVersion} /></> : <span>The sixteen words on the table</span>}</div>
        <div className="deals">
          {names.map((name, i) => (
            <button key={`${r.id}-${i}`} type="button" className="deal" aria-disabled={done || undefined} data-secret={(done && i === r.target) || undefined} data-rival={(done && i === r.rival) || undefined} data-guess={(done && i === r.guess[+version]) || undefined} data-pick={(done && i === pick) || undefined} data-shares={done || undefined}
              style={{ "--p": done ? p[i] : 0, "--i": i } as CSSProperties} onClick={() => choose(i)}>
              <span>{name}</span>{done && <><b>{p[i] < 0.01 ? "<1%" : p[i] > 0.995 ? ">99%" : percent(p[i], 0)}</b><small>{tag(i)}</small></>}
            </button>
          ))}
        </div>
      </div>
      <div className="play__end">
        {done ? <dl><div><dt>Pairwise accuracy</dt><dd>{pair}</dd></div><div><dt>The change to the model</dt><dd>The outputs of eight attention heads, which are components of the model, were multiplied by two. {change}</dd></div></dl>
          : <p>{MODEL} was given the same clues and the same sixteen words. The study then changed the model and gave it the clues again: the outputs of eight of its 1,152 attention heads, which are components of the model, were multiplied by two. Both of its guesses appear after yours.</p>}
        <button ref={next} type="button" className="control play__next" onClick={on} aria-disabled={!done || undefined} disabled={!done}>Next round</button>
      </div>
    </section>
  );
}
