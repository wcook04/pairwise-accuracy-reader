// The claims of the paper and the links between them (public/data/claims.json), and which claim a passage states.
import type { DocId } from "../router";
import type { FigureId } from "../words";

export interface Claim {
  id: string;
  name: string;
  says: string;
  /** The passages that state it, the first being where it is read. No two claims have the same first passage, so an address names one claim. */
  passages: string[];
  figure: FigureId;
}
/** Read as one sentence: `from`, the word, `to`. `at` is the passage where the link is found. */
export interface ClaimLink {
  from: string;
  to: string;
  word: "because" | "but" | "so" | "for example" | "except";
  why: string;
  by: "paper" | "site";
  at: string;
}
export interface Claims {
  main: string;
  claims: Claim[];
  links: ClaimLink[];
}

export const docOf = (passage: string): DocId => (/^S\d/.test(passage) ? "supplement" : "paper");

/** The claim a passage states: the one that names it earliest. */
export function statedBy(claims: readonly Claim[], passage: string): Claim | undefined {
  let best: Claim | undefined;
  let place = Infinity;
  for (const c of claims) {
    const at = c.passages.indexOf(passage);
    if (at >= 0 && at < place) [best, place] = [c, at];
  }
  return best;
}

/** The claim to show for a passage, and the passage it is taken from. `order` is every passage of the document. */
export function claimFor({ claims }: Pick<Claims, "claims">, order: readonly string[], passage?: string): { claim: Claim; from: string; own: boolean } {
  const at = passage ? order.indexOf(passage) : -1;
  for (let i = at; i >= 0; i -= 1) {
    const claim = statedBy(claims, order[i]);
    if (claim) return { claim, from: order[i], own: i === at };
  }
  // Nothing is lit, or nothing before it states a claim: the first the document states.
  for (const from of order) {
    const claim = statedBy(claims, from);
    if (claim) return { claim, from, own: !passage };
  }
  return { claim: claims[0], from: claims[0].passages[0], own: false };
}
