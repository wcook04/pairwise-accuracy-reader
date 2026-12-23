// The left column, after the Constitution Reader's. At rest it names the section being read. Pointing at the column, or reaching it
// with the keyboard, brings the whole contents in under that name without moving anything. In a narrower window it is a drawer.
import { useRef, useState, useSyncExternalStore, type MouseEvent } from "react";
import { FIGURE } from "../words";
import { figuresOf, type Beside } from "./figures";
import type { Place, Text } from "./text";

const COLUMN = "(min-width: 87.41em)";
export const useColumn = (): boolean => useSyncExternalStore((l) => { const q = window.matchMedia(COLUMN); q.addEventListener("change", l); return () => q.removeEventListener("change", l); }, () => window.matchMedia(COLUMN).matches);

export function Where({ place, expanded, onPress }: { place: Place | undefined; expanded: boolean; onPress(): void }) {
  const s = place?.section;
  return (
    <button type="button" className="where" aria-expanded={expanded} aria-controls="contents-list" onClick={onPress} title="Contents">
      <svg className="where__mark" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M2 4h12M2 8h12M2 12h8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
      <span className="where__name">{s ? <>{s.number && <i>{s.number}</i>}<span dangerouslySetInnerHTML={{ __html: s.title }} /></> : "Contents"}</span>
    </button>
  );
}

export function Contents({ text, beside, place, open, onGo, onClose }: { text: Text; beside: Map<string, Beside | null>; place: Place | undefined; open: boolean; onGo(id: string): void; onClose(): void }) {
  const column = useColumn(), nav = useRef<HTMLElement>(null);
  const [inside, setInside] = useState(false), [focused, setFocused] = useState(false), [pressed, setPressed] = useState(false);
  const shown = column ? inside || focused || pressed : open;
  const go = (id: string) => (e: MouseEvent) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); onGo(id); onClose(); setPressed(false); };
  return (
    <nav ref={nav} className="contents" aria-label="Contents" data-open={open ? "" : undefined} data-reveal={shown ? "" : undefined}
      onPointerEnter={(e) => e.pointerType === "mouse" && setInside(true)} onPointerLeave={() => { setInside(false); setPressed(false); }}
      onKeyDown={(e) => { if (e.key === "Escape" && shown) { e.stopPropagation(); setPressed(false); setFocused(false); onClose(); } }}
      onFocus={(e) => e.target.matches(":focus-visible") && setFocused(true)}
      onBlur={(e) => { if (nav.current?.contains(e.relatedTarget as Node)) return; setFocused(false); setPressed(false); if (open && e.relatedTarget) onClose(); }}>
      <div className="contents__hold">
        {column ? <Where place={place} expanded={shown} onPress={() => setPressed(!pressed)} /> : <button type="button" className="control contents__close" onClick={onClose}>Close</button>}
      </div>
      <div className="contents__list" id="contents-list" inert={!shown || undefined}>
        <ol className="toc">
          {text.sections.map((s) => {
            const now = place?.section === s;
            return (
              <li key={s.id} data-current={now ? "" : undefined}>
                <a className="toc__title" href={`#/${text.doc}/${encodeURIComponent(s.id)}`} data-choice="" onClick={go(s.id)}>
                  <span className="toc__no">{s.number}</span><span dangerouslySetInnerHTML={{ __html: s.title }} />
                  <span className="toc__marks">{figuresOf(s, beside).map((id) => <i key={id} data-tone={id} title={FIGURE[id].name} />)}</span>
                </a>
                {now && s.passages.some((p) => p.head) && (
                  <ol className="toc__items">
                    {s.passages.filter((p) => p.head).map((p) => <li key={p.id} data-current={place.passage === p ? "" : undefined}><a href={`#/${text.doc}/${p.id}`} data-choice="" onClick={go(p.id)}>{p.head!.replace(/[.?]$/, (c) => (c === "?" ? c : ""))}</a></li>)}
                  </ol>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
