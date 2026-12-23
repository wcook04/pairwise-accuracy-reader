// The text itself. It is drawn once: what is lit is written on the passages by ReadPage, so scrolling redraws no words.
import { memo, useMemo } from "react";
import { mark, markerOf, type Term } from "../glossary/terms";
import type { Passage, Section, Text } from "./text";

function Caption({ text, p }: { text: Text; p: Passage }) {
  const live = text.doc === "paper";
  return (
    <p className="psg__see">
      {live && <button type="button" className="textlink" data-show={p.id}>Show the interactive version of Figure {p.n}</button>}
      <a className="cite" href={`${text.pdf}#page=${p.page}`} target="_blank" rel="noopener">Figure {p.n} as printed, page {p.page} of the PDF</a>
    </p>
  );
}

function Part({ text, section, html, first }: { text: Text; section: Section; html: string[]; first: Set<string> }) {
  return (
    <section className={`essay__section${section.id === "ref" ? " essay__section--ref" : ""}`} id={`section-${section.id}`}>
      <h2 className="essay__h">{section.number && <span className="essay__no">{section.number}</span>}<span dangerouslySetInnerHTML={{ __html: section.title }} /></h2>
      {section.passages.map((p, i) => (
        <div key={p.id} className={`psg psg--${p.kind}`} data-p={p.id} tabIndex={-1}>
          <a className="psg__page" data-first={first.has(p.id) ? "" : undefined} href={`${text.pdf}#page=${p.page}`} target="_blank" rel="noopener" title={`Page ${p.page} of the PDF`}>p. {p.page}</a>
          <div className="psg__body" dangerouslySetInnerHTML={{ __html: html[i] }} />
          {p.kind === "figure" && <Caption text={text} p={p} />}
        </div>
      ))}
    </section>
  );
}

export const Essay = memo(function Essay({ text, terms }: { text: Text; terms: Term[] }) {
  const parts = useMemo(() => {
    const marker = markerOf(terms), first = new Set<string>();
    let page = 0;
    const html = text.sections.map((s) => {
      const seen = new Set<string>();
      return s.passages.map((p) => {
        if (p.page > page) { page = p.page; first.add(p.id); }
        return p.kind === "ref" ? p.html : mark(p.html, marker, seen);
      });
    });
    return { html, first };
  }, [text, terms]);
  return (
    <article className="essay" lang="en-GB">
      <header className="essay__head">
        <h1 className="essay__title">{text.title.map((t) => <span key={t}>{t} </span>)}</h1>
        <p className="essay__byline"><b>{text.author}</b><span>{text.date}</span><a className="cite" href={text.pdf} target="_blank" rel="noopener">PDF</a></p>
        {text.front && <p className="essay__front" dangerouslySetInnerHTML={{ __html: text.front }} />}
      </header>
      {text.sections.map((s, i) => <Part key={s.id} text={text} section={s} html={parts.html[i]} first={parts.first} />)}
    </article>
  );
});
