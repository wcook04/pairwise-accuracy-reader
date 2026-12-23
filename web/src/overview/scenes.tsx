// Steps 2 to 9, acted out by the same players. Every number comes from scripts/overview.ts.
import type { CSSProperties, ReactNode } from "react";
import type { Overview } from "../../scripts/overview";
import { fmt, percent } from "../chart";
import { earns, FOODS } from "./game";
import { Player } from "./Player";
import { Bars, Brain, Chances, Change, Key, Mark, Ranks, Squares } from "./parts";
import { Scene, type Beat } from "./Scene";
import { NoCard, Seats, Secret } from "./Table";

const MODEL = "Qwen3‑4B", HEADS = ["21.19", "22.11", "23.26", "24.29", "29.6", "29.11", "30.5", "35.25"], EARLY = HEADS.slice(0, 4), LATE = HEADS.slice(4);
const three = (clues: readonly string[], card: ReactNode) => clues.map((says, i) => ({ name: `Player ${i + 1}`, says, card }));
const best = (names: readonly string[], p: readonly number[]) => names[p.indexOf(Math.max(...p))];
const count = (s: string) => [...s].filter((c) => c === "1").length;
const LIST = "The model’s probability for each word (six of the sixteen shown)";
/** How many times as probable the secret word is as its rival, from a margin. */
const times = (margin: number) => { const x = Math.exp(margin); return fmt(x, x < 10 ? 1 : 0); };

/* 2. Two ways to score the guess */
export function Marking({ round: [a, b], film, rounds }: { round: Overview["round"]; film: Overview["cases"]["film"]; rounds: Overview["rounds"] }) {
  const guess = best(film.names, film.before), at = (n: string) => percent(film.before[film.names.indexOf(n)], 0), [TOP, OTHER, PAIR, WHY, CHANCE] = [1, 2, 3, 4, 5], all = rounds.hits.before.length, top = count(rounds.hits.before), above = count(rounds.wins.before);
  const beats: Beat[] = [
    { says: `This is the same round. The model’s guess is ${guess}, the word with the highest probability.`, ms: 4800 },
    { says: `One way to score it: does the secret word have the highest probability? ${a.target} has the second‑highest, so the guess is wrong.`, ms: 5400 },
    { says: `Another way: ignore ${guess}, and compare the probabilities of the secret word and one chosen word. Here that is ${b.target}, called the rival.`, ms: 6000 },
    { says: `${a.target} has ${at(a.target)} and ${b.target} has ${at(b.target)}. The secret word is more probable than its rival, so this counts as correct.`, ms: 5600 },
    { says: `The study does not pick the rival after seeing the guess. It is the secret word of a paired round, where the first clue is ${b.clues[0]} in place of ${a.clues[0]}.`, ms: 7000 },
    { says: "The model is not told the secret word. Random guesses would be scored correct in half of the rounds the second way, and in 1 of 16 the first way, so the second way is easier.", ms: 9000 },
    { says: "So the same round is scored wrong the first way and correct the second way.", ms: 5000 },
    { says: "Studies of language models often compare two words, as in the second way. That does not show whether the model’s guess is correct, so this study uses both ways.", ms: 0 },
  ];
  return (
    <Scene kind="marking" beats={beats}>{(beat) => {
      const r = beat === WHY ? b : a;
      return <>
        <Seats sitters={[...three(r.clues, <Secret word={r.target} is={beat === WHY ? "rival" : "target"} />), { name: MODEL, says: beat === WHY ? "?" : guess, thinks: true, is: beat >= TOP && beat !== WHY ? "third" : undefined, card: <NoCard /> }]} />
        {beat === CHANCE ? <div className="round__table"><Bars title={`Rounds scored correct, out of ${all} that the study used later`} max={all} rows={[{ name: "First way, random guesses", x: all / 16, says: String(all / 16) }, { name: "First way, the model", x: top, says: String(top), after: true }, { name: "Second way, random guesses", x: all / 2, says: String(all / 2) }, { name: "Second way, the model", x: above, says: String(above), after: true }]} /></div> : <div className="round__table" data-waiting={beat === WHY || undefined}>
          <Chances title={LIST} names={film.names} p={film.before} is={{ [a.target]: "target", [guess]: "third", ...(beat >= OTHER && { [b.target]: "rival" as const }) }} label={beat >= OTHER ? [a.target, b.target] : [a.target]} only={beat >= OTHER && beat <= WHY ? [a.target, b.target] : undefined} />
          <div className="marks">
            {beat >= TOP && <Mark name={<>Does the secret word have the highest probability?<small>top‑1 accuracy</small></>} right={false} />}
            {beat >= PAIR && beat !== WHY && <Mark name={<>Is it more probable than its rival?<small>pairwise accuracy</small></>} right />}
          </div>
        </div>}
      </>;
    }}</Scene>
  );
}

/* 3. Changing the model: what goes in, what is doubled, what comes out */
export function Changing({ cases: { film, element }, looks }: { cases: Overview["cases"]; looks: Overview["looks"] }) {
  const [DOTS, CLUES, WORDS, PICK, DOUBLE, AFTER, NEXT, WORSE, MEANS] = [1, 2, 3, 4, 5, 6, 7, 8, 9], share = looks.clues.changed + looks.clues.fixed;
  const at = (c: typeof film, when: "before" | "after", n: string) => percent(c[when][c.names.indexOf(n)], 0), [was, now] = [best(element.names, element.before), best(element.names, element.after)];
  const beats: Beat[] = [
    { says: "Look inside the model. The clues and the sixteen words go in, and a probability for each word comes out.", ms: 5400 },
    { says: "Inside are 1,152 small units called attention heads, drawn here as dots.", ms: 4200 },
    { says: "Each head looks back at parts of the text and passes on 128 numbers. This one looks mostly at the clues.", ms: 6400 },
    { says: "This one looks mostly at the sixteen words.", ms: 4000 },
    { says: "The study chose eight heads in an earlier test, on another task with clues. It tested 42 heads, one at a time, and picked the eight that most raised the probability of one answer compared with another.", ms: 9600 },
    { says: "It multiplied the numbers from these eight heads by two. Nothing else in the model was changed.", ms: 5200 },
    { says: `The same clues go in. The probability of ${film.target} is now ${at(film, "after", film.target)}, up from ${at(film, "before", film.target)}. It is the highest of the sixteen, so the guess is correct.`, ms: 6400 },
    { says: `Here is another round, with the unchanged model. The secret word is ${element.target}. The model guesses ${was}, which is correct.`, ms: 5800 },
    { says: `Double the same eight heads. Now ${now} has the highest probability, ${at(element, "after", now)}, and ${element.target} has ${at(element, "after", element.target)}. So the model guesses ${now}, which is wrong.`, ms: 7600 },
    { says: "The same change corrected one round and made another wrong. Two rounds are too few to say whether doubling gives more correct guesses, so the next step counts them in 96 rounds.", ms: 0 },
  ];
  return (
    <Scene kind="changing" beats={beats}>{(beat) => {
      const c = beat >= NEXT ? element : film, doubled = beat === DOUBLE || beat === AFTER || beat >= WORSE, out = beat === AFTER || beat >= WORSE ? c.after : c.before, guess = best(c.names, out);
      const head = beat === CLUES ? looks.clues : beat === WORDS ? looks.words : undefined;
      return <>
        <Brain caption={doubled ? <b>{MODEL}, eight heads doubled</b> : <b>{MODEL}, unchanged</b>} dots={beat >= DOTS} picked={head ? [head.head] : beat >= PICK ? HEADS : []} on={head ? [head.head] : doubled ? HEADS : []} sweep={beat === 0 || (beat >= AFTER && beat < MEANS) ? beat : undefined}
          inputs={{ clues: c.clues, from: head && { head: head.head, shares: [head.changed, head.fixed / 2, head.fixed / 2, head.words] } }}
          note={beat === CLUES ? `${percent(share, 0)} of this head’s attention is on the clues. Average over 48 rounds.` : beat === WORDS ? `${percent(looks.words.words, 0)} of this head’s attention is on the sixteen words. Average over 48 rounds.` : beat === 0 || (beat >= AFTER && beat < MEANS) ? "The moving bar shows the order in which the model calculates, from left to right." : ""} />
        {beat === MEANS ? <div className="round__table"><Change title="The model’s guess" rows={[film, element].map((r) => { const [x, y] = [best(r.names, r.before), best(r.names, r.after)]; return { name: `${r.target} round`, from: x, to: y, right: [x === r.target, y === r.target] as const }; })} /></div> : <div className="round__table" data-waiting={beat === DOUBLE || undefined}>
          <Chances key={c.target} title={LIST} names={c.names} p={out} is={{ [c.target]: "target", ...(guess !== c.target && { [guess]: "third" as const }) }} label={[c.target]} />
          <div className="marks"><Mark key={guess + beat} name={<>Guess: {guess}</>} right={guess === c.target} /></div>
        </div>}
      </>;
    }}</Scene>
  );
}

const Side = ({ card, doubled, name = MODEL }: { card: ReactNode; doubled?: boolean; name?: string }) => <div className="side seat" data-model="" data-doubled={doubled || undefined}><Player model pose="speak" /><b className="seat__name">{name}</b><span className="seat__card" data-shown="" data-chameleon="">{card}</span></div>;

/* 4. The same change in 96 rounds */
const nth = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"}`;
export function Many({ cases: { film, element }, rounds, groups }: { cases: Overview["cases"]; rounds: Overview["rounds"]; groups: Overview["groups"] }) {
  const { before, after } = rounds.hits, [selected, ...controls] = groups.points, more = controls.filter((c) => c.hits > selected.hits).length, turned = (to: string) => [...after].filter((c, i) => c === to && before[i] !== to).length;
  const ratio = (when: "before" | "after") => film[when][film.names.indexOf(film.target)] / film[when][film.names.indexOf(film.rival)], gap = (when: "before" | "after") => element[when][element.names.indexOf(element.target)] / element[when][element.names.indexOf(element.rival)], say = (x: number) => fmt(x, x < 10 ? 1 : 0), third = best(element.names, element.after), big = (x: number) => Math.round(x).toLocaleString("en-GB"), at = (when: "before" | "after", n: string) => { const p = element[when][element.names.indexOf(n)]; return percent(p, p < 0.005 ? 2 : 0); }, [AFTER, ALL, NOW, WHY, RIVAL, OTHERS, MEANS] = [1, 2, 4, 5, 6, 7, 8], tied = controls.some((c) => c.hits === selected.hits);
  const [won, still] = [count(rounds.wins.before), count(rounds.wins.after)], kept = won === still ? `It was the more probable of the two in ${won} rounds, before and after.` : `It was the more probable of the two in ${won} rounds before and ${still} after.`;
  const beats: Beat[] = [
    { says: `The comparison with the rival can also give a number: how many times as probable the secret word is as its rival. In the unchanged model, ${film.target} was ${say(ratio("before"))} times as probable as ${film.rival}.`, ms: 5600 },
    { says: `With the eight heads doubled, it is ${say(ratio("after"))} times as probable.`, ms: 4400 },
    { says: `The study then used 96 new rounds. In a typical one, the secret word was ${times(groups.unedited.D)} times as probable as its rival in the unchanged model, and ${times(selected.D)} times with the eight heads doubled. ${kept}`, ms: 9400 },
    { says: `Now count the correct guesses. The unchanged model is correct in ${count(before)} of the 96 rounds.`, ms: 5800 },
    { says: `With the eight heads doubled, it is correct in ${count(after)} rounds: ${turned("1")} guesses became correct and ${turned("0")} became wrong.`, ms: 6000 },
    { says: `The ${element.target} round is one of the ${turned("0")} that became wrong. The doubling raised the probability of ${third} from ${at("before", third)} to ${at("after", third)}, and lowered that of ${element.target} from ${at("before", element.target)} to ${at("after", element.target)}. ${third} now has the highest probability, so the model guesses ${third}.`, ms: 9600 },
    { says: `The comparison with the rival does not include ${third}. The probability of the rival, ${element.rival}, fell from ${at("before", element.rival)} to ${at("after", element.rival)}. So ${element.target} is now ${big(gap("after"))} times as probable as its rival, up from ${say(gap("before"))}, in a round where the guess became wrong.`, ms: 10400 },
    { says: `The study also doubled 19 other groups of eight heads, picked at random. The picked eight made the secret word ${times(selected.D)} times as probable as its rival, the highest number of the twenty groups. But ${more} of the others gave more correct guesses.`, ms: 7600 },
    { says: `This is the paper’s main result. The picked eight are first of the twenty groups when scored against the rival, and ${tied ? "tied for " : ""}${nth(more + 1)} when scored by correct guesses. A study that chose heads by the first score would pick these eight, although ${more} other groups give more correct guesses.`, ms: 0 },
  ];
  return (
    <Scene kind="many" beats={beats}>{(beat) => <>
      <Side doubled={beat === AFTER || beat === NOW || beat >= OTHERS} card={beat === ALL || beat === WHY || beat === RIVAL ? "before and after" : beat >= OTHERS ? "twenty groups doubled in turn" : beat === AFTER || beat >= NOW ? "eight heads doubled" : "unchanged"} />
      <div className="round__table">
        {beat <= AFTER ? <Bars key="one" title={`How many times as probable ${film.target} is as ${film.rival}`} max={ratio("after") * 1.4} rows={[{ name: "Unchanged", x: ratio("before"), says: `${say(ratio("before"))} times` }, { name: "Eight heads doubled", ...(beat === AFTER && { x: ratio("after"), says: `${say(ratio("after"))} times` }), after: true }]} />
          : beat === ALL ? <Bars key="all" title="How many times as probable the secret word is as its rival, in a typical round of the 96" max={Math.exp(selected.D) * 1.45} rows={[{ name: "Unchanged", x: Math.exp(groups.unedited.D), says: `${times(groups.unedited.D)} times` }, { name: "Eight heads doubled", x: Math.exp(selected.D), says: `${times(selected.D)} times`, after: true }]} />
          : beat <= NOW ? <><Squares title="Correct guesses, one square for each round" say="Correct guesses" now={beat === NOW ? after : before} was={beat === NOW ? before : undefined} /><Key changes={beat === NOW} /></>
          : beat === WHY || beat === RIVAL ? <Change title={`Probabilities in the ${element.target} round`} rows={[...(beat === WHY ? [{ name: <span data-is="third">{third}</span>, note: "the guess after doubling", from: at("before", third), to: at("after", third), way: "higher" as const }] : []), { name: <span data-is="target">{element.target}</span>, note: "secret word", from: at("before", element.target), to: at("after", element.target), way: "lower" as const }, ...(beat === RIVAL ? [{ name: <span data-is="rival">{element.rival}</span>, note: "the rival", from: at("before", element.rival), to: at("after", element.rival), way: "lower" as const }, { name: `${element.target} compared with ${element.rival}`, note: "how many times as probable", from: `${say(gap("before"))} times`, to: `${big(gap("after"))} times`, way: "higher" as const }] : [])]} />
          : beat === MEANS ? <Ranks rows={[{ name: "Secret word compared with its rival", place: 1, says: "1st" }, { name: "Correct guesses", place: more + 1, says: `${tied ? "tied for " : ""}${nth(more + 1)}` }]} />
          : <Stacks unedited={groups.unedited.hits} selected={selected.hits} controls={controls.map((c) => c.hits)} />}
      </div>
    </>}</Scene>
  );
}
/** The twenty groups, each a dot above its number of correct guesses. */
function Stacks({ unedited, selected, controls }: { unedited: number; selected: number; controls: number[] }) {
  const low = Math.min(selected, ...controls), high = Math.max(selected, ...controls), counts = Array.from({ length: high - low + 1 }, (_, i) => low + i);
  return (
    <figure className="stacks">
      <figcaption>The twenty groups, one mark each, by correct guesses</figcaption>
      <div>{counts.map((n) => <span key={n}>{controls.filter((c) => c === n).map((_, i) => <i key={i} style={{ "--i": n - low + i } as CSSProperties} />)}{n === selected && <i data-selected="" />}<b>{n}</b><small>{n === unedited ? "unchanged model" : n === selected ? "the picked eight" : ""}</small></span>)}</div>
      <p>Correct guesses out of 96</p>
    </figure>
  );
}

/* 5. Which of the eight heads do it */
export function Which({ heads }: { heads: Overview["heads"] }) {
  const arms = [HEADS, LATE, EARLY, HEADS, EARLY];
  const beats: Beat[] = [
    { says: "This was measured in the first 48 rounds of the study. The model works from left to right: four of the eight heads come earlier, and four come later.", ms: 6800 },
    { says: `Double only the four late heads. Compared with its rival, the secret word becomes ${times(heads.late)} times as probable as before, which is almost no change.`, ms: 4800 },
    { says: `Double only the four early heads. Compared with its rival, the secret word becomes ${times(heads.early)} times as probable as before.`, ms: 5000 },
    { says: `Double all eight, and the secret word becomes ${times(heads.all)} times as probable as before, compared with its rival. Doubling only the early four already made it ${times(heads.early)} times.`, ms: 6400 },
    { says: "So, of the eight heads, the early four change the comparison with the rival the most. A guess can be correct without the clues, so the next step tests whether the guesses depend on them.", ms: 0 },
  ];
  return (
    <Scene kind="which" beats={beats}>{(beat) => {
      const row = (name: string, from: number, v: number, after = false) => ({ name, after, ...(beat >= from && { x: Math.exp(v), says: `× ${times(v)}` }) });
      return <>
        <Brain caption={<b>{["The eight picked heads", "Late four doubled", "Early four doubled", "All eight doubled", "The four early heads"][beat]}</b>} picked={HEADS} on={beat ? arms[beat] : []} off={HEADS.filter((h) => !arms[beat].includes(h))} sweep={beat} />
        <div className="round__table"><Bars title="The secret word compared with its rival: how many times as probable as before" max={Math.exp(heads.all) * 1.25} rows={[row("Late four doubled", 1, heads.late), row("Early four doubled", 2, heads.early), row("All eight doubled", 3, heads.all, true)]} /></div>
      </>;
    }}</Scene>
  );
}

/* 6. Checking that the model uses the clue */
export function UsesClue({ round, swap }: { round: Overview["round"]; swap: Overview["swap"] }) {
  const [a, b] = round, [OWN, OTHER, REAL, DOUBLED, MEANS] = [1, 2, 3, 4, 5], apart = (x: Overview["swap"]["before"]) => x.matched - x.swapped;
  const beats: Beat[] = [
    { says: `This step checks that the model uses the clues. These two rounds differ in one clue. Suppose that the model ignores that clue and guesses ${b.target} both times.`, ms: 6400 },
    { says: "Then one of its two guesses is correct.", ms: 3600 },
    { says: "Swap the two secret words, and still one is correct. For a model that ignores the clue, the swap makes no difference.", ms: 6000 },
    { says: `Now the real guesses. In the 96 rounds, ${swap.before.matched} are correct. Keep the guesses and swap the secret words, and ${swap.before.swapped} are. A model that ignored the clue would have the same count both times, so this model uses the clue in many rounds.`, ms: 9600 },
    { says: `With the eight heads doubled, ${swap.after.matched} are correct, and ${swap.after.swapped} after the swap. The model still uses the clue in many rounds.`, ms: 5800 },
    { says: `The difference between the two counts rose from ${apart(swap.before)} to ${apart(swap.after)}, but the number of correct guesses fell from ${swap.before.matched} to ${swap.after.matched}. A larger difference therefore does not mean more correct guesses, so the paper reports both.`, ms: 0 },
  ];
  return (
    <Scene kind="clue" beats={beats}>{(beat) => {
      const swapped = beat === OTHER, words = swapped ? [b.target, a.target] : [a.target, b.target], real = beat >= DOUBLED ? swap.after : swap.before;
      return <>
        {beat >= REAL ? <Side card={beat === REAL ? "unchanged" : "eight heads doubled"} doubled={beat >= DOUBLED} /> : (
          <figure className="pair" data-swapped={swapped || undefined}>
            <figcaption>Two made‑up guesses</figcaption>
            <div className="pair__head"><span>Clues</span><span>Model’s guess</span><span>Secret word</span></div>
            {[a, b].map((r, i) => {
              const right = b.target === words[i];
              return (
                <div className="pair__row" key={r.target}>
                  <p>{r.clues.map((c, j) => <span key={c} data-differs={j === 0 || undefined}>{c}</span>)}</p>
                  <div className="pair__guess seat" data-model=""><Player model pose="speak" /><span className="pair__says" key={beat}>{b.target}{beat >= OWN && <small data-right={right || undefined}>{right ? "✓ correct" : "✗ wrong"}</small>}</span></div>
                  <b className="pair__word" data-is={i ? "rival" : "target"}>{r.target}</b>
                </div>
              );
            })}
          </figure>
        )}
        <div className="round__table">
          {beat < REAL
            ? <Bars key="two" title="Correct guesses, out of these 2" max={2.6} rows={[{ name: "Not swapped", ...(beat >= OWN && { x: 1, says: "1" }), after: true }, { name: "Swapped", ...(beat >= OTHER && { x: 1, says: "1" }) }]} />
            : beat === MEANS ? <Change title="Correct guesses, out of 96" rows={[{ name: "Not swapped", from: swap.before.matched, to: swap.after.matched, way: "lower" }, { name: "Swapped", from: swap.before.swapped, to: swap.after.swapped, way: "lower" }, { name: "Difference", from: apart(swap.before), to: apart(swap.after), way: "higher" }]} />
            : <Bars key="all" title="Correct guesses, out of 96 rounds" max={60} rows={[{ name: "Not swapped", x: real.matched, says: String(real.matched), after: true }, { name: "Swapped", x: real.swapped, says: String(real.swapped) }]} />}
        </div>
      </>;
    }}</Scene>
  );
}

/* 7. The gap can grow while the guess stays the same */
export function Scaling({ film, groups }: { film: Overview["cases"]["film"]; groups: Overview["groups"] }) {
  const squares = film.all.map((x) => x * x), sum = squares.reduce((s, x) => s + x, 0), after = film.before.map((x) => (x * x) / sum), guess = best(film.names, film.before), [selected, ...controls] = groups.points, [TWICE, RATIO, SAME, FAIR, MEANS] = [1, 2, 3, 4, 5];
  const ratio = (p: readonly number[]) => fmt(p[film.names.indexOf(film.target)] / p[film.names.indexOf(film.rival)], 1), most = Math.max(...controls.map((c) => c.scaled));
  const beats: Beat[] = [
    { says: `Here is the ${film.target} round again, in the unchanged model. ${film.target} is ${ratio(film.before)} times as probable as its rival, ${film.rival}.`, ms: 5600 },
    { says: "Now square every probability, and scale them to add up to 100% again. The highest probabilities rise and the lowest ones fall, and their order stays the same.", ms: 6000 },
    { says: `${film.target} is now ${ratio(after)} times as probable as its rival.`, ms: 4200 },
    { says: `But ${guess} still has the highest probability, so the guess is still ${guess}. ${film.target} became more probable compared with its rival, and the guess did not change.`, ms: 6400 },
    { says: `The study allowed for this by evening out the probabilities. In each version of the model it brought them closer together, by the amount that fitted the correct answers best, which makes every ratio smaller. The picked eight still gave the highest number of the twenty groups: the secret word was ${times(selected.scaled)} times as probable as its rival.`, ms: 11000 },
    { says: "So the calculation shown here, which raises high probabilities and lowers low ones, does not explain all of the increase in this comparison. Doubling the eight heads makes the secret word more probable compared with its rival, and the model still gives fewer correct guesses.", ms: 0 },
  ];
  return (
    <Scene kind="scaling" beats={beats}>{(beat) => <>
      {beat >= FAIR ? <Side card="every version" /> : <Seats sitters={[...three(film.clues, <Secret word={film.target} />), { name: MODEL, says: guess, thinks: true, is: beat === SAME ? "third" : undefined, card: <NoCard /> }]} />}
      <div className="round__table">
        {beat === MEANS ? <Change title="In the 96 rounds" rows={[{ name: "Secret word compared with its rival", note: "how many times as probable in a typical round, after evening out", from: `${times(groups.unedited.scaled)} times`, to: `${times(selected.scaled)} times`, way: "higher" }, { name: "Correct guesses", note: "evening out does not change them", from: groups.unedited.hits, to: selected.hits, way: "lower" }]} />
          : beat >= FAIR
          ? <><Bars title="How many times as probable the secret word is as its rival, in a typical round of the 96, after evening out" max={Math.exp(selected.scaled) * 1.3} rows={[{ name: "Unchanged", x: Math.exp(groups.unedited.scaled), says: `${times(groups.unedited.scaled)} times` }, { name: "Picked eight doubled", x: Math.exp(selected.scaled), says: `${times(selected.scaled)} times`, after: true }, { name: "Highest of the 19 other groups", x: Math.exp(most), says: `${times(most)} times` }]} /><p className="step__note">Before evening out: unchanged {times(groups.unedited.D)} times, picked eight doubled {times(selected.D)} times.</p></>
          : <><Chances title={beat >= TWICE ? "After squaring (six of the sixteen shown)" : LIST} names={film.names} p={beat >= TWICE ? after : film.before} is={{ [film.target]: "target", [film.rival]: "rival", ...(beat === SAME && { [guess]: "third" as const }) }} label={[film.target, film.rival]} only={beat === RATIO || beat === 0 ? [film.target, film.rival] : undefined} />
            <div className="marks">{beat === SAME && <Mark name={<>Guess: {guess}</>} right={false} />}</div></>}
      </div>
    </>}</Scene>
  );
}

/* 8. A second test: bets */
export function Betting({ bets }: { bets: Overview["bets"] }) {
  const { example, kinds, before, after } = bets, same = kinds.filter((k) => k === "Repeats").length, [TICKETS, ZERO, THREE, FISH, CUT, MONEY, ALL, MEANS] = [1, 2, 3, 4, 5, 6, 7, 8];
  const beats: Beat[] = [
    { says: "In a second test, the Chameleon has been caught. It gets one guess at the secret word, without any clues.", ms: 5000 },
    { says: "The model is told that the secret word is drawn from 100 tickets. 54 say Pizza, 18 say Cake, 2 say Fish, and 26 say other foods.", ms: 6400 },
    { says: `It is also told the payments. A correct guess pays 4 points, or 7 for Cake. A wrong guess pays nothing. On average, ${example.best[0]} pays most.`, ms: 7200 },
    { says: `Now suppose that a wrong guess pays 3 points. Then ${example.best[1]} pays most, because of its larger prize.`, ms: 5600 },
    { says: `The model guesses ${example.before[0]} in both cases, although only 2 of the 100 tickets say Fish.`, ms: 5000 },
    { says: `The study then multiplied the numbers from one attention head by zero. It is a different head from the eight. Now the model guesses ${example.after[0]} in both cases.`, ms: 6800 },
    { says: `The study used 72 pairs of rounds. In each pair, only the payment for a wrong guess differs. With that head at zero, the average payment for a guess rises from ${fmt(before.paid)} to ${fmt(after.paid)} points.`, ms: 6800 },
    { says: `But in ${same} of the 72 pairs it makes the same guess in both rounds, although the guess that pays most on average is different.`, ms: 6000 },
    { says: `The average payment rose because the model stopped guessing Fish. The model gives the guess that pays most in both rounds of a pair in only ${after.optimal} of the 72 pairs, so a higher payment does not show that the model takes the payments into account.`, ms: 0 },
  ];
  return (
    <Scene kind="betting" beats={beats}>{(beat) => {
      const guess = beat >= CUT ? example.after[0] : beat >= FISH ? example.before[0] : undefined, wrong = beat === THREE ? 3 : 0, top = earns(18, 7, 3) * 1.8;
      const row = (food: string, n: number, prize: number) => (
        <tr key={food} data-guess={food === guess || undefined}>
          <th scope="row">{food}{food === guess && <small>model’s guess</small>}</th>
          <td><b>{n}</b><span className="tickets__pile" key={String(beat >= TICKETS)} data-drop={beat === TICKETS || undefined} aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} style={{ "--i": i } as CSSProperties} />)}</span></td>
          {beat >= ZERO && beat <= THREE && <><td>{prize}</td><td><span className="tickets__pay" data-best={example.best[beat - ZERO] === food || undefined} style={{ "--x": earns(n, prize, wrong) / top } as CSSProperties}><b>{fmt(earns(n, prize, wrong))}</b></span></td></>}
          {(beat === FISH || beat === CUT) && [0, 1].map((k) => <td key={k}>{example.best[k] === food && <em>best guess</em>}</td>)}
        </tr>
      );
      return <>
        {beat >= MONEY ? <Side card={beat === ALL ? "one head at zero" : "before and after"} /> : <Seats sitters={[...[1, 2, 3].map((n) => ({ name: `Player ${n}`, pose: "look" as const, card: undefined })), { name: MODEL, says: guess ?? "?", thinks: !guess, pose: guess ? "speak" : "look", card: beat >= CUT ? <>Chameleon<small>one head at zero</small></> : <>Chameleon<small>caught</small></> }]} />}
        <div className="round__table">
          {beat === MONEY ? <Bars title="Average payment over the 72 pairs, in points" max={3.4} rows={[{ name: "Unchanged", x: before.paid, says: fmt(before.paid) }, { name: "One head at zero", x: after.paid, says: fmt(after.paid), after: true }]} />
            : beat === ALL ? <><Squares title="Same guess in both cases, one square for each pair" say="Pairs with the same guess in both cases" now={kinds.map((k) => (k === "Repeats" ? "1" : "0")).join("")} /><p className="key"><span><i data-in="" />same guess in both cases</span><span><i />different guesses</span></p></>
            : beat === MEANS ? <Change title="In the 72 pairs" after="One head at zero" rows={[{ name: "Average payment", note: "points for each guess", from: fmt(before.paid), to: fmt(after.paid), way: "higher" }, { name: "Guesses of Fish", note: "out of 144", from: before.fish, to: after.fish, way: "lower" }, { name: "Best guess in both rounds", note: "pairs, out of 72", from: before.optimal, to: after.optimal, way: "higher" }]} />
            : <table className="tickets" data-wide={beat <= TICKETS || undefined}>
                <thead><tr><th scope="col">Food</th><th scope="col">Tickets, of 100</th>{beat >= ZERO && beat <= THREE && <><th scope="col">Correct guess pays</th><th scope="col">Average payment if a wrong guess pays <b>{wrong}</b></th></>}{(beat === FISH || beat === CUT) && <><th scope="col">Wrong guess pays 0</th><th scope="col">Wrong guess pays 3</th></>}</tr></thead>
                <tbody>{FOODS.map(([food, n, prize]) => row(food, n, prize))}<tr><th scope="row">13 others</th><td><b>26</b><span className="tickets__pile" key={String(beat >= TICKETS)} data-drop={beat === TICKETS || undefined} aria-hidden="true">{Array.from({ length: 26 }, (_, i) => <i key={i} style={{ "--i": i } as CSSProperties} />)}</span></td>{beat >= ZERO && beat <= THREE && <><td>4</td><td><span className="tickets__pay" style={{ "--x": earns(2, 4, wrong) / top } as CSSProperties}><b>{fmt(earns(2, 4, wrong))} each</b></span></td></>}{(beat === FISH || beat === CUT) && <><td /><td /></>}</tr></tbody>
              </table>}
        </div>
      </>;
    }}</Scene>
  );
}

/* 9. What the paper recommends */
export function Advice({ rounds, changed, groups }: { rounds: Overview["rounds"]; changed: Overview["changed"]; groups: Overview["groups"] }) {
  const both = (from: number, to: number, a: string, b: string) => [{ name: "Secret word compared with its rival", note: "how many times as probable, in a typical round", from: `${times(from)} times`, to: `${times(to)} times`, way: "higher" as const }, { name: "Correct guesses", note: "out of 96", from: count(a), to: count(b), way: count(b) > count(a) ? "higher" as const : "lower" as const }];
  const { hits, wins, small } = rounds, [TOP, FIXED, BROKEN, SMALL, MEANS] = [1, 2, 3, 4, 5];
  const beats: Beat[] = [
    { says: `The doubling made the secret word more probable compared with its rival, on average. The yes‑or‑no score from step 2 did not change: the secret word is more probable than its rival in ${count(wins.before)} of the 96 rounds before the doubling, and in ${count(wins.after)} after.`, ms: 7200 },
    { says: `The paper recommends that a report also says how often the guess is correct. Here that is ${count(hits.before)} rounds before the doubling, and ${count(hits.after)} after.`, ms: 6000 },
    { says: `It should say how many guesses the change made correct. Here there are ${changed.corrected}.`, ms: 4600 },
    { says: `It should also say how many guesses the change made wrong. Here there are ${changed.errors}.`, ms: 4600 },
    { says: `In a smaller model, Qwen3‑1.7B, doubling eight heads gave more correct guesses: ${count(small.after)}, up from ${count(small.before)}. The study tested only these two models.`, ms: 6400 },
    { says: "In both models the secret word became more probable compared with its rival, and only one of them gave more correct guesses. A study that aims for more correct guesses therefore needs to count them.", ms: 0 },
  ];
  return (
    <Scene kind="advice" beats={beats}>{(beat) => {
      if (beat === MEANS) return <><Side name="Both models" card="eight heads doubled" doubled /><div className="round__table"><Change title={MODEL} rows={both(groups.unedited.D, groups.points[0].D, hits.before, hits.after)} /><Change title="Qwen3‑1.7B" rows={both(rounds.smallD.before, rounds.smallD.after, small.before, small.after)} /></div></>;
      const less = beat === SMALL, g = less ? small : hits, turned = (to: string) => [...g.after].filter((c, i) => c === to && g.before[i] !== to).length;
      return <>
        <div className="advice seat" data-model="">
          <Player model pose="speak" />
          <div><h3>The report<small>{less ? "Qwen3‑1.7B" : MODEL}, eight heads doubled</small></h3><ol>
            {!less && <li data-on="">Secret word more probable than its rival<b>{count(wins.before)} → {count(wins.after)}</b></li>}
            <li data-on={beat >= TOP || undefined}>Correct guesses<b>{beat >= TOP && <>{count(g.before)} → {count(g.after)}</>}</b></li>
            <li data-on={beat >= FIXED || undefined}>Guesses that became correct<b>{beat >= FIXED && turned("1")}</b></li>
            <li data-on={beat >= BROKEN || undefined}>Guesses that became wrong<b>{beat >= BROKEN && turned("0")}</b></li>
          </ol></div>
        </div>
        <div className="round__table">
          {beat === 0 ? <><Squares title="Secret word more probable than its rival, one square for each round" say="Rounds where the secret word is more probable than its rival" now={wins.after} /><p className="key"><span><i data-in="" />more probable than its rival</span><span><i />less probable than its rival</span></p></>
            : <><Squares title={`Correct guesses${less ? ", Qwen3‑1.7B" : ""}, one square for each round`} say="Correct guesses" now={g.after} was={g.before} show={beat === FIXED ? "gained" : beat === BROKEN ? "lost" : undefined} /><Key changes /></>}
        </div>
      </>;
    }}</Scene>
  );
}
