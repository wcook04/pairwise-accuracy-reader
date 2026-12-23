// The six figures. Each is a folder with one index.tsx that has two parts, both drawn from the same state:
//   Page    the figure in full, on a page of its own
//   Panel   the same figure beside the paper, in a column 420 to 760 px wide
import { lazy, type ComponentType } from "react";
import type { Query } from "../router";
import type { FigureId } from "../words";

export interface ViewProps {
  /** What is chosen, as it stands in the address. A key that is absent has its own default in the figure. */
  q: Query;
  /** Changes some of it; `undefined` takes a key back to its default. */
  set(patch: Query): void;
}
export interface FigureView { Page: ComponentType<ViewProps>; Panel: ComponentType<ViewProps> }

const load: Record<FigureId, () => Promise<{ default: FigureView }>> = {
  prompt: () => import("./prompt/index.tsx"),
  groups: () => import("./groups/index.tsx"),
  heads: () => import("./heads/index.tsx"),
  swap: () => import("./swap/index.tsx"),
  scale: () => import("./scale/index.tsx"),
  bets: () => import("./bets/index.tsx"),
};
const part = (id: FigureId, name: keyof FigureView) => lazy(() => load[id]().then((m) => ({ default: m.default[name] })));
const both = (id: FigureId): FigureView => ({ Page: part(id, "Page"), Panel: part(id, "Panel") });
export const VIEW: Record<FigureId, FigureView> = { prompt: both("prompt"), groups: both("groups"), heads: both("heads"), swap: both("swap"), scale: both("scale"), bets: both("bets") };
