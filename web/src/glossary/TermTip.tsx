// The definition of the term under the pointer or the keyboard, after the Constitution Reader's. One card for the page: it opens
// above the word and stays while the pointer is on the word or on the card. Escape closes it. The number of a reference has the same
// card, with the reference in it.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { barFoot } from "../bar";
import { href } from "../router";
import { useTerms } from "./terms";
import "./glossary.css";

const EDGE = 8, GAP = 7, WORD = "[data-term], [data-cite]";

export function TermTip({ reference }: { reference?(id: string): string | undefined }) {
  const terms = useTerms();
  const [el, setAt] = useState<HTMLElement | null>(null);
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => { el?.setAttribute("aria-describedby", "term-tip"); return () => el?.removeAttribute("aria-describedby"); }, [el]);

  useEffect(() => {
    let timer = 0;
    const word = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement>(WORD) : null);
    const inCard = (t: EventTarget | null) => !!card.current?.contains(t as Node);
    const later = (next: HTMLElement | null, wait: number) => { window.clearTimeout(timer); timer = window.setTimeout(() => setAt(next), wait); };
    const over = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const w = word(e.target);
      if (w) later(w, card.current ? 0 : 60);
      else if (inCard(e.target)) window.clearTimeout(timer);
    };
    const out = (e: PointerEvent) => { if (e.pointerType !== "touch" && (word(e.target) || inCard(e.target))) later(null, 180); };
    const down = (e: PointerEvent) => { if (e.pointerType === "touch" && !word(e.target) && !inCard(e.target)) later(null, 0); };
    const up = (e: PointerEvent) => { const w = e.pointerType === "touch" ? word(e.target) : null; if (w?.dataset.term) later(w, 0); };
    const focus = (e: FocusEvent) => { const w = word(e.target); if (w?.matches(":focus-visible")) later(w, 0); };
    const blur = (e: FocusEvent) => { if ((word(e.target) || inCard(e.target)) && !inCard(e.relatedTarget)) later(null, 0); };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && card.current) { e.stopPropagation(); setAt(null); }
      else if (e.key === "Enter" && word(e.target)?.dataset.term) { e.preventDefault(); card.current?.querySelector<HTMLElement>("a")?.focus({ preventScroll: true }); }
    };
    const away = (e: Event) => { if (!inCard(e.target)) setAt(null); };
    const on: [string, (e: never) => void][] = [["pointerover", over], ["pointerout", out], ["pointerdown", down], ["pointerup", up], ["focusin", focus], ["focusout", blur]];
    for (const [k, f] of on) document.addEventListener(k, f as EventListener);
    window.addEventListener("keydown", key, true);
    window.addEventListener("scroll", away, true);
    window.addEventListener("hashchange", away);
    return () => {
      window.clearTimeout(timer);
      for (const [k, f] of on) document.removeEventListener(k, f as EventListener);
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("scroll", away, true);
      window.removeEventListener("hashchange", away);
    };
  }, []);

  useLayoutEffect(() => {
    const node = card.current;
    if (!node || !el) return;
    const box = el.getClientRects()[0] ?? el.getBoundingClientRect(), top = barFoot() + EDGE;
    const above = box.top - GAP - node.offsetHeight;
    const y = above >= top ? above : Math.min(box.bottom + GAP, window.innerHeight - node.offsetHeight - EDGE);
    node.style.left = `${Math.round(Math.max(EDGE, Math.min(box.left - 10, window.innerWidth - node.offsetWidth - EDGE)))}px`;
    node.style.top = `${Math.round(Math.max(top, y))}px`;
  });

  if (!el?.isConnected) return null;
  const ref = el.dataset.cite && reference?.(el.dataset.cite);
  if (ref) return <div ref={card} id="term-tip" className="term-tip term-tip--ref" role="tooltip" dangerouslySetInnerHTML={{ __html: ref }} />;
  const t = terms.find((x) => x.id === el.dataset.term);
  if (!t) return null;
  const source = t.sources?.[0];
  return (
    <div ref={card} id="term-tip" className="term-tip" role="tooltip">
      <p className="term-tip__label">{t.term}</p>
      <p className="term-tip__text">{t.plain}</p>
      {t.example && <p className="term-tip__text term-tip__text--more">{t.example}</p>}
      {source && <p className="term-tip__source">Source: {source.url ? <a href={source.url} target="_blank" rel="noopener">{source.cite}</a> : source.cite}</p>}
      <p className="term-tip__from"><a href={href({ view: "glossary", term: t.id })}>{t.term} in the glossary</a></p>
    </div>
  );
}
