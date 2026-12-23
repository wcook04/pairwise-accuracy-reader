// The frame of every figure: its title, which says what the figure shows, one line on what is drawn, its controls, and
// a "?" that opens a plain explanation under the drawing (after the Weekly Markets terminal's plain/Explain.tsx).
import { useId, useState, type ReactNode } from "react";
import { useLayer } from "../way/layers";
import "./chart.css";

export interface Explanation {
  /** What was measured, in everyday words. */
  shows: ReactNode;
  /** What one mark is, and what higher, further right or darker means. */
  read: ReactNode;
  /** One mark on this figure read out with its own numbers, worked out from the data that is drawn. */
  example?: ReactNode;
  /** The mistake a newcomer is likely to make. */
  care?: ReactNode;
}
const PARTS = [["shows", "What it shows"], ["read", "How to read it"], ["example", "For example"], ["care", "Keep in mind"]] as const;

export function Fig({ title, sub, explain, controls, children, className = "", level = 2 }: { title: ReactNode; sub?: ReactNode; explain: Explanation; controls?: ReactNode; children: ReactNode; className?: string; level?: 2 | 3 }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  useLayer(open, () => setOpen(false));
  const Title = `h${level}` as const;
  return (
    <section className={`fig ${className}`}>
      <header className="fig__top">
        <div className="fig__head">
          <Title className="fig__title">
            {title}{"\u00a0"}<button type="button" className="fig__ask" aria-expanded={open} aria-controls={id} aria-label="Explain this figure" title="Explain this figure" onClick={() => setOpen(!open)}>?</button>
          </Title>
          {sub && <p className="fig__sub">{sub}</p>}
        </div>
        {controls && <div className="fig__controls">{controls}</div>}
      </header>
      <div className="fig__body">{children}</div>
      <div id={id} className="fig__plain" hidden={!open}>
        {open && PARTS.map(([key, name]) => explain[key] && <p key={key}><b>{name}</b>{explain[key]}</p>)}
      </div>
    </section>
  );
}
