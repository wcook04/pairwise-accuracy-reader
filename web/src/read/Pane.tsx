// Beside the text: this site's explanation of the passage in hand, and under it the live figure in the state the passage is about.
import { Suspense, use, useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Guard } from "../explore/Guard";
import { VIEW } from "../explore/views";
import { escape, mark, markerOf, type Term } from "../glossary/terms";
import { nextTab } from "../keys";
import { toFigure, toPassage, type Query, type Tab } from "../router";
import { useThumb } from "../thumb";
import { FIGURE } from "../words";
import { useEdges } from "./edges";
import type { Beside } from "./figures";
import { GraphTab } from "./GraphTab";
import { blocksOf } from "./note";
import { hasGraph, passageName, type Note, type Place, type Text } from "./text";

const TABS: { id: Tab; name: string }[] = [{ id: "figure", name: "Explanation" }, { id: "graph", name: "Graph" }];

/** The tags a note may use, for its symbols: s<sub>i</sub>. Everything else in it is plain text. */
const SYMBOL = /&lt;(\/?)(sub|sup|i)&gt;/g;

function Explanation({ note, terms }: { note: Note; terms: Term[] }) {
  const blocks = useMemo(() => {
    const own = terms.filter((t) => note.terms?.includes(t.id)), marker = markerOf(own), seen = new Set<string>();
    const html = (s: string) => ({ __html: mark(escape(s), marker, seen).replace(SYMBOL, "<$1$2>") }), plain = (s: string) => ({ __html: escape(s).replace(SYMBOL, "<$1$2>") });
    return blocksOf(note.note).map((b) => b.kind === "text" ? { kind: b.kind, html: html(b.text) } : b.kind === "sums" ? { kind: b.kind, lines: b.lines.map(plain) } : { kind: b.kind, rows: b.rows.map((r) => ({ name: plain(r.name), says: html(r.says) })) });
  }, [note, terms]);
  return (
    <section className="says" aria-label="Explanation">{blocks.map((b, i) =>
      b.kind === "text" ? <p key={i} className={i ? undefined : "says__lead"} dangerouslySetInnerHTML={b.html} />
        : b.kind === "sums" ? <ul key={i} className="says__sums">{b.lines.map((l, j) => <li key={j} dangerouslySetInnerHTML={l} />)}</ul>
        : <dl key={i} className="says__rows">{b.rows.map((r, j) => <div key={j}><dt dangerouslySetInnerHTML={r.name} /><dd dangerouslySetInnerHTML={r.says} /></div>)}</dl>)}
    </section>
  );
}

/** Where no figure covers the passage: the terms it needs, each with its definition. */
function Words({ ids, terms }: { ids: string[]; terms: Term[] }) {
  const own = ids.map((id) => terms.find((t) => t.id === id)).filter((t): t is Term => !!t);
  if (!own.length) return null;
  return <section className="says says--terms"><h2 className="says__label">Terms in this passage</h2><dl>{own.map((t) => <div key={t.id}><dt>{t.term}</dt><dd>{t.plain}</dd></div>)}</dl></section>;
}

/** A reference has the passages that cite it. */
function Cited({ text, place }: { text: Text; place: Place }) {
  const by = text.sections.flatMap((s) => s.passages.map((p) => ({ s, p }))).filter(({ p }) => p.html.includes(`data-cite="${place.passage.id}"`));
  return (
    <section className="says"><h2 className="says__label">Cited in</h2>
      <ul className="cited">{by.map(({ s, p }) => <li key={p.id}><a href={toPassage(text.doc, p.id)}>{passageName({ section: s, passage: p, at: 0 })}</a>{" "}{p.head ? <span>{p.head.replace(/\.$/, "")}</span> : s.number && <span dangerouslySetInnerHTML={{ __html: s.title }} />}</li>)}</ul>
    </section>
  );
}

function Figure({ beside: [id, q], at }: { beside: Beside; at: string }) {
  // What the reader changes in the figure lasts until another passage is chosen.
  const [own, setOwn] = useState<{ at: string; q: Query }>({ at, q: {} });
  const now = useMemo<Query>(() => ({ ...q, ...(own.at === at ? own.q : {}) }), [q, own, at]);
  const latest = useRef(at);
  latest.current = at;
  const set = useCallback((patch: Query) => setOwn((o) => ({ at: latest.current, q: { ...(o.at === latest.current ? o.q : {}), ...patch } })), []);
  const { Panel } = VIEW[id];
  return (
    <section className="beside" data-tone={id} aria-label={FIGURE[id].name}>
      <header className="beside__top"><h2><i className="topic__dot" />{FIGURE[id].name}</h2><a href={toFigure(id, now)}>Open full page</a></header>
      <Suspense fallback={<div className="beside__wait" />}><div className="beside__panel"><Guard key={id}><Panel q={now} set={set} /></Guard></div></Suspense>
    </section>
  );
}

interface Props { text: Text; place: Place; beside: Beside | null; note: Note | undefined; terms: Term[]; tab: Tab; held: boolean; /** Counts the times the reader asked for the figure itself. */ at: number; onTab(t: Tab): void; onHold(on: boolean): void; onPlace(): void; onClose(): void }
export function Pane({ text, place, beside, note, terms, tab, held, at, onTab, onHold, onPlace, onClose }: Props) {
  const graph = use(hasGraph()), view: Tab = graph ? tab : "figure", { passage } = place;
  const body = useRef<HTMLDivElement>(null), tabs = useThumb<HTMLDivElement>("[aria-selected=true]", view);
  useEdges(body, `${view} ${passage.id}`);
  // Another passage starts at its explanation. A reader who has gone on to the figure stays at the figure. A figure that is still
  // being drawn is not yet as tall as it will be, so its place is kept for a moment, or until the reader scrolls.
  const past = useRef<number | null>(null), keeping = useRef(0);
  const figure = () => body.current?.querySelector<HTMLElement>(".beside");
  const top = (el: HTMLElement) => el.getBoundingClientRect().top - body.current!.getBoundingClientRect().top + body.current!.scrollTop;
  const stay = useCallback(() => {
    const el = figure();
    if (body.current) body.current.scrollTop = el && past.current !== null ? top(el) + past.current : 0;
  }, []);
  const seen = useRef(at);
  useLayoutEffect(() => {
    if (seen.current !== at) past.current = 0;
    seen.current = at;
    keeping.current = performance.now() + 1500;
    stay();
    const grow = new ResizeObserver(() => { if (performance.now() < keeping.current) stay(); }), all = body.current?.firstElementChild;
    if (all) grow.observe(all);
    return () => grow.disconnect();
  }, [passage.id, view, at, stay]);
  const byHand = () => { keeping.current = 0; };
  const scrolled = () => {
    const el = figure(), y = body.current!.scrollTop;
    if (performance.now() >= keeping.current) past.current = el && y > 40 && y >= top(el) - 40 ? y - top(el) : null;
  };
  return (
    <aside className="pane" aria-label="Beside the text" data-view={view} data-bare={beside ? undefined : ""}>
      <div className="pane__top">
        {graph ? (
          <div ref={tabs} className="tabs" role="tablist" aria-label="Beside the text" onKeyDown={(e) => {
            const to = nextTab(e.key, TABS.findIndex((t) => t.id === view), TABS.length);
            if (to === undefined) return;
            e.preventDefault(); onTab(TABS[to].id); (e.currentTarget.children[to] as HTMLElement).focus();
          }}>
            {TABS.map((t) => <button key={t.id} type="button" role="tab" className="tabs__tab" aria-selected={view === t.id} tabIndex={view === t.id ? 0 : -1} onClick={() => onTab(t.id)}>{t.name}</button>)}
          </div>
        ) : <p className="pane__name">{passageName(place)}{passage.head && <span>{passage.head.replace(/\.$/, "")}</span>}</p>}
        <button type="button" className="pane__close" onClick={onClose} aria-label="Close" title="Close">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
        </button>
      </div>
      <div className="pane__body" ref={body} onScroll={scrolled} onWheel={byHand} onTouchMove={byHand} onPointerDown={byHand} onKeyDown={byHand}>
        {view === "graph" ? <Suspense fallback={null}><GraphTab doc={text.doc} passage={passage.id} /></Suspense> : (
          <div className="pane__in">
            {passage.kind === "ref" ? <Cited text={text} place={place} /> : note && <Explanation note={note} terms={terms} />}
            {beside ? <Figure beside={beside} at={passage.id} /> : note && <Words ids={note.terms ?? []} terms={terms} />}
          </div>
        )}
      </div>
      <div className="pane__bar">
        <button type="button" className="pane__place" onClick={onPlace} title="Go to this passage in the text">{passageName(place)}</button>
        <a className="pane__pdf" href={`${text.pdf}#page=${passage.page}`} target="_blank" rel="noopener">Page {passage.page} of the PDF</a>
        <div className="mode" role="group" aria-label="Passage shown">
          <button type="button" aria-pressed={!held} onClick={() => onHold(false)}>Follow scrolling</button>
          <button type="button" aria-pressed={held} onClick={() => onHold(true)}>Stay here</button>
        </div>
      </div>
    </aside>
  );
}
