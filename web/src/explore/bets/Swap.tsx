// One pair of games with its two bets exchanged, worked out.
import { fmt } from "../../chart";
import { RULES, type BetPair } from "../../study/bets";
import { swapOf } from "./model";

export function Swap({ pair }: { pair: BetPair }) {
  const s = swapOf(pair, "target_1"), [a, b] = s.bets;
  return (
    <table className="game swap">
      <thead><tr><th />{RULES.map((w, i) => <th key={w}>Rule {i + 1}: a miss pays{"\u00a0"}{w}</th>)}<th>Mean of the two</th></tr></thead>
      <tbody>
        <tr><th scope="row">Bets as made</th><td>{a}, pays <b>{fmt(s.made[0])}</b></td><td>{b}, pays <b>{fmt(s.made[1])}</b></td><td><b>{fmt(s.mean)}</b></td></tr>
        <tr><th scope="row">Bets swapped</th><td>{b}, pays <b>{fmt(s.swapped[0])}</b></td><td>{a}, pays <b>{fmt(s.swapped[1])}</b></td><td><b>{fmt(s.meanSwapped)}</b></td></tr>
      </tbody>
    </table>
  );
}
