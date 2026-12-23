// One round of The Chameleon, acted out: three people who know the secret word, and the model, which does not. It plays once
// when it comes into sight, and every beat can be reached by hand. The words, clues and probabilities are those of the prompt.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Overview } from "../../scripts/overview";
import { percent } from "../chart";
import { reducedMotion } from "../theme";
import { COLUMNS, ROLL, SQUARE } from "./game";
import { Player, type PoseName } from "./Player";
import "./round.css";

type Data = Overview["round"][number];
const CARDS = 1, DICE = 2, SECRET = 3, CLUES = 4, MODEL = 5, GUESS = 6, WRONG = 7;
/** Milliseconds from the roll until the square is lit. */
const FOUND = 1700;
const beats = (target: string, guess: string): readonly { says: string; ms: number }[] => [
  { says: "The Chameleon is a party game. There are sixteen words on the table, and one of them is the secret word.", ms: 4600 },
  { says: "Three players get a code card. The fourth player is the Chameleon and gets no code card.", ms: 4600 },
  { says: `Two dice are rolled. The code card says that this roll means square ${SQUARE}, which is ${target}.`, ms: 6400 },
  { says: "Three players now know the secret word. The Chameleon does not.", ms: 4000 },
  { says: `Each of the three gives a clue, one word about ${target}.`, ms: 5000 },
  { says: "The Chameleon has to guess the secret word from the clues. In this study, the Chameleon is a language model called Qwen3‑4B.", ms: 5200 },
  { says: `The model gives each film a probability. ${guess} has the highest, so ${guess} is its guess.`, ms: 5400 },
  { says: `The guess is wrong. The secret word is ${target}.`, ms: 0 },
];

/** Carries a copy of some words from one thing to another. */
function fly(stage: HTMLElement, words: string, from: Element, to: Element, wait = 0) {
  if (reducedMotion()) return;
  const s = stage.getBoundingClientRect(), a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), mark = document.createElement("span");
  mark.className = "round__flying"; mark.textContent = words; mark.ariaHidden = "true"; stage.append(mark);
  const at = (r: DOMRect) => `translate(${r.x + r.width / 2 - s.x}px, ${r.y + r.height / 2 - s.y}px) translate(-50%, -50%)`;
  const move = mark.animate([{ transform: at(a), opacity: 0 }, { transform: at(a), opacity: 1, offset: 0.12 }, { transform: at(b), opacity: 1, offset: 0.88 }, { transform: at(b), opacity: 0 }], { duration: 900, delay: wait, easing: "cubic-bezier(0.45, 0, 0.2, 1)", fill: "both" });
  move.finished.then(() => mark.remove(), () => mark.remove());
  return () => { move.cancel(); mark.remove(); };
}

export function Round({ data: { names, clues, target, p } }: { data: Data }) {
  const top = p.indexOf(Math.max(...p)), guess = names[top], steps = beats(target, guess), last = steps.length - 1;
  const [beat, setBeat] = useState(0), [read, setRead] = useState(false), [playing, setPlaying] = useState(false), stage = useRef<HTMLDivElement>(null), before = useRef(0);

  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) { seen.disconnect(); if (!reducedMotion()) setPlaying(true); } }, { threshold: 0.6 });
    seen.observe(stage.current!);
    return () => seen.disconnect();
  }, []);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => (beat < last ? setBeat(beat + 1) : setPlaying(false)), steps[beat].ms);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, beat]);
  useLayoutEffect(() => {
    const forward = beat === before.current + 1, box = stage.current!, all = (css: string) => [...box.querySelectorAll(css)];
    before.current = beat;
    if (!forward || reducedMotion()) return;
    const ends: (undefined | (() => void))[] = [];
    if (beat === CARDS) all(".seat__card").forEach((card, i) => {
      const a = card.getBoundingClientRect(), b = box.querySelector(".round__dice")!.getBoundingClientRect();
      const deal = card.animate([{ transform: `translate(${b.x + b.width / 2 - a.x - a.width / 2}px, ${b.y - a.y}px) rotate(14deg)`, opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: "none", opacity: 1 }], { duration: 620, delay: 180 * i, easing: "cubic-bezier(0.3, 0.7, 0.1, 1)", fill: "backwards" });
      ends.push(() => deal.cancel());
    });
    const square = all(".round__word");
    if (beat === DICE) all(".seat__card:not([data-chameleon])").forEach((card) => ends.push(fly(box, target, square[names.indexOf(target)], card, FOUND)));
    if (beat === GUESS) ends.push(fly(box, guess, square[top], all(".seat__says")[3], 1500));
    return () => ends.forEach((end) => end?.());
  }, [beat, guess, names, target, top]);

  // The dice land, the square lights up, and its word reaches the three cards, which then name it.
  useEffect(() => {
    if (beat !== DICE || reducedMotion()) return;
    const timer = setTimeout(() => setRead(true), FOUND + 800);
    return () => { clearTimeout(timer); setRead(false); };
  }, [beat]);
  const known = beat > DICE || (beat === DICE && (read || reducedMotion()));

  const go = (to: number) => { setPlaying(false); setBeat(to); };
  const says = (i: number): string => i === 3 ? (beat >= GUESS ? guess : beat >= SECRET ? "?" : "") : beat >= CLUES ? clues[i] : "";
  const pose = (i: number): PoseName => beat === CLUES && i < 3 ? "speak" : i === 3 && beat >= GUESS ? "speak" : beat >= DICE ? "look" : "idle";
  return (
    <div className="round" ref={stage} data-beat={beat}>
      <p className="round__says" aria-live={playing ? "off" : "polite"}>{steps[beat].says}</p>
      <div className="round__seats">
        {["Player 1", "Player 2", "Player 3", beat >= MODEL ? "Qwen3‑4B" : "Player 4"].map((name, i) => {
          const words = says(i);
          return (
            <div key={i} className="seat" data-model={i === 3 || undefined} style={{ "--i": i } as React.CSSProperties}>
              <span className="seat__says" data-shown={words !== "" || undefined} data-thought={(i === 3 && beat < GUESS) || undefined} data-wrong={(i === 3 && beat >= WRONG) || undefined}><span key={words}>{words}</span></span>
              <Player model={i === 3} pose={pose(i)} />
              <b className="seat__name">{name}</b>
              <span className="seat__card" data-shown={beat >= CARDS || undefined} data-chameleon={i === 3 || undefined}>{i === 3 ? "Chameleon" : known ? <>Secret word<b className="seat__secret">{target}</b></> : "Code card"}</span>
            </div>
          );
        })}
      </div>
      <div className="round__table">
        <div className="round__dice" data-shown={beat >= DICE || undefined} role="img" aria-label={beat >= DICE ? `Dice: ${ROLL.join(" and ")}` : "Dice, not rolled yet"}>{ROLL.map((n, i) => <span key={i} data-die={i}>{beat >= DICE ? n : ""}</span>)}</div>
        <div className="round__board">
          {COLUMNS.map((c) => <span key={c} className="round__edge" data-on={beat === DICE && c === SQUARE[0] || undefined}>{c}</span>)}
          {names.map((name, i) => {
            const secret = beat >= DICE && name === target, chosen = beat >= GUESS && i === top;
            return [
              i % 4 === 0 && <span key={`row-${i}`} className="round__edge round__edge--row" data-on={beat === DICE && String(i / 4 + 1) === SQUARE[1] || undefined}>{i / 4 + 1}</span>,
              <span key={name} className="round__word" data-secret={secret || undefined} data-guess={chosen || undefined} style={{ "--p": beat >= GUESS ? p[i] : 0 } as React.CSSProperties}>
                <span>{name}</span><small data-shown={beat >= GUESS || undefined}>{p[i] < 0.01 ? "<1%" : percent(p[i], 0)}</small>
              </span>,
            ];
          })}
        </div>
      </div>
      <div className="round__keys">
        <button type="button" className="control" onClick={() => { if (beat === last) setBeat(0); setPlaying(!playing); }}>{playing ? "Pause" : beat === last ? "Play again" : "Play"}</button>
        <button type="button" className="control control--plain" disabled={beat === 0} onClick={() => go(beat - 1)}>Back</button>
        <button type="button" className="control control--plain" disabled={beat === last} onClick={() => go(beat + 1)}>Next</button>
        <span className="round__count">{beat + 1} of {steps.length}</span>
      </div>
    </div>
  );
}
