// One figure in full. The row of the six stands over it, and what is chosen in a figure is in the address.
import { Suspense, useCallback, useRef } from "react";
import { navigate, toFigure, type Query } from "../router";
import { useThumb } from "../thumb";
import { FIGURE, FIGURES, type FigureId } from "../words";
import { Guard } from "./Guard";
import { VIEW } from "./views";
import "./explore.css";

export function ExplorePage({ id, q }: { id: FigureId; q: Query }) {
  const { Page } = VIEW[id];
  const now = useRef(q);
  now.current = q;
  const set = useCallback((patch: Query) => navigate({ view: "figure", id, q: { ...now.current, ...patch } }, { replace: true }), [id]);
  const row = useThumb<HTMLElement>("[aria-current]", id);
  return (
    <div className="explore" data-tone={id}>
      <nav ref={row} className="explore__row" aria-label="Figures">
        {FIGURES.map((each) => <a key={each} href={toFigure(each)} data-tone={each} aria-current={each === id ? "page" : undefined}><i aria-hidden="true" />{FIGURE[each].name}</a>)}
      </nav>
      <Suspense fallback={<p className="app-state">Loading</p>}>
        <div className="explore__page"><Guard key={id}><Page q={q} set={set} /></Guard></div>
      </Suspense>
    </div>
  );
}
