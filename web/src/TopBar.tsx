// One line across the top, after the Constitution Reader's: Will Cook's plait and name, the site's mark and name, the pages
// as one switch, and a menu.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { href, toFigure, toPassage, type Route } from "./router";
import { usePhone } from "./phone";
import { SiteMark } from "./SiteMark";
import { setScheme, useScheme } from "./theme";
import { useThumb } from "./thumb";
import { useLayer } from "./way/layers";
import { WayBack } from "./way/WayBack";
import { HOME, LIBRARY, PAGE, REPO, SITE_NAME } from "./words";

const swallowTap = () => document.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); }, { capture: true, once: true });

const Chevron = () => (
  <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
    <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** The menu's items in sight: some are there only where the bar has no room for them. */
const itemsIn = (menu: HTMLElement | null) => [...(menu?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])].filter((item) => item.getClientRects().length);

/**
 * The menu at the end of the bar. Closed, it reads "More", or the name of the page of its own that is
 * open. It is placed from its button's box and fixed to the window, so it opens whole even where the
 * bar scrolls sideways on a phone.
 */
function More({ route, onAbout }: { route: Route; onAbout(): void }) {
  const [open, setOpen] = useState(false);
  const small = usePhone();
  const scheme = useScheme();
  const [at, setAt] = useState<{ top: number; left: number } | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  useLayer(open, () => setOpen(false), { modal: true });
  const here = route.view === "glossary";

  useLayoutEffect(() => {
    if (!open || !button.current || !menu.current) return;
    const box = button.current.getBoundingClientRect();
    setAt({ top: Math.round(box.bottom + 6), left: Math.round(Math.max(8, Math.min(box.left, window.innerWidth - menu.current.offsetWidth - 8))) });
  }, [open]);
  // Only a menu in sight can take the focus, and it is in sight once it has its place.
  useLayoutEffect(() => {
    if (open && at) itemsIn(menu.current)[0]?.focus({ preventScroll: true });
  }, [open, at]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const outside = (event: PointerEvent) => {
      if (menu.current?.contains(event.target as Node) || button.current?.contains(event.target as Node)) return;
      close();
      // The tour's own card goes on with the tour.
      if (event.pointerType === "touch" && !(event.target as Element).closest?.(".tour, .tour-dim")) swallowTap();
    };
    const key = (event: KeyboardEvent) => {
      const items = itemsIn(menu.current);
      const index = items.indexOf(document.activeElement as HTMLElement);
      if (event.key === "Escape") {
        close();
        button.current?.focus();
      } else if (event.key === "ArrowDown") items[(index + 1) % items.length]?.focus();
      else if (event.key === "ArrowUp") items[(index - 1 + items.length) % items.length]?.focus();
      else if (event.key === "Tab") return close();
      else return;
      event.preventDefault();
      event.stopPropagation();
    };
    document.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", key, true);
    window.addEventListener("hashchange", close);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("hashchange", close);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  // The button takes the focus back first, so the sheet that opens returns it there when it closes.
  const run = (action: () => void) => () => {
    button.current?.focus({ preventScroll: true });
    setOpen(false);
    action();
  };
  return (
    <>
      <button ref={button} type="button" className="topbar__view topbar__more" aria-haspopup="menu" aria-expanded={open} data-here={here ? "" : undefined} title="The glossary, the PDF and this site" onClick={() => setOpen(!open)}>
        {here ? PAGE.glossary : "More"}
        <Chevron />
      </button>
      {open && (
        <div ref={menu} className="topbar-menu" role="menu" aria-label="More" style={at ? { top: at.top, left: at.left } : { visibility: "hidden" }}>
          <a role="menuitem" className="topbar-menu__item topbar-menu__item--changes" href={toPassage("supplement")} onClick={() => setOpen(false)}>
            <span className="topbar-menu__label">{PAGE.supplement}</span>
          </a>
          <a role="menuitem" className="topbar-menu__item" href={href({ view: "glossary" })} aria-current={here ? "page" : undefined} onClick={() => setOpen(false)}>
            <span className="topbar-menu__label">{PAGE.glossary}</span>
            <span className="topbar-menu__says">The terms used in the paper, explained</span>
          </a>
          <button type="button" role="menuitem" className="topbar-menu__item" onClick={run(onAbout)}>
            <span className="topbar-menu__label">About this site</span>
            <span className="topbar-menu__says">How it was made, and the files behind it</span>
          </button>
          {/* A phone's bar has no room for the two buttons that do this elsewhere. */}
          {small && (
            <>
              <button type="button" role="menuitem" className="topbar-menu__item" onClick={run(() => setScheme(scheme === "dark" ? "light" : "dark"))}>
                <span className="topbar-menu__label">{scheme === "dark" ? "Light mode" : "Dark mode"}</span>
              </button>
            </>
          )}
          <a role="menuitem" className="topbar-menu__item" href={`${REPO}/blob/v1.11.0/paper/report.pdf`} onClick={() => setOpen(false)}>
            <span className="topbar-menu__label">The paper as a PDF</span>
          </a>
          <a role="menuitem" className="topbar-menu__item" href={LIBRARY} onClick={() => setOpen(false)}>
            <span className="topbar-menu__label">Reading library</span>
            <span className="topbar-menu__says">Will Cook’s readers for other papers and essays</span>
          </a>
        </div>
      )}
    </>
  );
}

export function TopBar({ route, onAbout }: { route: Route; onAbout(): void }) {
  const scheme = useScheme();
  const here = route.view === "read" ? route.doc : route.view === "figure" ? "explore" : route.view;
  const views = useThumb<HTMLElement>("[aria-current]", here);
  const pages = [["map", "#/"], ["explore", toFigure("prompt")], ["paper", toPassage("paper")], ["supplement", toPassage("supplement")]] as const;
  return (
    <header className="topbar" data-turn="bar">
      <span className="fam-lockup">
        <a className="fam-lockup__home topbar__owner" href={HOME} rel="author" aria-label="Will Cook, home page" title="All of Will Cook’s projects and videos">
          <img src={`${import.meta.env.BASE_URL}plectis.svg`} alt="" width={24} height={24} />
          <span className="fam-lockup__owner" translate="no">Will Cook</span>
        </a>
        <span className="fam-lockup__rule topbar__rule" aria-hidden="true" />
        <a className="fam-lockup__site topbar__mark" href="#/" translate="no" aria-label={SITE_NAME}>
          <SiteMark />
          <span className="fam-lockup__name topbar__name">{SITE_NAME}</span>
        </a>
      </span>
      <nav ref={views} className="essay-switch" aria-label="Pages">
        {pages.map(([id, to]) => <a key={id} className={`essay-switch__option${id === "supplement" ? " essay-switch__option--changes" : ""}`} aria-current={here === id ? "page" : undefined} href={to}>{PAGE[id]}</a>)}
      </nav>
      <nav className="topbar__views" aria-label="More on this site"><More route={route} onAbout={onAbout} /></nav>
      <WayBack route={route} />
      <div className="topbar__tools">
        <button
          type="button"
          className="control control--plain"
          onClick={() => setScheme(scheme === "dark" ? "light" : "dark")}
          aria-label={scheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          title={scheme === "dark" ? "Light mode" : "Dark mode"}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            {scheme === "dark" ? (
              <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
                <circle cx="8" cy="8" r="3" />
                <path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1" />
              </g>
            ) : (
              <path d="M13 9.6A5.6 5.6 0 0 1 6.4 3a5.6 5.6 0 1 0 6.6 6.6z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
            )}
          </svg>
        </button>
      </div>
    </header>
  );
}
