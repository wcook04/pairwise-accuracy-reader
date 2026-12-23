// Every term of the paper: what it means, an example with the paper's own numbers, how the paper uses it, and where it comes from.
import { useLayoutEffect, useMemo } from "react";
import { toFigure, toPassage, type DocId } from "../router";
import { FIGURE, PAGE } from "../words";
import { TermTip } from "./TermTip";
import { escape, mark, markerOf, useTerms, type Term } from "./terms";
import { isNew } from "../way/way";
import "./glossary.css";

const place = (key: string) => { const [doc, id] = key.split(":"); return { doc: (doc === "supplement" ? "supplement" : "paper") as DocId, id }; };
const placeName = ({ doc, id }: ReturnType<typeof place>) => `${PAGE[doc]}, ${id === "abstract" ? "abstract" : `passage ${id}`}`;

function Entry({ t, lit, words }: { t: Term; lit: boolean; words(s: string, own: string): { __html: string } }) {
  return (
    <section className="gloss" id={`term-${t.id}`} data-lit={lit ? "" : undefined}>
      <header>
        <h2>{t.term}</h2>
        {!!t.also?.length && <p className="gloss__also">Also called {t.also.join(", ")}</p>}
      </header>
      <div className="gloss__means">
        <p dangerouslySetInnerHTML={words(t.plain, t.id)} />
        {t.example && <><h3>Example</h3><p>{t.example}</p></>}
        {!!t.sources?.length && (
          <>
            <h3>{t.sources.length > 1 ? "Sources" : "Source"}</h3>
            <ul>{t.sources.map((s, i) => <li key={i}>{s.url ? <a href={s.url} target="_blank" rel="noopener">{s.cite}</a> : s.cite}{s.where && `, ${s.where}`}{s.says && <span>{s.says}</span>}</li>)}</ul>
          </>
        )}
      </div>
      <div className="gloss__more">
        {t.here && <><h3>In this paper</h3><p>{t.here}</p></>}
        {(!!t.passages?.length || t.figure) && (
          <p className="gloss__places">
            {t.passages?.map(place).map((p) => <a key={p.doc + p.id} href={toPassage(p.doc, p.id)}>{placeName(p)}</a>)}
            {t.figure && FIGURE[t.figure] && <a href={toFigure(t.figure)} data-tone={t.figure}><i className="topic__dot" />{FIGURE[t.figure].name}</a>}
          </p>
        )}
      </div>
    </section>
  );
}

export function GlossaryPage({ term }: { term?: string }) {
  const all = useTerms();
  const terms = useMemo(() => [...all].sort((a, b) => a.term.localeCompare(b.term, "en")), [all]);
  const marker = useMemo(() => markerOf(terms), [terms]);
  const words = (s: string, own: string) => ({ __html: mark(escape(s), marker, new Set([own])) });
  useLayoutEffect(() => { if (term && isNew() || term && !window.scrollY) document.getElementById(`term-${term}`)?.scrollIntoView({ block: "start" }); }, [term]);
  return (
    <div className="page glossary">
      <nav className="glossary__list" aria-label="Terms">
        <ul>{terms.map((t) => <li key={t.id}><a href={`#/glossary?t=${encodeURIComponent(t.id)}`} data-choice="" aria-current={t.id === term ? "true" : undefined}>{t.term}</a></li>)}</ul>
      </nav>
      <div className="glossary__all">
        <h1 className="page__title">{PAGE.glossary}</h1>
        <p className="page__lede">{terms.length ? "The terms that the paper uses, each with an example from its results and the work the term comes from." : "The definitions are not available."}</p>
        {terms.map((t) => <Entry key={t.id} t={t} lit={t.id === term} words={words} />)}
      </div>
      <TermTip />
    </div>
  );
}
