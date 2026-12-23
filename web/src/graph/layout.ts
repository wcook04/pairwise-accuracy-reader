// Where each card, word and line of the drawing stands, in pixels, and the places between two such layouts.

export interface Rect { x: number; y: number; w: number; h: number }
/** A link's line: across from a card's edge past its word to the line that runs down, and that to the claim in hand. */
export interface Line {
  up: number; // 1 for a claim above the one in hand, 0 for one below
  y: number; // the level of the word
  word: number; wordW: number; // the word's left edge and width
  card: number; // the edge of the linked card
  down: number; // where the line runs down
  home: number; // the edge of the claim in hand
  whyX: number; whyY: number;
}
export interface Drawn { cards: Map<string, Rect>; links: Map<string, Line> }

interface CardSize { name: number; says: number; foot: number }
export interface Sizes { em: number; home: CardSize; links: (CardSize & { word: number; why: number })[] }
type Says = "all" | "open" | "none";
interface Input {
  w: number; h: number; home: string; open: string;
  links: { key: string; claim: string; up: boolean }[];
  measure(widths: { card: number; why: number }): Sizes;
}

/** A pane at least this wide has a link's reason beside its card, and a narrower one has it under the card. */
export const WIDE = 560;
const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);

export function layOut({ w, h, home, open, links, measure }: Input): Drawn & { tall: number; end: number; says: Says } {
  const wide = w >= WIDE;
  const card = Math.round(wide ? w * 0.56 : Math.min(w * 0.69, w - 128));
  const DOWN = 12;
  const inset = DOWN + 20;
  const size = measure({ card, why: wide ? w - card - inset - 14 : w - inset - 6 });
  const { em } = size;
  const level = size.links.map((l) => Math.min(l.name, 2.2 * em) / 2);
  const homeH = size.home.name + size.home.says + size.home.foot;
  /** The height of a link's card, and of its whole row. */
  const cardH = (i: number, isOpen: boolean, says: Says) => {
    const { name, says: words, foot } = size.links[i];
    return name + (says === "all" || (says === "open" && isOpen) ? words : 0) + (isOpen ? foot : 0);
  };
  const rowH = (i: number, isOpen: boolean, says: Says) => {
    const own = cardH(i, isOpen, says);
    if (!isOpen) return own;
    return wide ? Math.max(own, level[i] + 0.8 * em + size.links[i].why) : own + 0.4 * em + size.links[i].why;
  };
  const above = links.filter((l) => l.up).length;
  const below = links.length - above;
  // Between two rows, and between a row and the claim in hand.
  const least = 0.4 * em;
  const near = 1.2 * em;
  const gaps = Math.max(0, above - 1) + Math.max(0, below - 1);
  const sides = Number(above > 0) + Number(below > 0);
  const total = (which: number, says: Says) => homeH + sum(links.map((_, i) => rowH(i, i === which, says))) + gaps * least + sides * near;
  // Every link can be opened without the type or the gaps changing, so the most that any of them needs is what counts.
  const most = (says: Says) => Math.max(...links.map((_, i) => total(i, says)));
  const says: Says = most("all") <= h - 6 ? "all" : most("open") <= h - 6 ? "open" : "none";
  const spare = Math.max(0, h - 6 - most(says));
  const more = Math.min(1.5 * em, spare / Math.max(1, gaps + 1.6 * sides));
  const [gap, side] = [least + more, near + 1.6 * more];
  const left = spare - gaps * more - sides * 1.6 * more;

  const cards = new Map<string, Rect>();
  const lines = new Map<string, Line>();
  let y = 2 + Math.max(0, left) / 2;
  let end = 0;
  const row = (i: number) => {
    const { key, claim, up } = links[i];
    const isOpen = key === open;
    const rect = { x: up ? 0 : w - card, y, w: card, h: cardH(i, isOpen, says) };
    cards.set(claim, rect);
    const edge = up ? card : w - card;
    const down = up ? w - DOWN : DOWN;
    const wordW = size.links[i].word;
    // The word stands midway between the card and the turn of the line.
    const word = up ? (edge + down) / 2 - wordW / 2 - 2 : (edge + down) / 2 - wordW / 2 + 2;
    const at = y + level[i];
    lines.set(key, {
      up: Number(up), y: at, word, wordW, card: edge, down, home: 0,
      whyX: wide ? (up ? card + 14 : inset) : up ? 4 : inset,
      whyY: wide ? at + 0.8 * em : y + rect.h + 0.4 * em,
    });
    y += rowH(i, isOpen, says);
    if (isOpen) end = y;
  };
  for (let i = 0; i < above; i += 1) { row(i); y += i < above - 1 ? gap : side; }
  const mine = { x: 0, y, w, h: homeH };
  cards.set(home, mine);
  y += homeH + side;
  for (let i = above; i < links.length; i += 1) { row(i); y += gap; }
  for (const l of lines.values()) l.home = l.up ? mine.y : mine.y + mine.h;
  const bottom = Math.max(...[...cards.values()].map((r) => r.y + r.h), end);
  return { cards, links: lines, tall: Math.max(h, Math.ceil(bottom + 2)), end, says };
}

/** The paths of a line: down beside the cards, across past the word, and the arrowhead where it is read to. */
export function linePath({ up, y, word, wordW, card, down, home }: Line): { down: string; across: string; head: string } {
  const r = 7, f = (n: number) => n.toFixed(1);
  if (up > 0.5) {
    const tip = home - 2;
    return {
      down: `M${f(down - r)} ${f(y)}Q${f(down)} ${f(y)} ${f(down)} ${f(y + r)}V${f(tip - 2)}`,
      across: `M${f(card)} ${f(y)}H${f(word - 5)}M${f(word + wordW + 5)} ${f(y)}H${f(down - r)}`,
      head: `M${f(down - 5)} ${f(tip - 7)}L${f(down)} ${f(tip)}L${f(down + 5)} ${f(tip - 7)}Z`,
    };
  }
  const tip = card - 2;
  return {
    down: `M${f(down)} ${f(home)}V${f(y - r)}Q${f(down)} ${f(y)} ${f(down + r)} ${f(y)}`,
    across: `M${f(down + r)} ${f(y)}H${f(word - 5)}M${f(word + wordW + 5)} ${f(y)}H${f(tip - 5)}`,
    head: `M${f(tip - 7)} ${f(y - 5)}L${f(tip)} ${f(y)}L${f(tip - 7)} ${f(y + 5)}Z`,
  };
}

export const ease = (t: number): number => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

const between = <T extends object>(a: T, b: T, t: number): T =>
  Object.fromEntries(Object.entries(b).map(([k, v]) => [k, (a as Record<string, number>)[k] + ((v as number) - (a as Record<string, number>)[k]) * t])) as T;

/** Part of the way from one layout to the next. What is new stands where it will be. A line that changes sides is drawn at its new place. */
export function mix(from: Drawn, to: Drawn, t: number): Drawn {
  return {
    cards: new Map([...to.cards].map(([id, r]) => { const was = from.cards.get(id); return [id, was ? between(was, r, t) : r]; })),
    links: new Map([...to.links].map(([id, l]) => { const was = from.links.get(id); return [id, was ? { ...between(was, l, t), up: l.up } : l]; })),
  };
}
