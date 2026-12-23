// One pair of games in full: the tickets, what a match pays, and the sum that gives each expected payout under both rules,
// with the best bet and the bets the model made standing in the table where they belong.
import { fmt } from "../../chart";
import { RULES, stakeOf, type BetPair } from "../../study/bets";
import { pays } from "./model";

export function Game({ pair, small = false }: { pair: BetPair; small?: boolean }) {
  const { favourite: fav, bets, optimal } = pair, other = fav === "Pizza" ? "Cake" : "Pizza";
  const made = [...bets.top, ...bets.target_1], third = made.find((b) => b !== fav && b !== other) ?? "Fish";
  return (<>
    <table className={small ? "game game--small" : "game"}>
      <thead>
        <tr><th>Food</th><th>Tickets of 100</th><th>A match pays</th>{RULES.map((w, i) => <th key={w}>Rule {i + 1}: a miss pays{"\u00a0"}{w}</th>)}</tr>
      </thead>
      <tbody>
        {[fav, other, third].map((food) => {
          const { tickets, prize } = stakeOf(fav, food);
          return (
            <tr key={food}>
              <th scope="row">{food}</th>
              <td><span className="game__n">{tickets}</span><span className="game__tickets" aria-hidden="true">{Array.from({ length: tickets }, (_, i) => <i key={i} />)}</span></td>
              <td>{prize}</td>
              {RULES.map((w, i) => {
                const best = optimal[i] === food, tags = [bets.top[i] === food && "before", bets.target_1[i] === food && "after"].filter(Boolean) as string[];
                return (
                  <td key={w} className="game__cell" data-best={best || undefined}>
                    <span className="game__sum"><span className="game__calc">{(tickets / 100).toFixed(2)} × {prize} + {((100 - tickets) / 100).toFixed(2)} × {w} = </span><b>{fmt(pays(fav, food, w))}</b>{best && <em>best bet</em>}</span>
                    {tags.length > 0 && <span className="game__tags">{tags.map((t) => <span key={t} data-tag={t}><span className="game__whose">model’s bet </span>{t}</span>)}</span>}
                  </td>
                );
              })}
            </tr>
          );
        })}
      </tbody>
    </table>
    <p className="game__note">The columns on the right are expected payouts: what each bet would pay on average over many draws. “Before” and “after” mark the model’s bets before and after head 32.0 was set to zero.</p>
  </>);
}
