// One claim of the paper and the claims linked to it, after the Constitution Reader's graph (LinkGraph.tsx).
//
// The drawing is read downwards, as sentences. A claim above, the word on its line, then the claim in hand; the
// claim in hand, the word on a line, then a claim below. So a line from above leaves its card at the right and comes
// down into the claim in hand, and a line to one below leaves it at the left. One link is always open, with its
// reason beside its word. Pressing another card opens that one, and pressing the open one goes to it. A line
// is whole where the paper makes the link and dashed where this site does.
//
// Every card, word and line has a place worked out from its measured size (layout.ts), and moves there from the place
// it has. Under the drawing are all the claims in the order of the argument (WholeArgument.tsx).

import { use, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useSize } from "../chart/size";
import { keysLead, moveFocus } from "../keys";
import type { DocId } from "../router";
import { load } from "../study/load";
import { reducedMotion } from "../theme";
import { FIGURE } from "../words";
import { claimFor, docOf, type Claim, type ClaimLink, type Claims } from "./claims";
import { ease, layOut, linePath, mix, type Drawn, type Sizes } from "./layout";
import { WholeArgument } from "./WholeArgument";
import "./claim-graph.css";

interface Text { sections: { number: string | null; title: string; passages: { id: string; kind: string; n?: string; html: string }[] }[] }

/** What a reader finds a passage by: "Figure 5", or its section and first words. */
function nameOf(text: Text, passage: string): string {
  for (const { number, title, passages } of text.sections) {
    const p = passages.find(({ id }) => id === passage);
    if (!p) continue;
    if (p.n && (p.kind === "figure" || p.kind === "table")) return `${p.kind === "figure" ? "Figure" : "Table"} ${p.n}`;
    if (!number) return `the ${title.toLowerCase()}`;
    const words = p.html.replace(/<span class="katex.*$/s, "").replace(/<[^>]+>/g, "").trim();
    // The heading a passage opens with ("Controls."), or else its first words.
    const heading = /^[^.?(]{4,48}(?=[.?]| \()/.exec(words)?.[0];
    const first = heading ?? `${words.split(/\s+/).slice(0, 5).join(" ")} …`;
    return words ? `Section ${number}, “${first}”` : `Section ${number}`;
  }
  return passage;
}
const placeOf = (text: Text, passage: string): string => nameOf(text, passage).replace(/, “.*/s, "").replace(" ", "\u00a0");

/** A name with a hyphen ("Qwen3-4B") stays on one line. */
const unbroken = (words: string): ReactNode => words.split(/(\S+-\S+)/).map((part, i) => (i % 2 ? <span key={i} className="claims__word">{part}</span> : part));

const GO = 460, OPEN = 300;

export function ClaimGraph({ doc, passage, onPassage }: { doc: DocId; passage?: string; onPassage(doc: DocId, passage: string): void }) {
  const graph = use(load<Claims>("claims.json"));
  const texts = { paper: use(load<Text>("text-paper.json")), supplement: use(load<Text>("text-supplement.json")) };
  const order = useMemo(() => texts[doc].sections.flatMap((s) => s.passages.map((p) => p.id)), [texts[doc]]);
  const { claim: home, from, own } = claimFor(graph, order, passage);
  const go = (c: Claim) => onPassage(docOf(c.passages[0]), c.passages[0]);

  return (
    <section className="claims" aria-label="How the paper’s claims are linked">
      {!own && (
        <p className="claims__note">
          {passage ? "This passage states no claim shown here. " : ""}The claim below is the nearest one before it. It comes from{" "}
          <button type="button" onClick={() => onPassage(doc, from)}>{nameOf(texts[doc], from)}</button>.
        </p>
      )}
      <Drawing graph={graph} home={home} place={(p) => placeOf(texts[docOf(p)], p)} onGo={go} />
      <WholeArgument graph={graph} home={home} onGo={go} />
    </section>
  );
}

function Drawing({ graph, home, place, onGo }: { graph: Claims; home: Claim; place(passage: string): string; onGo(claim: Claim): void }) {
  const byId = useMemo(() => new Map(graph.claims.map((c) => [c.id, c])), [graph]);
  const key = (l: ClaimLink) => `${l.from}>${l.to}`;
  const linked = useMemo(() => {
    const nth = (id: string) => graph.claims.findIndex((c) => c.id === id);
    const up = graph.links.filter((l) => l.to === home.id).sort((a, b) => nth(a.from) - nth(b.from));
    const down = graph.links.filter((l) => l.from === home.id).sort((a, b) => nth(a.to) - nth(b.to));
    return [...up.map((link) => ({ link, up: true, claim: byId.get(link.from)! })), ...down.map((link) => ({ link, up: false, claim: byId.get(link.to)! }))];
  }, [graph, byId, home]);

  // The link that is open: the one the reader pressed here, or the first of this claim in claims.json.
  const [pressed, setPressed] = useState<{ home: string; link: string }>();
  const first = key(graph.links.find((l) => l.from === home.id || l.to === home.id)!);
  const open = pressed?.home === home.id ? pressed.link : first;

  const [box, { w, h }] = useSize();
  const stage = useRef<HTMLDivElement>(null);
  const drawn = useRef<Drawn>(undefined);
  const shown = useRef({ home: "", w: 0, h: 0 });
  const frame = useRef(0);

  // Type that arrives late changes every height.
  const [typed, setTyped] = useState(false);
  useLayoutEffect(() => { let on = true; document.fonts.ready.then(() => { if (on) { shown.current.w = 0; setTyped(true); } }); return () => { on = false; }; }, []);

  useLayoutEffect(() => {
    const node = stage.current;
    if (!node || !w || !h) return;
    const find = (kind: string, id: string) => node.querySelector<HTMLElement>(`[data-${kind}="${id}"]`)!;
    const tall = (el: Element | null) => (el as HTMLElement | null)?.offsetHeight ?? 0;
    const target = layOut({
      w, h, home: home.id, open,
      links: linked.map(({ link, up, claim }) => ({ key: key(link), claim: claim.id, up })),
      measure(widths): Sizes {
        node.style.setProperty("--card", `${widths.card}px`);
        node.style.setProperty("--full", `${w}px`);
        node.style.setProperty("--why", `${widths.why}px`);
        const card = (id: string) => {
          const el = find("claim", id);
          return { name: tall(el.querySelector(".claim__name")), says: tall(el.querySelector(".claim__says")), foot: tall(el.querySelector(".claim__foot")) };
        };
        return {
          em: parseFloat(getComputedStyle(node).fontSize),
          home: card(home.id),
          links: linked.map(({ link, claim }) => {
            const el = find("link", key(link));
            return { ...card(claim.id), word: el.querySelector<HTMLElement>(".link__word")!.offsetWidth, why: tall(el.querySelector(".link__why")) };
          }),
        };
      },
    });
    node.style.height = `${target.tall}px`;
    for (const { link, claim } of linked) {
      const el = find("claim", claim.id);
      el.toggleAttribute("data-says", target.says === "all" || (target.says === "open" && key(link) === open));
    }

    const put = (now: Drawn) => {
      drawn.current = now;
      for (const [id, r] of now.cards) {
        const { style } = find("claim", id);
        style.transform = `translate(${r.x}px, ${r.y}px)`;
        style.width = `${r.w}px`;
        style.height = `${r.h}px`;
      }
      for (const [id, l] of now.links) {
        const el = find("link", id);
        el.querySelector<HTMLElement>(".link__word")!.style.transform = `translate(${l.word}px, ${l.y}px) translateY(-50%)`;
        el.querySelector<HTMLElement>(".link__why")!.style.transform = `translate(${l.whyX}px, ${l.whyY}px)`;
        const path = linePath(l);
        const line = find("line", id);
        line.querySelector(".line__down")!.setAttribute("d", path.down);
        line.querySelector(".line__across")!.setAttribute("d", path.across);
        line.querySelector(".line__head")!.setAttribute("d", path.head);
      }
    };
    const was = drawn.current;
    const same = shown.current.w === w && shown.current.h === h;
    const going = shown.current.home !== home.id;
    shown.current = { home: home.id, w, h };
    const reveal = () => box.current?.scrollTo({ top: Math.max(0, target.end + 12 - h) });
    cancelAnimationFrame(frame.current);
    if (!was || !same || reducedMotion() || document.hidden) {
      put(target);
      reveal();
      return;
    }
    const begun = performance.now();
    const time = going ? GO : OPEN;
    // A card that was not there comes in at its own place once the others are near theirs, and so do the words and lines, which the cards would cross.
    if (going) for (const el of node.querySelectorAll<HTMLElement>("[data-claim], [data-link], [data-line]")) {
      if (el.dataset.claim && was.cards.has(el.dataset.claim)) continue;
      el.animate({ opacity: [0, 1] }, { duration: 200, delay: GO - 180, fill: "backwards", easing: "ease-out" });
    }
    put(mix(was, target, 0));
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - begun) / time));
      put(mix(was, target, ease(t)));
      if (t < 1) frame.current = requestAnimationFrame(step);
      else reveal();
    };
    frame.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame.current);
  }, [w, h, home, open, linked, typed]);


  const press = (l: ClaimLink, claim: Claim) => {
    if (key(l) !== open) return setPressed({ home: home.id, link: key(l) });
    onGo(claim);
    if (keysLead()) requestAnimationFrame(() => { const el = stage.current?.querySelector<HTMLElement>("[data-home] .claim__title"); if (el) moveFocus(el); });
  };

  const card = (c: Claim, at?: (typeof linked)[number]) => {
    const isOpen = at && key(at.link) === open;
    return (
      <article key={`c-${c.id}`} className="claim" data-claim={c.id} data-tone={c.figure} data-home={at ? undefined : ""} data-open={isOpen ? "" : undefined}>
        <div className="claim__in">
          <h3 className="claim__name">
            {at
              ? <button type="button" className="claim__title" aria-expanded={isOpen} aria-describedby={`why-${key(at.link)}`} aria-label={isOpen ? `Go to this claim: ${c.name}` : c.name} onClick={() => press(at.link, c)}>{unbroken(c.name)}</button>
              : <span className="claim__title" tabIndex={-1}>{unbroken(c.name)}</span>}
          </h3>
          <p className="claim__says">{unbroken(c.says)}</p>
          <p className="claim__foot">{at ? <span className="claim__go">Go to this claim</span> : <span><b>{FIGURE[c.figure].name}</b>{place(c.passages[0])}</span>}</p>
        </div>
      </article>
    );
  };
  const join = ({ link }: (typeof linked)[number]) => (
    <div key={`l-${key(link)}`} className="link" data-link={key(link)} data-open={key(link) === open ? "" : undefined}>
      <span className="link__word">{link.word}</span>
      <div className="link__why" id={`why-${key(link)}`}>
        <p>{unbroken(link.why)}</p>
        <p className="link__by">{link.by === "paper" ? `Link made in the paper, ${place(link.at)}` : `Link made by this site, from ${place(link.at)}`}</p>
      </div>
    </div>
  );

  return (
    <div ref={box} className="claims__box">
      <div ref={stage} className="claims__stage">
        <svg className="claims__lines" aria-hidden="true">
          {[...linked].sort((a, b) => Number(key(a.link) === open) - Number(key(b.link) === open)).map(({ link }) => (
            <g key={key(link)} data-line={key(link)} data-open={key(link) === open ? "" : undefined} data-by={link.by}>
              <path className="line__down" /><path className="line__across" /><path className="line__head" />
            </g>
          ))}
        </svg>
        {linked.filter((l) => l.up).flatMap((l) => [card(l.claim, l), join(l)])}
        {card(home)}
        {linked.filter((l) => !l.up).flatMap((l) => [join(l), card(l.claim, l)])}
      </div>
    </div>
  );
}
