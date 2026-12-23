// One round of The Chameleon, acted out: three people who know the secret word, and the model, which does not. The words,
// clues and probabilities are those of the prompt.
import { useEffect, useRef, useState, type RefObject } from "react";
import type { Overview } from "../../scripts/overview";
import { reducedMotion } from "../theme";
import { ROLL, SQUARE } from "./game";
import { fly, Scene, useStepForward, type Beat } from "./Scene";
import { Board, CodeCard, Dice, NoCard, Seats, Secret } from "./Table";

type Data = Overview["round"][number];
const [DEAL, NONE, DICE, CODE, SECRET, BLIND, CLUES, , MODEL, GUESS, WRONG] = Array.from({ length: 11 }, (_, i) => i + 1);
const beats = (target: string, guess: string): readonly Beat[] => [
  { says: "The Chameleon is a party game. A card with sixteen words lies on the table, where everyone can see it.", ms: 4600 },
  { says: "Three of the players each get a code card.", ms: 3200 },
  { says: "The fourth player is the Chameleon, and doesn’t get a card.", ms: 3800 },
  { says: `Now two dice are rolled, a yellow one and a blue one. They land on ${ROLL[0]} and ${ROLL[1]}.`, ms: 4400 },
  { says: `On the code card, go ${ROLL[0]} across for the yellow die and ${ROLL[1]} down for the blue die. It says ${SQUARE}.`, ms: 6400 },
  { says: `On the table, ${SQUARE} is column ${SQUARE[0]}, row ${SQUARE[1]}: ${target}. That is the secret word.`, ms: 5600 },
  { says: "The Chameleon has no code card, so it doesn’t know what the secret word is.", ms: 4200 },
  { says: `Players 1, 2 and 3 take turns. Each says one word about ${target}.`, ms: 5000 },
  { says: "A good clue shows the other players that you know the secret word, without giving it away to the Chameleon.", ms: 5600 },
  { says: "The Chameleon has to work out the word from these clues. In this study it is Qwen3‑4B, a language model: a program that reads and writes text.", ms: 5800 },
  { says: `The model gives every word a probability of being the secret word. ${guess} gets the highest, so ${guess} is its guess.`, ms: 6000 },
  { says: `It doesn’t say this guess to the other players. The guess is wrong: the secret word is ${target}.`, ms: 5200 },
  { says: `${target} has the second‑highest probability of the sixteen words. Whether the model did well depends on how its guess is scored, so the next step shows two ways to score it.`, ms: 0 },
];

export function Round({ data }: { data: Data }) {
  const stage = useRef<HTMLDivElement>(null), guess = data.names[data.p.indexOf(Math.max(...data.p))];
  return <Scene kind="game" beats={beats(data.target, guess)} stage={stage}>{(beat) => <Play {...data} beat={beat} guess={guess} stage={stage} />}</Scene>;
}

function Play({ names, clues, target, p, beat, guess, stage }: Data & { beat: number; guess: string; stage: RefObject<HTMLDivElement | null> }) {
  const [read, setRead] = useState(false), known = beat > SECRET || (beat === SECRET && (read || reducedMotion()));
  useStepForward(beat, () => {
    const box = stage.current!, all = (css: string) => [...box.querySelectorAll(css)], square = all(".round__word"), ends: (() => void)[] = [];
    if (beat === SECRET) all(".seat__card:not([data-chameleon])").forEach((card) => ends.push(fly(box, target, square[names.indexOf(target)], card, 1500)));
    if (beat === GUESS) ends.push(fly(box, guess, square[names.indexOf(guess)], all(".seat__says")[3], 1500));
    return () => ends.forEach((end) => end());
  });
  // The square lights up, and its word reaches the three cards, which then name it.
  useEffect(() => {
    if (beat !== SECRET || reducedMotion()) return;
    const timer = setTimeout(() => setRead(true), 2300);
    return () => { clearTimeout(timer); setRead(false); };
  }, [beat]);

  const people = clues.map((clue, i) => ({ name: `Player ${i + 1}`, says: beat >= CLUES ? clue : "", pose: beat === CLUES ? "speak" as const : beat >= DICE ? "look" as const : "idle" as const, card: beat < DEAL ? undefined : known ? <Secret word={target} /> : "Code card" }));
  const model = { name: beat >= MODEL ? "Qwen3‑4B" : "Player 4", says: beat >= GUESS ? guess : beat >= BLIND ? "?" : "", thinks: true, is: beat >= WRONG ? "third" as const : undefined, pose: beat >= DICE ? "look" as const : "idle" as const, card: beat >= NONE ? <NoCard /> : undefined, tail: beat >= NONE };
  return <>
    <div className="round__left" data-held={beat === CODE || undefined}>
      <Seats sitters={[...people, model]} />
      {beat === CODE && <CodeCard />}
    </div>
    <div className="round__table">
      <Dice rolled={beat >= DICE} />
      <Board names={names} p={beat >= GUESS ? p : undefined} target={beat >= SECRET ? target : undefined} guess={beat >= GUESS ? guess : undefined} edge={beat === SECRET ? SQUARE : undefined} />
    </div>
  </>;
}
