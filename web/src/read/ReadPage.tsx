import type { Route } from "../router";
export function ReadPage({ route }: { route: Extract<Route, { view: "read" }> }) { return <p className="app-state">{route.doc}</p>; }
