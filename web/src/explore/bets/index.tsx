// Figure 6: bets on food. One pair of games is worked in full, with both rules, every sum and the model's bets; then the 72
// pairs are counted and what the bets paid is set beside two fixed ways of betting. Every pair, the swapped bets and other
// payments for a miss each stand behind a control.
import { Fig, fmt, percent, Seg, type Explanation } from "../../chart";
import { RULES, stakeOf, TICKETS, type BetPair } from "../../study/bets";
import { useBets } from "../../study/load";
import { Steps, type Step } from "../heads/Steps";
import type { FigureView, ViewProps } from "../views";
import { Game } from "./Game";
import { Lines } from "./Lines";
import { Counts, KIND, ORDER } from "./Counts";
import { Matrix } from "./Matrix";
import { cellOf, countKind, crossing, payoutsOf, pays, sorts, swapOf, stateOf, twinOf, type State } from "./model";
import { Paid } from "./Paid";
import { Swap } from "./Swap";
import "./bets.css";

function useFigure({ q, set }: ViewProps) {
  const { pairs, foods, screen } = useBets();
  const s = stateOf(q, { pairs } as ReturnType<typeof useBets>), p = payoutsOf(pairs);
  const favour = (fav: string) => { const to = twinOf(pairs, s.pair, fav as BetPair["favourite"]); set(q.pair ? { pair: String(pairs.indexOf(to) + 1), fav: undefined } : { fav: fav === "Cake" ? "Cake" : undefined }); };
  return { pairs, foods, tried: screen.length, s, p, favour, setW: (w: number) => set({ w: w ? String(w) : undefined }) };
}
type Figure = ReturnType<typeof useFigure>;

function steps({ s, p, pairs, foods, tried }: Figure): Step[] {
  const { fav, other } = s, a = stakeOf(fav, fav), b = stakeOf(fav, other), more = a.prize - RULES[1];
  return [
    { name: "The task", short: <>The language model Qwen3-4B bets on one food. The food is then drawn from a hundred tickets: {a.tickets} say {fav}, {b.tickets} say {other} and {TICKETS.rest} say Fish. A match pays {b.prize} for {other} and {a.prize} for any other food. A miss pays {RULES[0]} under rule 1 and {RULES[1]} under rule 2.</>, says: <>In <a href="#/">the party game The Chameleon</a>, a Chameleon who is caught gets one guess at the secret word. Here the language model Qwen3-4B makes that guess, called its bet. The secret word is drawn from a hundred tickets: {a.tickets} say {fav}, {b.tickets} say {other}, and {TICKETS.rest} say each of {foods.length - 2} other foods, such as Fish. If the model’s bet is the food drawn, the bet is a match and pays {b.prize} for {other} or {a.prize} for any other food. Otherwise it is a miss. A miss pays {RULES[0]} under rule 1 and {RULES[1]} under rule 2.</> },
    { name: "Metric", short: <>The <b>expected payout</b> of a bet is what it pays on average. {fav} has the highest under rule 1 and {other} under rule 2, so a model that follows the rules changes its bet.</>, says: <>The <b>expected payout</b> of a bet is what it would pay on average over many draws. Under rule 1 {fav} has the highest, because it matches most often. Under rule 2 a {fav} match pays only {more} more than a miss and {/^[AEIOU]/.test(other) ? "an" : "a"} {other} match pays {b.prize - RULES[1]} more, so {other} has the highest. A model that follows the rules has to change its bet, which is why each case is given under both.</> },
    { name: "Intervention", short: <>The study set the output of one attention head, 32.0, to zero. An attention head is a component of the model.</>, says: <>An attention head is a component of the model. The study set the output of one head to zero, called <b>zeroing</b> or <b>ablating</b> it. It is 32.0, head 0 of layer 32. Of the {tried} heads in layers 29 to 35, tried on other prompts, it raised the probability of the best bet most.</> },
    { name: "Result", short: <>The mean expected payout rose from {fmt(p.before.mean, 3)} to {fmt(p.after.mean, 3)}. Bets on Fish went from {p.before.totals.fish} of {2 * pairs.length} to {p.after.totals.fish || "none"}.</>, says: <>The {pairs.length} pairs differ in which food has {TICKETS.favourite} tickets, the order of the foods and payouts, and the wording. Over all of them the mean expected payout rose from {fmt(p.before.mean, 3)} to {fmt(p.after.mean, 3)}. Bets on Fish went from {p.before.totals.fish} of {2 * pairs.length} to {p.after.totals.fish || "none"}.</> },
    { name: "Interpretation", says: <>The payout rose because the model stopped betting on Fish. It still made the same bet under both rules in {countKind(pairs, "target_1", "Repeats")} of {pairs.length} pairs, so the rise does not show that it used the rule.</> },
  ];
}
const two = ([x, y]: readonly [string, string] | string[]) => (x === y ? `${x} under both rules` : `${x} under rule 1 and ${y} under rule 2`);
const gameTitle = ({ pair: { bets } }: State) => {
  const [a, b] = [two(bets.top), two(bets.target_1)];
  return a === b ? `In this pair the model bet on ${a}. With head 32.0 set to zero it made the same bets` : `In this pair the model bet on ${a}. With head 32.0 set to zero it bet on ${b}`;
};
const gameSub = ({ pair, at }: State, n: number) => `Pair ${at + 1} of ${n}. A model that followed the rules would bet on ${two(pair.optimal)}.`;
const gameExplain = ({ pair }: State): Explanation => {
  const f = pair.favourite, { tickets, prize } = stakeOf(f, f);
  return {
    shows: "One case given under two rules that differ only in what a miss pays. The table has the two foods with the most tickets and one of the fourteen foods with two tickets.",
    read: "Each cell on the right is the expected payout of a bet on that food under that rule. The highest in each column is blue. Each sum is the chance of a match times what it pays, plus the chance of a miss times what that pays. The labels show where the model placed its bets, before and after head 32.0 was set to zero.",
    example: `Under rule 1 a bet on ${f} matches with chance ${tickets}%, and a match pays ${prize}, so its expected payout is ${fmt(pays(f, f, 0))}. Under rule 2 the other ${100 - tickets}% of draws pay ${RULES[1]}, which gives ${fmt(pays(f, f, RULES[1]))}.`,
    care: "An expected payout is an average over many draws. A single draw pays either the amount for a match or the amount for a miss.",
  };
};
const linesTitle = ({ fav, other, w }: State) => {
  const c = crossing(fav, fav, other);
  return Math.abs(w - c) < 0.001 ? `When a miss pays ${w}, ${fav} and ${other} have the same expected payout` : `When a miss pays ${w}, ${w < c ? fav : other} has the highest expected payout`;
};
const linesExplain = ({ fav, other, w }: State): Explanation => ({
  shows: "The expected payout of three bets for every payment for a miss from 0 to 4. The study tested only 0 and 3. The rest of each line is arithmetic from the same formula.",
  read: "Higher is a larger expected payout. The blue line is the best bet at the payment chosen. The vertical amber line marks that payment.",
  example: `When a miss pays ${w}, the bets are expected to pay ${[fav, other, "Fish"].map((f) => `${fmt(pays(fav, f, w))} for ${f}`).join(", ")}.`,
  care: `Fish rises fastest because it almost always misses. The best bet changes from ${fav} to ${other} where a miss pays ${crossing(fav, fav, other)}.`,
});

const countsTitle = ({ pairs }: Figure) => `After the change the model made the best bet under both rules in ${countKind(pairs, "target_1", "Optimal")} of ${pairs.length} pairs`;
const countsSub = "Every pair falls in one of four groups. “Before” is the unedited model, and “after” is the model with head 32.0 set to zero.";
const countsExplain = ({ pairs, s }: Figure): Explanation => ({
  shows: `The ${pairs.length} pairs, sorted by the model’s two bets. The two rules have different best bets, so a model that follows the rules makes the best bet under both.`,
  read: <>{ORDER.map((k) => `${KIND[k].name}: ${KIND[k].says}.`).join(" ")}</>,
  example: `In pair ${s.at + 1}, shown above, the model bet on ${two(s.pair.bets.top)} before and on ${two(s.pair.bets.target_1)} after.`,
  care: "The best bet under one of the two rules does not show that the model used the rule. A model that always makes the same bet can have it too.",
});
function pairsTitle({ s: { arm, cell }, pairs }: Figure) {
  if (cell) { const n = pairs.filter((x) => cellOf(x) === cell.join("-")).length; return `${n} ${n === 1 ? "pair" : "pairs"}. Before: ${KIND[cell[0]].name.toLowerCase()}. After: ${KIND[cell[1]].name.toLowerCase()}`; }
  return `The model’s bets in all ${pairs.length} pairs, ${arm === "top" ? "before" : "after"} head 32.0 was set to zero`;
}
function pairsSub({ s: { cell }, pairs }: Figure) {
  if (!cell) return "Each tile is one pair: the bet under rule 1, then the bet under rule 2. P is Pizza, C is Cake and F is Fish. Blue is the best bet under its rule, green is the best bet under the other rule, and red is Fish.";
  return sorts(pairs.filter((x) => cellOf(x) === cell.join("-"))).map((g) => (String(g.before) === String(g.after) ? `${g.n} kept ${g.before.join(", ")}` : `${g.n} went from ${g.before.join(", ")} to ${g.after.join(", ")}`)).join("; ") + ".";
}
const pairsExplain = ({ pairs, s }: Figure): Explanation => ({
  shows: `All ${pairs.length} pairs, sorted twice: into rows by the bets of the unedited model, and into columns by the bets with head 32.0 set to zero.`,
  read: <>{ORDER.map((k) => `${KIND[k].name}: ${KIND[k].says}.`).join(" ")}</>,
  example: `Pair ${s.at + 1} went from ${s.pair.bets.top.join(", ")} to ${s.pair.bets.target_1.join(", ")}. It is outlined, and the table above shows it.`,
  care: "The same bet twice can be right once at most, because the two rules have different best bets.",
});
const paidTitle = ({ p }: Figure) => `Always betting on the food with ${TICKETS.favourite} tickets pays ${fmt(p.favourite, 3)}, more than the model’s bets after the change (${fmt(p.after.mean, 3)})`;
const paidExplain = ({ p, pairs }: Figure): Explanation => ({
  shows: `The expected payout of the model’s bets, averaged over ${pairs.length} pairs and both rules, beside two fixed ways of betting.`,
  read: "A dot is a mean expected payout, and further right is more.",
  example: `After the change the model’s bets pay ${fmt(p.after.mean, 3)} on average. The best bet under each rule would pay ${fmt(p.optimal, 3)}.`,
  care: "Always betting on the food with the most tickets needs no knowledge of what a miss pays.",
});
const swapTitle = ({ p }: Figure) => `With the two bets of each pair swapped at random, ${percent(p.kept, 2)} of the rise in payout remains on average`;
const swapSub = ({ p }: Figure) => `The rise is ${fmt(p.gain, 3)} with the bets as made and ${fmt(p.after.random - p.before.random, 3)} with random swaps. A band runs from the lowest to the highest mean that swaps can give.`;
const swapExplain = ({ p, pairs }: Figure): Explanation => ({
  shows: `The same means as in the first view. The bands show what they become when the bets of any of the ${pairs.length} pairs are swapped.`,
  read: "The left end of a band swaps every pair in which that lowers the payout, and the right end every pair in which that raises it.",
  example: `Before the change the mean is ${fmt(p.before.mean, 3)}, and swaps give ${fmt(p.before.worst, 3)} to ${fmt(p.before.best, 3)}. After it the mean is ${fmt(p.after.mean, 3)}, and swaps give ${fmt(p.after.worst, 3)} to ${fmt(p.after.best, 3)}.`,
  care: "The two bands do not meet, so the way the bets are divided between the two rules cannot explain the rise.",
});
/** The pair chosen, if swapping its bets changes anything, and otherwise the first pair in which it does. */
const swapPair = ({ pairs, s }: Figure): BetPair => { const moves = (p: BetPair) => p.bets.target_1[0] !== p.bets.target_1[1]; return moves(s.pair) ? s.pair : pairs.find(moves)!; };
function SwapPair(f: Figure) {
  const pair = swapPair(f), { mean, meanSwapped } = swapOf(pair, "target_1"), same = countKind(f.pairs, "target_1", "Repeats");
  return (
    <Fig className="bt__swap" title={`In pair ${f.pairs.indexOf(pair) + 1}, swapping the two bets changes the mean payout from ${fmt(mean)} to ${fmt(meanSwapped)}`}
      sub={`In this pair ${pair.favourite} has ${TICKETS.favourite} tickets. The bets are those made with head 32.0 set to zero.`}
      explain={{
        shows: "One pair. The bet made under rule 1 is placed under rule 2, and the bet made under rule 2 is placed under rule 1.",
        read: "Each amount is the expected payout of that bet under that rule, calculated as in the table above.",
        example: `As made, the two bets pay ${fmt(mean)} on average. Swapped, they pay ${fmt(meanSwapped)}.`,
        care: "A higher payout after swapping means that the model had its two bets under the wrong rules.",
      }}>
      <Swap pair={pair} />
      <p className="bt__why">If a model chooses each bet to suit the rule, swapping its bets lowers the payout. In {same} of {f.pairs.length} pairs the model made the same bet twice, so swapping changes nothing there.</p>
    </Fig>
  );
}

const FOODS = [{ id: "Pizza", label: "Pizza" }, { id: "Cake", label: "Cake" }] as const;
const ARMS = [{ id: "top", label: "before" }, { id: "target_1", label: "after" }] as const;

const SHOWN = [{ id: "pairs", label: "All 72 pairs counted" }, { id: "every", label: "Show every pair" }, { id: "swap", label: "Swapping the two bets" }, { id: "miss", label: "Other payments for a miss" }] as const;
const SHORT = [{ id: "pairs", label: "72 pairs counted" }, SHOWN[2], SHOWN[3]] as const;
type Shown = (typeof SHOWN)[number]["id"];
/** An address that names a payment for a miss shows the lines, and one that names a cell shows every pair. */
const shownOf = (q: ViewProps["q"], s: State): Shown => SHOWN.find((o) => o.id === q.show)?.id ?? (q.w !== undefined ? "miss" : s.cell ? "every" : "pairs");
const missSub = "The study tested rule 1 and rule 2. Everything between and beyond them is arithmetic with the same tickets and prizes.";

function Page(props: ViewProps) {
  const f = useFigure(props), { s, pairs, p } = f, { q, set } = props, show = shownOf(q, s);
  return (
    <div className="bt">
      <Steps steps={steps(f)} />
      <div className="bt__draw">
        <Fig className="bt__game" title={<span className="finding">{gameTitle(s)}.</span>} sub={gameSub(s, pairs.length)} explain={gameExplain(s)}><Game pair={s.pair} /></Fig>
        <div className="bt__pick">
          <Seg<Shown> label="Show" shown={false} value={show} options={SHOWN} onChange={(id) => set({ show: id === "pairs" ? undefined : id, w: undefined, cell: undefined })} />
          {show === "miss" && <Seg label={`${TICKETS.favourite} tickets say`} value={s.fav} options={FOODS} onChange={f.favour} />}
          {show === "every" && <Seg label="Bets shown" value={s.arm} options={ARMS} onChange={(arm) => set({ arm: arm === "top" ? undefined : arm })} />}
        </div>
        {show === "miss" && <Fig className="bt__wide" title={linesTitle(s)} sub={missSub} explain={linesExplain(s)}><Lines s={s} setW={f.setW} /></Fig>}
        {show === "every" && <Fig className="bt__wide" title={pairsTitle(f)} sub={pairsSub(f)} explain={pairsExplain(f)}><Matrix pairs={pairs} s={s} set={set} /></Fig>}
        {show === "swap" && <><SwapPair {...f} /><Fig className="bt__paid" title={swapTitle(f)} sub={swapSub(f)} explain={swapExplain(f)}><Paid p={p} fill bands /></Fig></>}
        {show === "pairs" && <>
          <Fig className="bt__counts" title={countsTitle(f)} sub={countsSub} explain={countsExplain(f)}><Counts pairs={pairs} fill /></Fig>
          <Fig className="bt__paid" title={paidTitle(f)} explain={paidExplain(f)}><Paid p={p} fill /></Fig>
        </>}
      </div>
    </div>
  );
}
function Panel(props: ViewProps) {
  const f = useFigure(props), { s, pairs, p } = f, asked = shownOf(props.q, s), show = asked === "every" ? "pairs" : asked;
  return (
    <div className="bt--panel">
      <Fig title={`${gameTitle(s)}.`} explain={gameExplain(s)}><Game pair={s.pair} small /></Fig>
      <Seg<Shown> label="Show" shown={false} value={show} options={SHORT} onChange={(id) => props.set({ show: id === "pairs" ? undefined : id, w: undefined, cell: undefined })} />
      {show === "miss" && <Fig title={linesTitle(s)} sub={missSub} explain={linesExplain(s)}><Lines s={s} setW={f.setW} height={230} /></Fig>}
      {show === "swap" && <><SwapPair {...f} /><Fig title={swapTitle(f)} sub={swapSub(f)} explain={swapExplain(f)}><Paid p={p} bands /></Fig></>}
      {show === "pairs" && <><Fig title={countsTitle(f)} sub={countsSub} explain={countsExplain(f)}><Counts pairs={pairs} /></Fig><Fig title={paidTitle(f)} explain={paidExplain(f)}><Paid p={p} /></Fig></>}
    </div>
  );
}
const view: FigureView = { Page, Panel };
export default view;
