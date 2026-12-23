// The pieces the scenes share: the model's 1,152 heads, a square for each round, bars, and the line that shows a margin.
import type { CSSProperties, ReactNode } from "react";
import { fmt } from "../chart";

const LAYERS = 36, EACH = 32, at = (layer: number, head: number) => [22 + layer * 10, 18 + head * 6.3] as const;
const DOTS = Array.from({ length: LAYERS * EACH }, (_, i) => `M${at(Math.floor(i / EACH), i % EACH).join(" ")}h0`).join("");
/** The model with its attention heads drawn inside its own head: one column of dots for each layer. A head is named layer.number. */
export const Brain = ({ caption, picked, on = [], off = [], sweep }: { caption: ReactNode; picked: readonly string[]; on?: readonly string[]; off?: readonly string[]; sweep?: boolean }) => (
  <figure className="brain">
    <figcaption>{caption}</figcaption>
    <div><svg viewBox="0 0 394 334" aria-hidden="true">
      <path className="brain__limb" d="M197 258 V272 M170 283 Q160 296 156 318 M224 283 Q234 296 238 318" />
      <path className="brain__skin" d="M168 332 L166 286 Q166 274 197 273 Q228 274 228 286 L226 332" />
      <rect className="brain__skin" x="2" y="2" width="390" height="256" rx="26" />
      {sweep && <rect className="brain__sweep" x="12" y="12" width="26" height="208" rx="6" />}
      <circle className="brain__eye" cx="172" cy="238" r="5" /><circle className="brain__eye" cx="222" cy="238" r="5" />
      <path className="brain__dots" d={DOTS} />
      {picked.map((h) => { const [x, y] = at(...(h.split(".").map(Number) as [number, number])); return <circle key={h} className="brain__head" data-on={on.includes(h) || undefined} data-off={off.includes(h) || undefined} cx={x} cy={y} r="4.2" />; })}
    </svg></div>
  </figure>
);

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

/** How far the secret word is ahead of its rival. */
export const Ahead = ({ title, x, max }: { title: ReactNode; x: number; max: number }) => (
  <figure className="ahead" style={{ "--x": x / max } as CSSProperties}>
    <figcaption>{title}</figcaption>
    <div role="img" aria-label={`The secret word is ${fmt(x)} nats ahead of its rival`}><b data-is="rival">Rival</b><i><span>{fmt(x)} nats</span></i><b data-is="target">Secret word</b></div>
    <ol aria-hidden="true">{Array.from({ length: max + 1 }, (_, i) => <li key={i} style={{ "--at": i / max } as CSSProperties}>{i}</li>)}</ol>
  </figure>
);
