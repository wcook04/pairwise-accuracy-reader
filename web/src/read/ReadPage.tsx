// The paper or its supplement, with one passage in hand. The passage follows the reading line as the page scrolls. Pressing a passage
// keeps it until another is pressed, Escape is pressed, or the switch at the foot of the pane is turned back. An address or a link
// that names a passage lights it, and the passage follows again once the reader scrolls.
import "katex/dist/katex.min.css";
import { use, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { barOver } from "../bar";
import { TermTip } from "../glossary/TermTip";
import { useTerms } from "../glossary/terms";
import { acts, moveFocus, tooSoon } from "../keys";
import { useNarrow, usePhone } from "../phone";
import { navigate, type DocId, type Route, type Tab } from "../router";
import { reducedMotion } from "../theme";
import { useLayer } from "../way/layers";
import { goBack, isNew, useWay } from "../way/way";
import { Contents, useColumn, Where } from "./Contents";
import { Essay } from "./Essay";
import { besideAll } from "./figures";
import { Pane } from "./Pane";
import { find, loadNotes, loadText, noteOf, placesOf } from "./text";
import "./read.css";

type ReadRoute = Extract<Route, { view: "read" }>;
/** Where each text was left, and the place a link within a text was pressed at. */
const left: Partial<Record<DocId, number>> = {};
let linkedFrom = "";

/** The line that the passage in hand is taken from: a third of the way down what the bar leaves. */
const lineAt = () => barOver() + (window.innerHeight - barOver()) * 0.33;

function Reader({ route }: { route: ReadRoute }) {
  const { doc, tab } = route;
  const text = use(loadText(doc)), notes = use(loadNotes()), terms = useTerms();
  const places = useMemo(() => placesOf(text), [text]), order = useMemo(() => [...places.keys()], [places]);
  const beside = useMemo(() => besideAll(text), [text]);
  const root = useRef<HTMLDivElement>(null);
  const node = useCallback((id: string) => root.current?.querySelector<HTMLElement>(`[data-p="${CSS.escape(id)}"]`) ?? null, []);

  const [follow, setFollow] = useState(() => find(text, route.passage) ?? order[0]);
  /** `soft` until the reader scrolls: a passage that an address named, not one that was pressed. */
  const [pin, setPin] = useState<{ id: string; soft: boolean } | null>(null);
  const [alone, setAlone] = useState(false), [drawer, setDrawer] = useState(false), [asked, setAsked] = useState(0);
  const narrow = useNarrow(), phone = usePhone(), column = useColumn();
  const held = !!pin && !pin.soft, now = pin?.id ?? follow, place = places.get(now) ?? places.get(order[0])!;
  const state = useRef({ pin, now, tab, narrow });
  state.current = { pin, now, tab, narrow };

  // ---- The address
  const mine = useRef(false);
  const write = useCallback((passage: string | undefined, push: boolean) => { mine.current = true; navigate({ view: "read", doc, passage, tab: state.current.tab }, { replace: !push }); mine.current = false; }, [doc]);
  const seat = useCallback((id: string, smooth: boolean, at = 0.2) => {
    const el = node(id);
    if (!el) return;
    // The first passage of a section brings its heading with it.
    const head = el.previousElementSibling?.matches(".essay__h") ? el.previousElementSibling : el;
    const over = barOver(), top = head.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: Math.max(0, top - over - (head === el ? (window.innerHeight - over) * at : 24)), behavior: smooth && !reducedMotion() ? "smooth" : "instant" });
  }, [node]);

  const hold = useCallback((id: string) => {
    const had = state.current.pin && !state.current.pin.soft;
    setPin({ id, soft: false });
    write(id, !had);
  }, [write]);
  const free = useCallback(() => { setPin(null); write(undefined, false); }, [write]);

  // A link, Back or an address typed in. What this page writes itself has nothing to add.
  const first = useRef(true);
  useLayoutEffect(() => {
    const id = find(text, route.passage), start = first.current;
    first.current = false;
    if (mine.current || id === state.current.pin?.id) return;
    setPin(id ? { id, soft: true } : null);
    if (id) {
      setFollow(id);
      if (start || isNew()) { seat(id, !start); if (!start) { const el = node(id); if (el) moveFocus(el); } }
    } else if (start && isNew()) window.scrollTo({ top: left[doc] ?? 0, behavior: "instant" });
  }, [route.passage, text, doc, seat, node]);
  useEffect(() => { const keep = () => (left[doc] = window.scrollY); window.addEventListener("scroll", keep, { passive: true }); return () => window.removeEventListener("scroll", keep); }, [doc]);
  // The type arrives after the words and moves them: a passage that an address named is put back in its place.
  useEffect(() => { let off = false; if (route.passage) void document.fonts.ready.then(() => { const p = state.current.pin; if (!off && p?.soft) seat(p.id, false); }); return () => { off = true; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- Following the page
  useEffect(() => {
    const els = [...(root.current?.querySelectorAll<HTMLElement>("[data-p]") ?? [])].filter((el) => !el.dataset.p!.startsWith("ref."));
    let frame = 0, moved = 0;
    const look = () => {
      frame = 0;
      const line = lineAt();
      let id = els[0]?.dataset.p;
      for (const el of els) { if (el.getBoundingClientRect().top > line) break; id = el.dataset.p; }
      if (id) setFollow(id);
      if (state.current.pin?.soft && performance.now() - moved < 400) { setPin(null); write(undefined, false); }
    };
    const scroll = () => { frame ||= requestAnimationFrame(look); };
    const byHand = (e: Event) => {
      if (e instanceof KeyboardEvent && !["ArrowDown", "ArrowUp", "PageDown", "PageUp", " ", "Home", "End"].includes(e.key)) return;
      if (e.target instanceof Element && e.target.closest(".pane, .contents")) return;
      moved = performance.now();
    };
    look();
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", scroll);
    for (const k of ["wheel", "touchmove", "keydown"]) window.addEventListener(k, byHand, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", scroll); window.removeEventListener("resize", scroll); for (const k of ["wheel", "touchmove", "keydown"]) window.removeEventListener(k, byHand); };
  }, [text, write]);

  // What is lit is written on the passage, so that the text is not drawn again.
  useLayoutEffect(() => {
    const el = node(now);
    if (!el) return;
    el.dataset.lit = held ? "held" : "";
    return () => { delete el.dataset.lit; };
  }, [now, held, node]);

  // ---- Pressing and keys
  const close = useCallback(() => { if (state.current.narrow) free(); else setAlone(true); }, [free]);
  const press = (e: React.MouseEvent) => {
    const t = e.target as Element;
    const show = t.closest<HTMLElement>("[data-show]");
    if (show) { setAlone(false); setAsked((n) => n + 1); return hold(show.dataset.show!); }
    const link = t.closest("a[href]");
    if (link) { if (link.getAttribute("href")!.startsWith(`#/${doc}`)) linkedFrom = link.closest<HTMLElement>("[data-p]")?.dataset.p ?? ""; return; }
    // A word that opens its definition under a finger does not also open the pane over it.
    if (t.closest("button") || (phone && t.closest("[data-term]")) || !window.getSelection()?.isCollapsed) return;
    const id = t.closest<HTMLElement>("[data-p]")?.dataset.p;
    if (!id) return;
    if (state.current.pin?.id === id && !state.current.pin.soft) free();
    else hold(id);
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || !acts(e)) return;
      if (e.key === "Escape") { if (drawer) setDrawer(false); else if (state.current.pin) free(); return; }
      const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!step || e.shiftKey || (e.target instanceof Element && e.target.closest(".pane, .tbl"))) return;
      e.preventDefault();
      if (tooSoon(e)) return;
      const id = order[Math.min(order.length - 1, Math.max(0, order.indexOf(state.current.now) + step))];
      hold(id);
      seat(id, !e.repeat);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [order, hold, free, seat, drawer]);

  const go = (id: string) => { const to = find(text, id)!; setPin({ id: to, soft: true }); write(to, !state.current.pin); seat(to, true); };
  const sheet = narrow && held, shown = narrow ? sheet : !alone;
  useLayer(sheet, free);
  useLayer(drawer, () => setDrawer(false), { modal: true });
  useEffect(() => {
    if (!drawer) return;
    const away = (e: PointerEvent) => { if (!(e.target as Element).closest(".contents, .where")) setDrawer(false); };
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  }, [drawer]);
  // On a phone the passage pressed is kept in sight above the sheet that opens over the foot of the page.
  useEffect(() => {
    if (!sheet) return;
    const el = node(now), box = el?.getBoundingClientRect();
    if (el && box && (box.top > window.innerHeight * 0.3 || box.top < barOver())) seat(now, true, 0.03);
  }, [sheet, now, node, seat]);

  // ---- The bar: the contents' button where the column is a drawer, and the way back from a link within this text
  const [bar, setBar] = useState<Element | null>(null);
  useEffect(() => setBar(document.querySelector(".topbar")), []);
  const way = useWay(), back = way && way.page === doc ? way : null;
  const origin = back && linkedFrom ? places.get(linkedFrom) : undefined;

  return (
    <div className="read" ref={root} data-alone={shown || narrow ? undefined : ""} data-doc={doc}>
      <Contents text={text} beside={beside} place={place} open={drawer} onGo={go} onClose={() => setDrawer(false)} />
      <div className="read__column" onClick={press}><Essay text={text} terms={terms} /></div>
      {shown && <Pane text={text} place={place} beside={beside.get(place.passage.id) ?? null} note={noteOf(notes, doc, place.passage.id)} terms={terms} tab={tab} held={held} at={asked}
        onTab={(t: Tab) => navigate({ view: "read", doc, passage: route.passage, tab: t }, { replace: true })} onHold={(on) => (on ? hold(state.current.now) : free())} onPlace={() => seat(now, true)} onClose={close} />}
      {alone && !narrow && <button type="button" className="control pane-open" onClick={() => setAlone(false)}>Show the figures</button>}
      {bar && !column && createPortal(<div className="read__where"><Where place={place} expanded={drawer} onPress={() => setDrawer(!drawer)} /></div>, bar)}
      {bar && back && createPortal(
        <button type="button" className="wayback wayback--here" onClick={() => goBack(back)}>
          <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M7.5 2.5L4 6l3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <span>Back</span>{origin && <span className="wayback__to">to {origin.passage.id === "abstract" ? "the abstract" : origin.passage.id}</span>}
        </button>, bar)}
      <TermTip reference={(id) => places.get(id)?.passage.html} />
    </div>
  );
}
export function ReadPage({ route }: { route: ReadRoute }) { return <Reader key={route.doc} route={route} />; }
