import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AboutSheet } from "./AboutSheet";
import { TipLayer, tip } from "./chart/tip";
import { ExplorePage } from "./explore/ExplorePage";
import { Overview } from "./overview/Overview";
import { pageName, useRoute } from "./router";
import { TopBar } from "./TopBar";
import { isNew } from "./way/way";
import { FIGURE, PAGE, SITE_NAME } from "./words";

const ReadPage = lazy(() => import("./read/ReadPage").then((m) => ({ default: m.ReadPage })));
const GlossaryPage = lazy(() => import("./glossary/GlossaryPage").then((m) => ({ default: m.GlossaryPage })));

export function App() {
  const route = useRoute();
  const [about, setAbout] = useState(false);
  useLayoutEffect(() => { document.documentElement.dataset.view = route.view; }, [route.view]);
  const here = pageName(route), last = useRef(here);
  useLayoutEffect(() => {
    if (last.current !== here) { tip.hide(); if (route.view !== "read" && isNew()) window.scrollTo({ top: 0, behavior: "instant" }); }
    last.current = here;
  }, [here, route.view]);
  const name = route.view === "figure" ? FIGURE[route.id].name : route.view === "read" ? PAGE[route.doc] : route.view === "glossary" ? PAGE.glossary : "";
  useEffect(() => { document.title = name ? `${name} | ${SITE_NAME}` : "What pairwise accuracy misses: an interactive reader"; }, [name]);
  return (
    <div className="app">
      <div id="skips"><a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus({ preventScroll: true }); }}>Skip to the page</a></div>
      <TopBar route={route} onAbout={() => setAbout(true)} />
      <main id="main" tabIndex={-1}>
        <Suspense fallback={<p className="app-state">Loading</p>}>
          {route.view === "map" && <Overview />}
          {route.view === "figure" && <ExplorePage id={route.id} q={route.q} />}
          {route.view === "read" && <ReadPage route={route} />}
          {route.view === "glossary" && <GlossaryPage term={route.term} />}
        </Suspense>
      </main>
      {about && <AboutSheet onClose={() => setAbout(false)} />}
      <TipLayer />
    </div>
  );
}
