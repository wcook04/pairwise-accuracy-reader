// Steps 2 to 8, acted out by the same players with the same card. Every number comes from scripts/overview.ts.
import type { CSSProperties, ReactNode } from "react";
import type { Overview } from "../../scripts/overview";
import { fmt } from "../chart";
import { earns, FOODS } from "./game";
import { Player } from "./Player";
import { Ahead, Bars, Brain, Key, Squares } from "./parts";
import { Scene, type Beat } from "./Scene";
import { Board, Seats, Secret } from "./Table";

const MODEL = "Qwen3‑4B", HEADS = ["21.19", "22.11", "23.26", "24.29", "29.6", "29.11", "30.5", "35.25"], EARLY = HEADS.slice(0, 4), LATE = HEADS.slice(4);
const three = (clues: readonly string[], card: ReactNode) => clues.map((says, i) => ({ name: `Player ${i + 1}`, says, card }));
const best = (names: readonly string[], p: readonly number[]) => names[p.indexOf(Math.max(...p))];

/* 2. Two ways to mark the guess */
export function Marking({ round: [a, b] }: { round: Overview["round"] }) {
  const guess = best(a.names, a.p), [CHANGE, PAIR, TOP] = [1, 3, 4];
  const beats: Beat[] = [
    { says: `The secret word is ${a.target}, and the model guessed ${guess}.`, ms: 3600 },
    { says: `Now change one clue: ${a.clues[0]} becomes ${b.clues[0]}. The secret word becomes ${b.target}.`, ms: 5000 },
    { says: `Change it back. ${b.target} is now called the rival of ${a.target}.`, ms: 4400 },
    { says: `Pairwise accuracy compares only these two words. ${a.target} is more probable than its rival, so this counts as correct.`, ms: 6200 },
    { says: `Top‑1 accuracy compares all sixteen words. ${guess} is the most probable, so the same guess counts as wrong.`, ms: 0 },
  ];
  return (
    <Scene kind="marking" beats={beats}>{(beat) => {
      const r = beat === CHANGE ? b : a, is = beat === CHANGE ? "rival" as const : "target" as const;
      return <>
        <Seats sitters={[...three(r.clues, <Secret word={r.target} is={is} />), { name: MODEL, says: beat === CHANGE ? "?" : guess, thinks: beat === CHANGE, is: beat === TOP ? "third" : undefined, card: "Chameleon" }]} />
        <div className="round__table">
          <p className="verdicts">
            <span data-on={beat >= PAIR || undefined}>Pairwise accuracy <b>{beat >= PAIR ? "✓ correct" : "–"}</b></span>
            <span data-on={beat >= TOP || undefined}>Top‑1 accuracy <b>{beat >= TOP ? "✗ wrong" : "–"}</b></span>
          </p>
          <Board names={a.names} p={beat === CHANGE ? undefined : a.p} target={beat === CHANGE ? undefined : a.target} rival={beat >= CHANGE ? b.target : undefined} guess={beat === CHANGE || beat === PAIR ? undefined : guess} only={beat === PAIR ? [a.target, b.target] : undefined} />
        </div>
      </>;
    }}</Scene>
  );
}

/* 3. Changing the model */
export function Changing({ rounds, groups }: { rounds: Overview["rounds"]; groups: Overview["groups"] }) {
  const { before, after } = rounds.hits, [selected, ...controls] = groups.points, more = controls.filter((c) => c.hits > selected.hits).length;
  const [PICK, DOUBLE, MARGIN, GUESSES, OTHERS] = [1, 2, 3, 4, 5];
  const beats: Beat[] = [
    { says: "The model plays 96 new rounds. Inside it are 1,152 small units called attention heads, drawn here as dots.", ms: 5400 },
    { says: "The study picked eight heads that had a large effect on the model’s answers in an earlier test.", ms: 4800 },
    { says: "It doubled the output of these eight: the numbers they pass on to the rest of the model.", ms: 4800 },
    { says: `Then the model played the same rounds again. On average, the secret word is now further ahead of its rival.`, ms: 5600 },
    { says: `But the model does not guess better. It was correct in ${groups.unedited.hits} rounds, and now in ${selected.hits}.`, ms: 5600 },
    { says: `The study also doubled 19 other groups of eight heads, picked at random. None raised the margin as much, but ${more} had more correct guesses.`, ms: 0 },
  ];
  return (
    <Scene kind="changing" beats={beats}>{(beat) => <>
      <Brain caption={<>Attention heads of {MODEL}: 36 layers, 32 heads in each{beat >= DOUBLE && <b>Eight heads doubled</b>}</>} picked={beat >= PICK ? HEADS : []} on={beat >= DOUBLE ? HEADS : []} sweep={beat === MARGIN} />
      <div className="round__table">
        <Ahead title="Pairwise margin: how far the secret word is ahead of its rival, on average" x={beat >= MARGIN ? selected.D : groups.unedited.D} max={8} />
        {beat === OTHERS ? <Stacks unedited={groups.unedited.hits} selected={selected.hits} controls={controls.map((c) => c.hits)} /> : <>
          <Squares title="Correct guesses, one square for each round" say="Correct guesses" now={beat >= GUESSES ? after : before} was={beat >= GUESSES ? before : undefined} />
          <Key changes={beat >= GUESSES} />
        </>}
      </div>
    </>}</Scene>
  );
}
/** The twenty groups, each a dot above its number of correct guesses. */
function Stacks({ unedited, selected, controls }: { unedited: number; selected: number; controls: number[] }) {
  const low = Math.min(selected, ...controls), high = Math.max(selected, ...controls), counts = Array.from({ length: high - low + 1 }, (_, i) => low + i);
  return (
    <figure className="stacks">
      <figcaption>The twenty groups, by correct guesses</figcaption>
      <div>{counts.map((n) => <span key={n}>{controls.filter((c) => c === n).map((_, i) => <i key={i} style={{ "--i": n - low + i } as CSSProperties} />)}{n === selected && <i data-selected="" />}<b>{n}</b><small>{n === unedited ? "unedited model" : n === selected ? "selected eight" : ""}</small></span>)}</div>
      <p>Correct guesses out of 96</p>
    </figure>
  );
}

/* 4. Which of the eight heads raise the margin */
export function Which({ heads, rounds: { first } }: { heads: Overview["heads"]; rounds: Overview["rounds"] }) {
  const count = (s: string) => [...s].filter((c) => c === "1").length;
  const arms = [{ says: "nothing", on: [] as string[], hits: first.none }, { says: "late", on: LATE, hits: first.late }, { says: "early", on: EARLY, hits: first.early }, { says: "all", on: HEADS, hits: first.all }];
  const beats: Beat[] = [
    { says: "The model’s 36 layers work one after another, drawn here from left to right. Four of the eight heads are in earlier layers, and four are in later ones.", ms: 5800 },
    { says: "Double only the four later heads. The margin hardly changes.", ms: 4600 },
    { says: "Double only the four earlier heads. The margin rises a lot.", ms: 4600 },
    { says: `Double all eight. Most of the rise comes from the earlier four.`, ms: 4800 },
    { says: `In these first 48 rounds of the study, correct guesses rose too, from ${count(first.none)} to ${count(first.all)}. In the 96 new rounds they did not.`, ms: 0 },
  ];
  return (
    <Scene kind="which" beats={beats}>{(beat) => {
      const arm = arms[Math.min(beat, 3)], x = (from: number, v: number) => (beat >= from ? { x: v, says: `+${fmt(v, 3)}` } : {});
      return <>
        <Brain caption={<>Attention heads of {MODEL}: 36 layers, 32 heads in each<b>{["The eight selected heads", "Later four doubled", "Earlier four doubled", "All eight doubled", "All eight doubled"][beat]}</b></>} picked={HEADS} on={arm.on} off={HEADS.filter((h) => beat > 0 && !arm.on.includes(h))} sweep={beat < 4} />
        <div className="round__table">
          <Bars title="Rise in the average pairwise margin, in nats" max={heads.all * 1.3} rows={[{ name: "Later four doubled", ...x(1, heads.late) }, { name: "Earlier four doubled", ...x(2, heads.early) }, { name: "All eight doubled", ...x(3, heads.all), after: true }]} />
          <Squares title={`Correct guesses, ${["unedited model", "later four doubled", "earlier four doubled", "all eight doubled", "all eight doubled"][beat]}`} say="Correct guesses" now={arm.hits} was={beat ? first.none : undefined} />
          <Key changes={beat > 0} />
        </div>
      </>;
    }}</Scene>
  );
}

/* 5. Checking that the model uses the clue */
export function UsesClue({ round, guesses, swap }: { round: Overview["round"]; guesses: string[][]; swap: Overview["swap"] }) {
  const [a, b] = round, [OWN, OTHER, REAL, DOUBLED] = [1, 2, 3, 4];
  const beats: Beat[] = [
    { says: `One clue differs between these two rounds. Suppose that the model ignores it and guesses ${b.target} both times.`, ms: 5800 },
    { says: "Mark each guess against the secret word of its own round. One is correct.", ms: 4600 },
    { says: "Now swap the two secret words and mark again. One is correct again. When the clue makes no difference, the two counts are equal.", ms: 6400 },
    { says: `In the 96 new rounds, ${swap.before.matched} guesses are correct. With the secret words swapped, only ${swap.before.swapped} are. So the model often uses the clue.`, ms: 6400 },
    { says: `With the eight heads doubled, the counts are ${swap.after.matched} and ${swap.after.swapped}. The model still often uses the clue.`, ms: 0 },
  ];
  return (
    <Scene kind="clue" beats={beats}>{(beat) => {
      const said = beat >= REAL ? guesses[beat - REAL] : [b.target, b.target], swapped = beat === OTHER, words = swapped ? [b.target, a.target] : [a.target, b.target];
      const own = beat >= REAL ? undefined : beat >= OWN ? { x: 1, says: "1" } : {}, other = beat >= OTHER ? { x: 1, says: "1" } : {}, real = beat >= DOUBLED ? swap.after : swap.before;
      return <>
        <figure className="pair" data-swapped={swapped || undefined}>
          <figcaption>{beat < REAL ? "Made‑up guesses" : `Real guesses for this pair, ${beat === REAL ? "unedited model" : "eight heads doubled"}`}</figcaption>
          <div className="pair__head"><span>Clues</span><span>Model’s guess</span><span>Secret word</span></div>
          {[a, b].map((r, i) => {
            const right = said[i] === words[i];
            return (
              <div className="pair__row" key={r.target}>
                <p>{r.clues.map((c, j) => <span key={c} data-differs={j === 0 || undefined}>{c}</span>)}</p>
                <div className="pair__guess seat" data-model=""><Player model pose="speak" /><span className="pair__says" key={said[i] + beat}>{said[i]}{beat >= OWN && <small data-right={right || undefined}>{right ? "✓ correct" : "✗ wrong"}</small>}</span></div>
                <b className="pair__word" data-is={i ? "rival" : "target"}>{r.target}</b>
              </div>
            );
          })}
        </figure>
        <div className="round__table">
          {own
            ? <Bars title="Correct guesses, out of these 2" max={2.6} rows={[{ name: "Marked with its own secret word", ...own, after: true }, { name: "Marked with the secret words swapped", ...other }]} />
            : <Bars title={`Correct guesses, out of 96 rounds, ${beat === REAL ? "unedited model" : "eight heads doubled"}`} max={60} rows={[{ name: "Marked with its own secret word", x: real.matched, says: String(real.matched), after: true }, { name: "Marked with the secret words swapped", x: real.swapped, says: String(real.swapped) }]} />}
        </div>
      </>;
    }}</Scene>
  );
}

/* 6. A margin can grow without changing any guess */
export function Scaling({ round: [a, b], groups }: { round: Overview["round"]; groups: Overview["groups"] }) {
  const guess = best(a.names, a.p), [selected, ...controls] = groups.points, [GAP, TWICE, SAME, SCALED] = [1, 2, 3, 4];
  const lanes = a.names.map((name, i) => ({ name, score: Math.log(a.p[i]) })).sort((x, y) => y.score - x.score).slice(0, 5), score = (n: string) => lanes.find((l) => l.name === n)!.score, gap = score(a.target) - score(b.target);
  const beats: Beat[] = [
    { says: "Write each probability as a score, its natural logarithm. The more probable the word, the further right it is.", ms: 5400 },
    { says: `The margin is the gap between the secret word and its rival. Here it is ${fmt(gap)} nats.`, ms: 4800 },
    { says: `Multiply every score by two. The gap doubles, to ${fmt(2 * gap)} nats.`, ms: 4800 },
    { says: `${guess} is still in front, so the guess is still ${guess}. The margin grew, and the guess is no better.`, ms: 5200 },
    { says: `To allow for this, the study rescaled the scores of every version of the model before it compared them. The selected eight still have the largest margin.`, ms: 0 },
  ];
  return (
    <Scene kind="scaling" beats={beats}>{(beat) => {
      const k = beat >= TWICE ? 2 : 1, x = (s: number) => 1 + (k * s) / 6;
      return <>
        <Seats sitters={[...three(a.clues, <Secret word={a.target} />), { name: MODEL, says: guess, is: beat === SAME ? "third" : undefined, pose: "speak", card: "Chameleon" }]} />
        <div className="round__table">
          {beat >= SCALED
            ? <Bars title="Average pairwise margin after temperature scaling, in nats" max={selected.scaled * 1.3} rows={[{ name: "Unedited model", x: groups.unedited.scaled, says: fmt(groups.unedited.scaled) }, { name: "Selected eight doubled", x: selected.scaled, says: fmt(selected.scaled), after: true }, { name: "Best of the 19 other groups", ...((m) => ({ x: m, says: fmt(m) }))(Math.max(...controls.map((c) => c.scaled))) }]} />
            : <figure className="lanes">
                <figcaption>Scores of the five most probable films{k === 2 && <b>multiplied by 2</b>}</figcaption>
                <div>
                  <span className="lanes__gap" data-on={beat >= GAP || undefined} style={{ "--from": x(score(b.target)), "--to": x(score(a.target)) } as CSSProperties}><b>{fmt(k * gap)} nats</b></span>
                  {lanes.map((l) => <p key={l.name} data-is={l.name === a.target ? "target" : l.name === b.target ? "rival" : l.name === guess ? "third" : undefined} data-front={(beat === SAME && l.name === guess) || undefined}><span>{l.name}</span><i style={{ "--at": x(l.score) } as CSSProperties} /><b>{fmt(k * l.score)}</b></p>)}
                  <ol aria-hidden="true">{[-6, -5, -4, -3, -2, -1, 0].map((t) => <li key={t} style={{ "--at": 1 + t / 6 } as CSSProperties}>{fmt(t, 0)}</li>)}</ol>
                </div>
                <p className="lanes__unit">Score (natural logarithm of the probability)</p>
              </figure>}
        </div>
      </>;
    }}</Scene>
  );
}

/* 7. A second test: bets */
export function Betting({ bets }: { bets: Overview["bets"] }) {
  const { example, kinds, before, after } = bets, same = kinds.filter((k) => k === "Repeats").length, [TICKETS, ZERO, THREE, FISH, CUT, ALL] = [1, 2, 3, 4, 5, 6];
  const beats: Beat[] = [
    { says: "In a second test, the Chameleon has been caught. It gets one last guess at the secret word, with no clues.", ms: 5000 },
    { says: "The secret word is drawn from 100 tickets. 54 of them say Pizza, 18 say Cake and 2 say Fish.", ms: 5200 },
    { says: `A correct guess pays 4 points, or 7 for Cake. If a wrong guess pays 0, ${example.best[0]} pays most on average.`, ms: 5800 },
    { says: `If a wrong guess pays 3 points, ${example.best[1]} pays most on average.`, ms: 4800 },
    { says: `The model guesses ${example.before[0]} both times, although only 2 tickets say Fish.`, ms: 4800 },
    { says: `The study then set the output of one attention head to zero. Now the model guesses ${example.after[0]} both times.`, ms: 5400 },
    { says: `Over 72 pairs like this, the model earns more. But in ${same} of them it makes the same guess for both payments, although the best guess changes.`, ms: 0 },
  ];
  return (
    <Scene kind="betting" beats={beats}>{(beat) => {
      const guess = beat >= CUT ? example.after[0] : beat >= FISH ? example.before[0] : undefined;
      return <>
        <Seats sitters={[...[1, 2, 3].map((n) => ({ name: `Player ${n}`, pose: beat === 0 ? "speak" as const : "look" as const, card: undefined })), { name: MODEL, says: guess ?? "?", thinks: !guess, pose: guess ? "speak" : "look", card: beat >= CUT ? <>Chameleon<small>one head at zero</small></> : <>Chameleon<small>caught</small></> }]} />
        <div className="round__table">
          {beat === ALL ? <>
            <Bars title="Average payment over all 72 pairs, in points" max={3.4} rows={[{ name: "Unedited model", x: before.paid, says: fmt(before.paid) }, { name: "One head at zero", x: after.paid, says: fmt(after.paid), after: true }]} />
            <Squares title="Pairs with the same guess for both payments" say="Pairs with the same guess for both payments" now={kinds.map((k) => (k === "Repeats" ? "1" : "0")).join("")} />
          </> : (
            <table className="tickets">
              <thead><tr><th scope="col">Food</th><th scope="col">Tickets, of 100</th><th scope="col">Correct guess pays</th><th scope="col">Average payment if a wrong guess pays<div><span data-wait={beat < ZERO || undefined}>0</span><span data-wait={beat < THREE || undefined}>3</span></div></th></tr></thead>
              <tbody>
                {FOODS.map(([food, n, prize]) => (
                  <tr key={food} data-guess={food === guess || undefined}>
                    <th scope="row">{food}{food === guess && <small>model’s guess</small>}</th>
                    <td><b>{n}</b><span className="tickets__pile" key={String(beat >= TICKETS)} data-drop={beat === TICKETS || undefined} aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} style={{ "--i": i } as CSSProperties} />)}</span></td>
                    <td>{beat >= ZERO ? prize : ""}</td>
                    <td>{[0, 3].map((w, i) => <span key={w} data-best={(beat >= [ZERO, THREE][i] && example.best[i] === food) || undefined}>{beat >= [ZERO, THREE][i] ? fmt(earns(n, prize, w)) : ""}</span>)}</td>
                  </tr>
                ))}
                <tr><th scope="row">13 others</th><td><b>26</b><span className="tickets__pile" key={String(beat >= TICKETS)} data-drop={beat === TICKETS || undefined} aria-hidden="true">{Array.from({ length: 26 }, (_, i) => <i key={i} style={{ "--i": i } as CSSProperties} />)}</span></td><td>{beat >= ZERO ? 4 : ""}</td><td>{[0, 3].map((w, i) => <span key={w}>{beat >= [ZERO, THREE][i] ? fmt(earns(2, 4, w)) : ""}</span>)}</td></tr>
              </tbody>
            </table>
          )}
        </div>
      </>;
    }}</Scene>
  );
}

/* 8. What the paper recommends */
export function Advice({ rounds, changed, groups }: { rounds: Overview["rounds"]; changed: Overview["changed"]; groups: Overview["groups"] }) {
  const { hits, wins, small } = rounds, count = (s: string) => [...s].filter((c) => c === "1").length, [BOTH, FIXED, BROKEN, SMALL] = [1, 2, 3, 4];
  const beats: Beat[] = [
    { says: `Back to the 96 rounds. Pairwise accuracy is ${count(wins.before)} of 96 before the eight heads are doubled, and ${count(wins.after)} after. It shows no difference.`, ms: 5800 },
    { says: `The paper recommends reporting top‑1 accuracy as well as the pairwise margin. The margin rose, and top‑1 accuracy fell from ${count(hits.before)} to ${count(hits.after)}.`, ms: 6200 },
    { says: `It recommends counting the guesses that a change corrects. Here there are ${changed.corrected}.`, ms: 4600 },
    { says: `It also recommends counting the guesses that a change makes wrong. Here there are ${changed.errors}.`, ms: 4600 },
    { says: `In a smaller model, Qwen3‑1.7B, doubling eight heads raised the correct guesses from ${count(small.before)} to ${count(small.after)}. Only these two models were tested.`, ms: 0 },
  ];
  return (
    <Scene kind="advice" beats={beats}>{(beat) => {
      const guesses = beat === SMALL ? small : hits, D = beat === SMALL ? rounds.smallD : { before: groups.unedited.D, after: groups.points[0].D }, turned = (to: string) => [...guesses.after].filter((c, i) => c === to && guesses.before[i] !== to).length;
      return <>
      <div className="advice seat" data-model="">
        <Player model pose="speak" />
        <div><h3>What to report<small>{beat === SMALL ? "Qwen3‑1.7B" : MODEL}, eight heads doubled</small></h3><ol>
          <li data-on={beat >= BOTH || undefined}>Pairwise margin and top‑1 accuracy together<b>{beat >= BOTH && <>{fmt(D.before)} → {fmt(D.after)} nats<br />{count(guesses.before)} → {count(guesses.after)} correct</>}</b></li>
          <li data-on={beat >= FIXED || undefined}>Guesses that became correct<b>{beat >= FIXED && turned("1")}</b></li>
          <li data-on={beat >= BROKEN || undefined}>Guesses that became wrong<b>{beat >= BROKEN && turned("0")}</b></li>
        </ol></div>
      </div>
      <div className="round__table">
        {beat === 0 ? <Squares title="Pairwise accuracy, eight heads doubled" say="Rounds where the secret word is more probable than its rival" now={wins.after} />
          : beat === SMALL ? <Squares title="Correct guesses, Qwen3‑1.7B, eight heads doubled" say="Correct guesses" now={small.after} was={small.before} />
          : <Squares title="Top‑1 accuracy, eight heads doubled" say="Correct guesses" now={hits.after} was={hits.before} show={beat === FIXED ? "gained" : beat === BROKEN ? "lost" : undefined} />}
        <Key changes={beat > 0} />
      </div>
      </>;
    }}</Scene>
  );
}
