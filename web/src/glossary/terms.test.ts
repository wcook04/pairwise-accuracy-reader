import { expect, it } from "vitest";
import { mark, markerOf, readTerms } from "./terms";

const terms = readTerms([{ id: "attention-head", term: "Attention head", also: ["head"], plain: "x" }, { id: "zero", term: "Zeroing (ablating)", plain: "x" }, { id: "half" }, null]);
it("passes over entries that are not whole, and another shape of file", () => {
  expect(terms.map((t) => t.id)).toEqual(["attention-head", "zero"]);
  expect(readTerms({ head: {} })).toEqual([]);
});
it("marks the first use of a term, outside links, headings and formulas", () => {
  const m = markerOf(terms), seen = new Set<string>();
  expect(mark('<p><strong class="runin">Heads.</strong> <a href="#">heads</a> Two attention heads and a head were zeroed, eight-head.</p>', m, seen))
    .toBe('<p><strong class="runin">Heads.</strong> <a href="#">heads</a> Two <span class="term" data-term="attention-head" tabindex="0">attention heads</span> and a head were <span class="term" data-term="zero" tabindex="0">zeroed</span>, eight-head.</p>');
  expect(mark("<p>heads</p>", m, seen)).toBe("<p>heads</p>");
  expect(mark("<p>heads</p>", null, new Set())).toBe("<p>heads</p>");
});
