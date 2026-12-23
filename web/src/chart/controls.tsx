// The controls of the figures: a choice of a few (Seg), a number along a line (Slider). Never the browser's own.
import { useRef, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { useThumb } from "../thumb";
import "./chart.css";

export interface Option<T extends string> { id: T; label: ReactNode; title?: string }
export function Seg<T extends string>({ label, value, options, onChange, shown = true }: { label: string; value: T; options: readonly Option<T>[]; onChange(id: T): void; /** The label is in sight before the choices. */ shown?: boolean }) {
  const box = useThumb<HTMLDivElement>("[aria-checked='true']", value);
  const keys = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    event.stopPropagation();
    const at = (options.findIndex((o) => o.id === value) + step + options.length) % options.length;
    onChange(options[at].id);
    (box.current?.querySelectorAll<HTMLElement>("[role=radio]")[at])?.focus();
  };
  return (
    <div className="pick">
      {shown && <span className="pick__label">{label}</span>}
      <div ref={box} className="seg" role="radiogroup" aria-label={label} onKeyDown={keys}>
        {options.map((o) => (
          <button key={o.id} type="button" role="radio" aria-checked={o.id === value} tabIndex={o.id === value ? 0 : -1} title={o.title} onClick={() => onChange(o.id)}>{o.label}</button>
        ))}
      </div>
    </div>
  );
}

export function Slider({ label, value, min, max, step, onChange, format = String, marks = [] }: { label: string; value: number; min: number; max: number; step: number; onChange(x: number): void; format?(x: number): string; /** Places worth stopping at, named under the line. */ marks?: readonly { at: number; label: string }[] }) {
  const line = useRef<HTMLDivElement>(null);
  const part = (x: number) => (x - min) / (max - min);
  const set = (x: number) => { const y = +(Math.round(Math.min(max, Math.max(min, x)) / step) * step).toPrecision(12); if (y !== value) onChange(y); };
  const at = (event: PointerEvent) => {
    const { left, width } = line.current!.getBoundingClientRect();
    const x = min + ((event.clientX - left) / width) * (max - min);
    const near = marks.find((m) => Math.abs(part(m.at) - part(x)) * width < 7);
    set(near ? near.at : x);
  };
  const keys = (event: KeyboardEvent) => {
    const big = (max - min) / 10;
    const to = { ArrowRight: value + step, ArrowUp: value + step, ArrowLeft: value - step, ArrowDown: value - step, PageUp: value + big, PageDown: value - big, Home: min, End: max }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    set(to);
  };
  return (
    <div className="slide">
      <span className="slide__label">{label}</span>
      <output className="slide__value">{format(value)}</output>
      <div className="slide__track" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); at(e); }} onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && at(e)}>
        <div ref={line} className="slide__line" style={{ "--at": part(value) } as CSSProperties}>
          {marks.map((m) => <i key={m.at} style={{ left: `${100 * part(m.at)}%` }} />)}
          <div className="slide__thumb" role="slider" tabIndex={0} aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} aria-valuetext={format(value)} onKeyDown={keys} />
        </div>
      </div>
      {marks.length > 0 && <div className="slide__marks">{marks.map((m) => <button key={m.at} type="button" style={{ left: `${100 * part(m.at)}%` }} aria-pressed={value === m.at} onClick={() => set(m.at)}>{m.label}</button>)}</div>}
    </div>
  );
}
