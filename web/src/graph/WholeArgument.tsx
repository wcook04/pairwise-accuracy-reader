// All the claims in the order of the argument, a mark each in its figure's colour, with an arc for every link. The
// claim in hand and its links are amber. The mark that is pointed at gives its name in the line above.
import { useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { useSize } from "../chart/size";
import { FIGURE, FIGURES } from "../words";
import type { Claim, Claims } from "./claims";

const ARCS = 26;

export function WholeArgument({ graph: { claims, links }, home, onGo }: { graph: Claims; home: Claim; onGo(claim: Claim): void }) {
  const [box, { w }] = useSize();
  const row = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<string | null>(null);
  const step = w / claims.length;
  const x = (id: string) => (claims.findIndex((c) => c.id === id) + 0.5) * step;
  const shown = claims.find((c) => c.id === at) ?? home;

  // Each figure's name stands under the longest run of its marks. In a narrow pane the names take two or three rows by turns.
  const names = useMemo(() => {
    const runs = FIGURES.map((figure) => {
      let best = { from: 0, n: 0 };
      for (let i = 0; i < claims.length; i += 1) {
        let n = 0;
        while (claims[i + n]?.figure === figure) n += 1;
        if (n > best.n) best = { from: i, n };
      }
      return { figure, mid: best.from + best.n / 2 };
    }).sort((a, b) => a.mid - b.mid);
    const width = (figure: (typeof FIGURES)[number]) => FIGURE[figure].name.length * 6.15 + 4;
    /** The names of one row, each as near the middle of its marks as the others let it be, or null where they do not fit. */
    const spread = (list: typeof runs) => {
      const out = list.map(({ figure, mid }) => ({ figure, mid: mid * step, w: width(figure), left: mid * step - width(figure) / 2 }));
      if (out.reduce((sum, o) => sum + o.w + 8, -8) > w) return null;
      let edge = w;
      for (const o of [...out].reverse()) { o.left = Math.min(o.left, edge - o.w); edge = o.left - 8; }
      let least = 0;
      for (const o of out) { o.left = Math.max(o.left, least); least = o.left + o.w + 8; }
      return out;
    };
    // As few rows as keep every name close to its marks.
    for (let n = 1; n <= runs.length; n += 1) {
      const rows = Array.from({ length: n }, (_, r) => spread(runs.filter((_, i) => i % n === r)));
      const near = rows.every((row) => row?.every((o) => Math.abs(o.left + o.w / 2 - o.mid) < Math.max(3 * step, 75)));
      if (near || n >= 3) return rows.flatMap((row, r) => (row ?? []).map((o) => ({ ...o, row: r })));
    }
    return [];
  }, [claims, step, w]);
  const rows = Math.max(...names.map((n) => n.row)) + 1;

  const onKeyDown = (e: KeyboardEvent) => {
    const marks = [...row.current!.querySelectorAll("button")];
    const i = marks.indexOf(document.activeElement as HTMLButtonElement);
    const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: marks.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    marks[Math.min(marks.length - 1, Math.max(0, to))].focus();
  };
  const arc = (a: string, b: string) => {
    const [l, r] = [x(a), x(b)].sort((m, n) => m - n);
    const top = ARCS - Math.min(ARCS - 2, 5 + (r - l) / w * 46);
    return `M${l} ${ARCS}C${l} ${top - 4} ${r} ${top - 4} ${r} ${ARCS}`;
  };
  const mine = links.filter((l) => l.from === home.id || l.to === home.id);

  return (
    <nav className="whole" aria-label="All the claims, in the order of the argument">
      <p className="whole__at">
        {shown === home ? `All ${claims.length} claims in the paper’s order. This is claim ${claims.indexOf(home) + 1}.` : <>Claim {claims.indexOf(shown) + 1}: <b>{shown.name}</b></>}
      </p>
      <div ref={box} className="whole__box" style={{ "--step": `${step}px` } as CSSProperties}>
        {w > 0 && <>
          <svg className="whole__arcs" width={w} height={ARCS} aria-hidden="true">
            {links.filter((l) => !mine.includes(l)).map((l) => <path key={`${l.from}>${l.to}`} d={arc(l.from, l.to)} />)}
            {mine.map((l) => <path key={`${l.from}>${l.to}`} data-mine="" d={arc(l.from, l.to)} />)}
          </svg>
          <div ref={row} className="whole__marks" onKeyDown={onKeyDown} onPointerLeave={() => setAt(null)}>
            {claims.map((c) => (
              <button key={c.id} type="button" data-tone={c.figure} aria-label={c.name} aria-current={c === home ? "true" : undefined} tabIndex={c === home ? 0 : -1}
                onClick={() => onGo(c)} onPointerEnter={(e) => e.pointerType === "mouse" && setAt(c.id)} onFocus={() => setAt(c.id)} onBlur={() => setAt(null)}><i /></button>
            ))}
          </div>
          <div className="whole__names" style={{ height: `${rows * 1.35}em` }}>
            {names.map(({ figure, left, row: r }) => <span key={figure} data-tone={figure} style={{ left, top: `${r * 1.35}em` }}>{FIGURE[figure].name}</span>)}
          </div>
        </>}
      </div>
    </nav>
  );
}
