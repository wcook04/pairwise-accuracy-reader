// The same two tests on every prompt: one column each, in an order that stays when the model is changed.
import { Fragment, useRef, type KeyboardEvent } from "react";
import { tip, useSize } from "../../chart";
import { hitsOf, winsOf } from "../../study/score";
import { stripOf, type Kind } from "./calc";
import type { State } from "./state";

const NAME: Record<Kind, string> = { both: "Both tests passed", missed: "Only the pairwise test passed", lost: "Neither test passed" };
const TESTS = [{ test: "win", ask: "Pairwise win" }, { test: "hit", ask: "Top‑1 hit" }] as const;

export function Strip({ s }: { s: State }) {
  const [box, { w }] = useSize();
  const list = useRef<HTMLDivElement>(null);
  const groups = stripOf(s.run), order = groups.flatMap((g) => g.at), n = order.length;
  const unit = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const side = 13 * unit, end = 6.5 * unit, col = (w - side - end - 2 * 14) / n;
  // Where a column would be too thin to see or to press, each group has lines of its own.
  const line = col >= 9.5;
  const totals = [[winsOf(s.plain), winsOf(s.rows)], [hitsOf(s.plain), hitsOf(s.rows)]];
  const keys = (e: KeyboardEvent) => {
    const here = order.indexOf(s.at);
    const to = { ArrowRight: here + 1, ArrowLeft: here - 1, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    const next = order[(to + n) % n];
    s.choose(next);
    list.current?.querySelector<HTMLElement>(`[data-at="${next}"]`)?.focus();
  };
  const mark = (i: number) => {
    const a = s.plain[i], b = s.rows[i], pr = b.prompt;
    const said = `${pr.clues.join(", ")}. Target: ${pr.target}. ${b.win ? "Pairwise win over" : "No pairwise win over"} the rival, ${pr.rival}. The model’s answer: ${pr.names[b.top]}.`;
    return (
      <button key={i} type="button" role="radio" data-at={i} className="strip__col" data-edge={order.indexOf(i) < 3 || undefined} aria-checked={i === s.at} aria-label={said} tabIndex={i === s.at ? 0 : -1} onClick={() => s.choose(i)}
        onPointerEnter={(e) => e.pointerType === "mouse" && tip.show(e.currentTarget, <><b>{pr.clues.join(", ")}</b><br />Target: {pr.target}<br />Rival: {pr.rival}<br />Model’s answer: {pr.names[b.top]}<br />{b.win ? "Pairwise win" : "No pairwise win"}, {b.hit ? "top‑1 hit" : "no top‑1 hit"}</>)} onPointerLeave={() => tip.hide()}>
        {TESTS.map(({ test }) => <i key={test} data-yes={b[test] || undefined} data-moved={a[test] === b[test] ? undefined : b[test] ? "gained" : "lost"} />)}
      </button>
    );
  };
  const total = ([a, b]: number[]) => <>{s.edited && <><span>{a}</span> → </>}<b>{b}</b> <span>of {n}</span></>;
  const key = <p className="every__key"><span><i data-yes="" />yes</span><span><i />no</span>{s.edited && <><span><i data-yes="" data-moved="gained" />gained</span><span><i data-moved="lost" />lost</span></>}</p>;
  return (
    <div ref={box} className="strip" data-line={line || undefined}>
      {w > 0 && (line ? (
        <div className="strip__grid" style={{ gridTemplateColumns: `${side}px 1fr ${end}px` }}>
          <div className="strip__asks"><span className="strip__quiet">{s.edited ? "Before the change:" : ""}</span>{TESTS.map((t) => <span key={t.test}>{t.ask}</span>)}{key}</div>
          <div ref={list} className="strip__line" role="radiogroup" aria-label="Prompt" onKeyDown={keys}>
            {groups.map((g) => g.at.length > 0 && (
              <div key={g.kind} className="strip__group" data-kind={g.kind} style={{ flex: `${g.at.length} 0 0` }}>
                <p>{NAME[g.kind]}: <b>{g.at.length}</b></p>
                <div className="strip__cols">{g.at.map(mark)}</div>
              </div>
            ))}
          </div>
          <div className="strip__totals"><span />{totals.map((t, i) => <span key={i}>{total(t)}</span>)}</div>
        </div>
      ) : (
        <div className="strip__blocks">
          <dl>{TESTS.map((t, i) => <Fragment key={t.test}><dt>{t.ask} <small>{i ? "lower mark" : "upper mark"}</small></dt><dd>{total(totals[i])}</dd></Fragment>)}</dl>
          {key}
          <div ref={list} role="radiogroup" aria-label="Prompt" onKeyDown={keys}>
            {groups.map((g) => g.at.length > 0 && <div key={g.kind} className="strip__group" data-kind={g.kind}><p>{NAME[g.kind]}: <b>{g.at.length}</b>{g.at.includes(s.at) && ", with this prompt outlined"}</p><div className="strip__cols">{g.at.map(mark)}</div></div>)}
          </div>
        </div>
      ))}
    </div>
  );
}
