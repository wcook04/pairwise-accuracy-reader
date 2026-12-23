import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/stix-two-text/400.css";
import "@fontsource/stix-two-text/400-italic.css";
import "@fontsource/stix-two-text/500.css";
import "@fontsource/stix-two-text/600.css";
import "@fontsource-variable/source-sans-3/wght.css";
import "@fontsource-variable/source-sans-3/wght-italic.css";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/app.css";
import "./styles/site.css";
import { App } from "./App";
import { markPhone } from "./phone";
import { installRoutes, pageName, pageOf, parse } from "./router";
import { dissolve } from "./theme";
import { installWay } from "./way/way";
import { FIGURE, PAGE } from "./words";

markPhone();
installWay({
  page: pageOf,
  label: (hash) => { const r = parse(hash); return r.view === "map" ? PAGE.map : r.view === "figure" ? FIGURE[r.id].name : r.view === "read" ? PAGE[r.doc] : PAGE.glossary; },
  markOf: (link) => `a[href=${JSON.stringify(link.getAttribute("href"))}]`,
  takeUp: () => true,
});
installRoutes((from, to, change) => (pageName(from) === pageName(to) ? change() : dissolve("page", change)));
createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
