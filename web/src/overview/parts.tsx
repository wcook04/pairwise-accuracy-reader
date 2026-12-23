// The pieces the scenes share: the model's 1,152 heads, words in order of probability, a square for each round, and bars.
import type { CSSProperties, ReactNode } from "react";
import { percent } from "../chart";

const LAYERS = 36, EACH = 32, at = (layer: number, head: number) => [22 + layer * 10, 18 + head * 6.3] as const;
const spot = (name: string) => at(...(name.split(".").map(Number) as [number, number]));
const DOTS = Array.from({ length: LAYERS * EACH }, (_, i) => `M${at(Math.floor(i / EACH), i % EACH).join(" ")}h0`).join("");
/** What goes in: the three clues, and the card of words. The shares are the attention that a head gives to each. */
export interface Inputs { clues: readonly string[]; from?: { head: string; shares: readonly number[] } }
/** The model with its attention heads drawn inside its own head: one column of dots for each layer. A head is named layer.number. */
export const Brain = ({ caption, picked, on = [], off = [], sweep, dots = true, inputs, note }: { caption: ReactNode; picked: readonly string[]; on?: readonly string[]; off?: readonly string[]; sweep?: unknown; dots?: boolean; inputs?: Inputs; note?: string }) => {
  const from = inputs?.from, end = from && spot(from.head);
  return (
    <figure className="brain" data-inputs={inputs ? "" : undefined}>
      <figcaption>{caption}</figcaption>
      <div><svg viewBox={inputs ? "-142 -26 536 360" : "0 -26 394 360"} aria-hidden="true">
        <path className="brain__limb" d="M197 2 V-12" /><circle className="brain__eye" cx="197" cy="-16" r="6" />
        <path className="brain__limb" d="M197 258 V272 M170 283 Q160 296 156 318 M224 283 Q234 296 238 318" />
        <path className="brain__skin" d="M168 332 L166 286 Q166 274 197 273 Q228 274 228 286 L226 332" />
        <rect className="brain__skin" x="2" y="2" width="390" height="256" rx="26" />
        {sweep !== undefined && <rect key={String(sweep)} className="brain__sweep" x="12" y="12" width="26" height="208" rx="6" />}
        <circle className="brain__eye" cx="172" cy="238" r="5" /><circle className="brain__eye" cx="222" cy="238" r="5" />
        <path className="brain__dots" data-shown={dots || undefined} d={DOTS} />
        {inputs && [...inputs.clues, "16 words"].map((word, i) => {
          const y = 34 + i * 48 + (i === 3 ? 18 : 0), share = from?.shares[i];
          return <g key={i} className="brain__input">
            {end && share !== undefined ? <path className="brain__look" d={`M-34 ${y} C60 ${y} ${end[0] - 90} ${end[1]} ${end[0]} ${end[1]}`} strokeWidth={Math.max(1.5, 26 * share)} /> : <path className="brain__wire" d={`M-34 ${y} H2`} />}
            <rect x="-140" y={y - 18} width="106" height="36" rx="8" data-card={i === 3 || undefined} /><text key={word} x="-87" y={y + 7}>{word}</text>
          </g>;
        })}
        {picked.map((h) => { const [x, y] = spot(h); return <circle key={h} className="brain__head" data-on={on.includes(h) || undefined} data-off={off.includes(h) || undefined} cx={x} cy={y} r="4.2" />; })}
      </svg></div>
      {inputs && <p className="brain__note">{note}</p>}
    </figure>
  );
};

/** Words in order of their probability, the most probable at the top. A word that overtakes another moves past it. */
export function Chances({ title, names, p, is = {}, only, label = [] }: { title: ReactNode; names: readonly string[]; p: readonly number[]; is?: Record<string, "target" | "rival" | "third">; only?: readonly string[]; label?: readonly string[] }) {
  const order = [...names.keys()].sort((a, b) => p[b] - p[a]);
  return (
    <figure className="chances">
      <figcaption><span>{title}</span></figcaption>
      <ol style={{ "--n": names.length } as CSSProperties}>{names.map((name, i) => (
        <li key={name} data-is={is[name]} data-out={(only && !only.includes(name)) || undefined} style={{ "--rank": order.indexOf(i), "--p": p[i] } as CSSProperties}>
          <span>{name}{label.includes(name) && <small>{is[name] === "rival" ? "the rival" : "secret word"}</small>}</span><i><b>{p[i] < 0.01 ? "<1%" : percent(p[i], 0)}</b></i>
        </li>
      ))}</ol>
    </figure>
  );
}
/** How a guess is marked. */
export const Mark = ({ name, right }: { name: ReactNode; right: boolean }) => <p className="mark" data-right={right || undefined}><span>{name}</span><b>{right ? "✓ correct" : "✗ wrong"}</b></p>;

/** One square for each round, filled where it counts. With `was`, the rounds that changed carry a plus or a minus. */
export function Squares({ title, now, was, total, say, show }: { title: ReactNode; now: string; was?: string; total?: ReactNode; say: string; show?: "gained" | "lost" }) {
  const count = [...now].filter((c) => c === "1").length;
  return (
    <figure className="squares">
      <figcaption><span>{title}</span><b>{total ?? <>{count} <small>of {now.length}</small></>}</b></figcaption>
      <div role="img" aria-label={`${say}: ${count} of ${now.length}`}>
        {[...now].map((c, i) => { const change = was && was[i] !== c ? (c === "1" ? "gained" : "lost") : undefined; return <i key={i} data-in={c === "1" || undefined} data-change={change} data-dim={(show && change !== show) || undefined} style={{ "--i": i } as CSSProperties}>{change && (change === "gained" ? "+" : "−")}</i>; })}
      </div>
    </figure>
  );
}
export const Key = ({ changes }: { changes: boolean }) => <p className="key"><span><i data-in="" />correct</span><span><i />wrong</span>{changes && <><span><i data-in="" data-change="gained">+</i>became correct</span><span><i data-change="lost">−</i>became wrong</span></>}</p>;

export interface Bar { name: ReactNode; x?: number; says?: string; after?: boolean }
export const Bars = ({ title, rows, max }: { title: ReactNode; rows: readonly Bar[]; max: number }) => (
  <figure className="bars">
    <figcaption>{title}</figcaption>
    <ol>{rows.map((r, i) => <li key={i} data-after={r.after || undefined} data-empty={r.x === undefined || undefined}><span>{r.name}</span><i style={{ "--x": r.x === undefined ? 0 : Math.max(0.006, r.x / max) } as CSSProperties}><b>{r.says}</b></i></li>)}</ol>
  </figure>
);

/** What changed, one row for each score or round, with the direction in words. */
export interface Row { name: ReactNode; note?: ReactNode; from: ReactNode; to: ReactNode; way?: "higher" | "lower"; right?: readonly [boolean, boolean] }
export const Change = ({ title, after = "Eight heads doubled", rows }: { title?: ReactNode; after?: string; rows: readonly Row[] }) => {
  const say = (value: ReactNode, right?: boolean) => <>{value}{right !== undefined && <small data-right={right || undefined}>{right ? "✓ correct" : "✗ wrong"}</small>}</>;
  return (
    <table className="change">
      <thead><tr><th scope="col">{title}</th><th scope="col">Unchanged</th><th scope="col">{after}</th></tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i} style={{ "--i": i } as CSSProperties}><th scope="row">{r.name}{r.note && <small>{r.note}</small>}</th><td>{say(r.from, r.right?.[0])}</td><td data-way={r.way}>{say(r.to, r.right?.[1])}{r.way && <small>{r.way === "higher" ? "▲" : "▼"} {r.way}</small>}</td></tr>)}</tbody>
    </table>
  );
};

/** The twenty groups in order, from first to last, by each of two scores. */
export const Ranks = ({ rows }: { rows: readonly { name: string; place: number; says: string }[] }) => (
  <figure className="ranks">
    <figcaption>The twenty groups in order, first to last, by each score</figcaption>
    {rows.map((r) => <div key={r.name}><p><span>{r.name}</span><b>{r.says}</b></p><ol aria-label={`${r.name}: the picked eight are ${r.says}`}>{Array.from({ length: 20 }, (_, i) => <li key={i} data-selected={i + 1 === r.place || undefined} style={{ "--i": i } as CSSProperties}>{i + 1}</li>)}</ol></div>)}
    <p className="key"><span><i data-picked="" />the picked eight</span><span><i />another group of eight heads</span></p>
  </figure>
);
