import { ClaimGraph } from "../graph/ClaimGraph";
import { navigate, type DocId } from "../router";

/** The claims of the paper as a graph, with the claim of the passage in hand marked. */
export function GraphTab({ doc, passage }: { doc: DocId; passage: string }) {
  return <ClaimGraph doc={doc} passage={passage} onPassage={(to, id) => navigate({ view: "read", doc: to, passage: id, tab: "graph" })} />;
}
