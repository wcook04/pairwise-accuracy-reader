// One round of The Chameleon, acted out: three people who know the secret word, and the model, which does not. The words,
// clues and probabilities are those of the prompt.
import { useEffect, useRef, useState, type RefObject } from "react";
import type { Overview } from "../../scripts/overview";
import { reducedMotion } from "../theme";
import { ROLL, SQUARE } from "./game";
import { fly, Scene, useStepForward, type Beat } from "./Scene";
import { Board, Seats, Secret } from "./Table";

type Data = Overview["round"][number];
const CARDS = 1, DICE = 2, SECRET = 3, CLUES = 4, MODEL = 5, GUESS = 6, WRONG = 7;
/** Milliseconds from the roll until the square is lit. */
const FOUND = 1700;
const beats = (target: string, guess: string): readonly Beat[] => [
  { says: "The Chameleon is a party game. There are sixteen words on the table, and one of them is the secret word.", ms: 4600 },
  { says: "Three players get a code card. The fourth player is the Chameleon and gets no code card.", ms: 4600 },
  { says: `Two dice are rolled. The code card says that this roll means square ${SQUARE}, which is ${target}.`, ms: 6400 },
  { says: "Three players now know the secret word. The Chameleon does not.", ms: 4000 },
  { says: `Each of the three gives a clue, one word about ${target}.`, ms: 5000 },
  { says: "The Chameleon has to guess the word from the clues. In this study, it is a language model, Qwen3‑4B.", ms: 5200 },
  { says: `The model gives each film a probability. ${guess} has the highest, so ${guess} is its guess.`, ms: 5400 },
  { says: `The guess is wrong. The secret word is ${target}.`, ms: 0 },
];

export function Round({ data }: { data: Data }) {
  const stage = useRef<HTMLDivElement>(null), guess = data.names[data.p.indexOf(Math.max(...data.p))];
  return <Scene kind="game" beats={beats(data.target, guess)} stage={stage}>{(beat) => <Play {...data} beat={beat} guess={guess} stage={stage} />}</Scene>;
}

function Play({ names, clues, target, p, beat, guess, stage }: Data & { beat: number; guess: string; stage: RefObject<HTMLDivElement | null> }) {
  const [read, setRead] = useState(false), known = beat > DICE || (beat === DICE && (read || reducedMotion()));
  useStepForward(beat, () => {
    const box = stage.current!, all = (css: string) => [...box.querySelectorAll(css)], square = all(".round__word"), ends: (() => void)[] = [];
    if (beat === CARDS) all(".seat__card").forEach((card, i) => {
      const a = card.getBoundingClientRect(), b = box.querySelector(".round__dice")!.getBoundingClientRect();
      const deal = card.animate([{ transform: `translate(${b.x + b.width / 2 - a.x - a.width / 2}px, ${b.y - a.y}px) rotate(14deg)`, opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: "none", opacity: 1 }], { duration: 620, delay: 180 * i, easing: "cubic-bezier(0.3, 0.7, 0.1, 1)", fill: "backwards" });
      ends.push(() => deal.cancel());
    });
    if (beat === DICE) all(".seat__card:not([data-chameleon])").forEach((card) => ends.push(fly(box, target, square[names.indexOf(target)], card, FOUND)));
    if (beat === GUESS) ends.push(fly(box, guess, square[names.indexOf(guess)], all(".seat__says")[3], 1500));
    return () => ends.forEach((end) => end());
  });
  // The dice land, the square lights up, and its word reaches the three cards, which then name it.
  useEffect(() => {
    if (beat !== DICE || reducedMotion()) return;
    const timer = setTimeout(() => setRead(true), FOUND + 800);
    return () => { clearTimeout(timer); setRead(false); };
  }, [beat]);

  const people = clues.map((clue, i) => ({ name: `Player ${i + 1}`, says: beat >= CLUES ? clue : "", pose: beat === CLUES ? "speak" as const : beat >= DICE ? "look" as const : "idle" as const, card: beat < CARDS ? undefined : known ? <Secret word={target} /> : "Code card" }));
  const model = { name: beat >= MODEL ? "Qwen3‑4B" : "Player 4", says: beat >= GUESS ? guess : beat >= SECRET ? "?" : "", thinks: beat < GUESS, is: beat >= WRONG ? "third" as const : undefined, pose: beat >= GUESS ? "speak" as const : beat >= DICE ? "look" as const : "idle" as const, card: beat >= CARDS ? "Chameleon" : undefined };
  return <>
    <Seats sitters={[...people, model]} />
    <div className="round__table">
      <div className="round__dice" role="img" aria-label={beat >= DICE ? `Dice: ${ROLL.join(" and ")}` : "Dice, not rolled yet"}>{ROLL.map((n, i) => <span key={i} data-die={i}>{beat >= DICE ? n : ""}</span>)}</div>
      <Board names={names} p={beat >= GUESS ? p : undefined} target={beat >= DICE ? target : undefined} guess={beat >= GUESS ? guess : undefined} edge={beat === DICE ? SQUARE : undefined} />
    </div>
  </>;
}
