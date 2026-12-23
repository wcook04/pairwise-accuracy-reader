// What a reader needs before and beside a drawing, in the order it happened: the task, what was measured, what was changed,
// what followed. Shared by Figures 3 and 6.
import type { ReactNode } from "react";
import "./steps.css";
export interface Step { name: string; says: ReactNode }
export const Steps = ({ steps }: { steps: readonly Step[] }) => (
  <div className="steps">{steps.map((s) => <section key={s.name}><h2>{s.name}</h2><p>{s.says}</p></section>)}</div>
);
