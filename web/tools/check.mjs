// Presses every control of every page, at one window size, and prints what is wrong: errors, a page that scrolls sideways, text under 13 px,
// a figure that could not be drawn, a link to a passage or term that does not exist.
//   node tools/check.mjs <width> <height> [dark]
import { readFileSync } from "node:fs";
import { open, SITE } from "./browser.mjs";

const [w, h] = process.argv.slice(2, 4).map(Number), dark = process.argv[4] === "dark";
const read = (f) => JSON.parse(readFileSync(new URL(`../public/data/${f}`, import.meta.url), "utf8"));
const ids = { paper: new Set(), supplement: new Set() };
for (const d of ["paper", "supplement"]) for (const s of read(`text-${d}.json`).sections) { ids[d].add(s.id); for (const p of s.passages) ids[d].add(p.id); }
const terms = new Set(read("glossary.json").map((t) => t.id));
const pages = ["#/", ...["prompt", "groups", "heads", "swap", "scale", "bets"].map((f) => `#/figure/${f}`), "#/paper/1.1", "#/paper/5.4?v=graph", "#/supplement/S9.6", "#/glossary"];

const b = await open(), found = new Set();
let pressed = 0, links = 0;
await Promise.all(pages.map(async (hash) => {
  const page = await b.newPage({ viewport: { width: w, height: h }, colorScheme: dark ? "dark" : "light", hasTouch: w < 500, isMobile: w < 500 });
  const say = (what) => found.add(`${hash}  ${what}`);
  page.on("pageerror", (e) => say(`error: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") say(`console: ${m.text().slice(0, 160)}`); });
  page.on("response", (r) => { if (r.status() >= 400) say(`${r.status()} ${r.url()}`); });
  const go = async () => { await page.goto("about:blank"); await page.goto(SITE + hash); await page.waitForTimeout(900); };
  const look = async (after) => {
    const bad = await page.evaluate(() => {
      const out = [], over = document.documentElement.scrollWidth - innerWidth;
      if (over > 1) out.push(`scrolls sideways by ${over} px`);
      if (document.body.innerText.includes("could not be drawn")) out.push("a figure could not be drawn");
      const it = document.createTreeWalker(document.querySelector("#root"), NodeFilter.SHOW_TEXT);
      while (it.nextNode()) {
        const t = it.currentNode, el = t.parentElement;
        if (!t.data.trim() || el.closest(".katex, sub, sup, [aria-hidden=true]") || !el.checkVisibility()) continue;
        const svg = el.closest("svg"), k = svg?.viewBox.baseVal?.width ? svg.getBoundingClientRect().width / svg.viewBox.baseVal.width : 1, px = parseFloat(getComputedStyle(el).fontSize) * k;
        if (px < 12.95) out.push(`${px.toFixed(1)} px: ${t.data.trim().slice(0, 40)}`);
      }
      return [...new Set(out)];
    });
    for (const x of bad) say(`${after}${x}`);
  };
  await go(); await look("");
  for (const href of await page.$$eval('a[href^="#/"]', (a) => a.map((x) => x.getAttribute("href")))) {
    links++;
    const [, view, id] = href.split("?")[0].split("/").map(decodeURIComponent);
    if (ids[view] && id && !ids[view].has(id)) say(`dead link ${href}`);
    const t = view === "glossary" && new URLSearchParams(href.split("?")[1]).get("t");
    if (t && !terms.has(t)) say(`dead link ${href}`);
  }
  const names = await page.$$eval("main button, .explore button, .explore [role=button], .pane button", (bs) => [...new Set(bs)].filter((x) => x.checkVisibility() && !x.disabled).length);
  for (let i = 0; i < Math.min(names, 70); i++) {
    const all = (await page.$$("main button, .explore button, .explore [role=button], .pane button"));
    const el = all[i];
    if (!el || !(await el.isVisible()) || !(await el.isEnabled())) continue;
    const name = ((await el.getAttribute("aria-label")) || (await el.innerText())).trim().slice(0, 40);
    try { if (w < 500 && !(await el.evaluate((x) => x.closest(".pane")))) { await page.keyboard.press("Escape"); await page.waitForTimeout(80); } /* on a phone the open pane covers the page */ await el.scrollIntoViewIfNeeded(); if (await el.evaluate((x) => x instanceof SVGElement)) { const at = await el.boundingBox(); const press = async () => { await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2); await page.waitForTimeout(150); return (await el.getAttribute("aria-pressed")) === "false"; }; /* a mark under another one is reached by a second press */ if ((await press()) && (await press()) && !(await page.evaluate((n) => document.querySelector(`[aria-pressed=true][aria-label="${n}"]`), await el.getAttribute("aria-label")))) throw 0; } else await el.click({ timeout: 1500 }); pressed++; } catch { say(`cannot be pressed: ${name}`); continue; }
    await page.waitForTimeout(120);
    await look(`after “${name}”: `);
    if (!(await page.evaluate(() => document.querySelector("#root")?.childElementCount))) { say(`blank after “${name}”`); await go(); }
  }
  await page.close();
}));
await b.close();
console.log(`${w}×${h}${dark ? " dark" : ""}: ${pages.length} pages, ${pressed} presses, ${links} links, ${found.size} faults`);
for (const f of [...found].sort()) console.log("  " + f);
