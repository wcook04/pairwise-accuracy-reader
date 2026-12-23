// How an explanation (public/data/plain.json) is laid out, and the checking of its sums. A blank line parts the blocks:
//   a paragraph            the first one says what the passage is about
//   - name: meaning        one line for each symbol, column, row or step
//   = sum = result words   one line for each sum, worked with the numbers of the passage
export type Block = { kind: "text"; text: string } | { kind: "list"; rows: { name: string; says: string }[] } | { kind: "sums"; lines: string[] };

export function blocksOf(note: string): Block[] {
  return note.trim().split(/\n\s*\n/).map((part): Block => {
    const lines = part.split("\n").map((l) => l.trim());
    if (lines.every((l) => l.startsWith("- "))) return { kind: "list", rows: lines.map((l) => { const at = l.indexOf(": "); return at < 0 ? { name: "", says: l.slice(2) } : { name: l.slice(2, at), says: l.slice(at + 2) }; }) };
    if (lines.every((l) => l.startsWith("= "))) return { kind: "sums", lines: lines.map((l) => l.slice(2)) };
    return { kind: "text", text: lines.join(" ") };
  });
}

/** A side of a sum: what it comes to, and how far that can be off because its numbers are rounded. */
interface Value { x: number; off: number }
const NUMBER = /\d+(?:\.\d+)?(%?)/g;
function valueOf(side: string): Value | null {
  const js = side.replace(/e<sup>(.*?)<\/sup>/g, "Math.exp($1)").replace(/2<sup>(.*?)<\/sup>/g, "2**($1)").replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/").replace(/\blog\s*\(/g, "Math.log(").replace(/(\d),(?=\d{3})/g, "$1").trim();
  const bare = js.replace(/Math\.(exp|log)/g, "");
  if (!/\d/.test(bare) || /[^\d.+\-*/()%\s]/.test(bare)) return null;
  const parts: number[] = [], steps: number[] = [];
  const code = js.replace(NUMBER, (all, per: string) => { const n = per ? all.slice(0, -1) : all; parts.push(Number(n)); steps.push(n.includes(".") ? 0.5 * 10 ** -n.split(".")[1].length : 0); return per ? `(v[${parts.length - 1}]/100)` : `v[${parts.length - 1}]`; });
  try {
    const f = new Function("v", `return ${code}`) as (v: number[]) => number, x = f(parts);
    if (!Number.isFinite(x)) return null;
    const off = parts.reduce((sum, p, i) => sum + Math.abs(f(parts.map((q, j) => (j === i ? p + steps[i] : q))) - x), 0);
    return { x, off };
  } catch { return null; }
}
/** What is wrong with a line of sums: an empty list if every side comes to the same, as far as the rounding of its numbers allows. */
export function wrongIn(line: string): string[] {
  const sides = line.split(/ (?:=|≈) /);
  if (sides.length < 2) return [`no result: ${line}`];
  // Words after the last number are its unit or say what it is.
  sides[sides.length - 1] = sides[sides.length - 1].replace(/^([−\-+]?\d+(?:,\d{3})*(?:\.\d+)?%?)(?=$|[\s,.(]).*$/, "$1");
  const values = sides.map(valueOf), at = values.findIndex((v) => v === null);
  if (at >= 0) return [`cannot be worked out: ${sides[at]}`];
  const [first, ...rest] = values as Value[];
  return rest.filter((v) => Math.abs(v.x - first.x) > first.off + v.off + 1e-9 + (Number.isInteger(v.x) && !Number.isInteger(first.x) ? 0.5 : 0)).map((v) => `${line}: ${first.x} is not ${v.x}`);
}
/** The results of the sums in a note. */
export const resultsOf = (note: string): string[] => blocksOf(note).flatMap((b) => (b.kind === "sums" ? b.lines : [])).flatMap((l) => l.split(/ (?:=|≈) /).slice(1));

const bareWords = (s: string) => s.replace(/<[^>]+>/g, "").split(/\s+/).filter(Boolean).length;
/** Where a note is harder to read than it needs to be. */
export function heavyIn(note: string): string[] {
  const blocks = blocksOf(note), out: string[] = [], [first] = blocks;
  if (first.kind !== "text") out.push("does not open with a sentence");
  else if (bareWords(first.text) > 45) out.push(`opening of ${bareWords(first.text)} words (45 at most)`);
  for (const b of blocks) {
    const texts = b.kind === "text" ? [b.text] : b.kind === "list" ? b.rows.map((r) => r.says) : [];
    if (b.kind === "text" && bareWords(b.text) > 65) out.push(`paragraph of ${bareWords(b.text)} words (65 at most): ${b.text.slice(0, 40)}`);
    if (b.kind === "list") for (const r of b.rows) { if (!r.name) out.push(`row without a name: ${r.says.slice(0, 40)}`); if (bareWords(r.says) > 40) out.push(`row of ${bareWords(r.says)} words (40 at most): ${r.name}`); }
    for (const s of texts.flatMap((t) => t.split(/(?<=[.:])\s+(?=[A-Z“<])/))) if (bareWords(s) > 34) out.push(`sentence of ${bareWords(s)} words (34 at most): ${s.slice(0, 50)}`);
  }
  if (bareWords(note) > 260) out.push(`${bareWords(note)} words (260 at most)`);
  return out;
}
