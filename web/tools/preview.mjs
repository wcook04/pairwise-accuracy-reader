// The picture that a link to the site shows, 1200 × 630: the title, and the study's 96 rounds with the model changed.
//   node tools/preview.mjs     (with the site running)
import { fileURLToPath } from "node:url";
import { open, SITE } from "./browser.mjs";
const b = await open(), page = await b.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: "light" });
await page.goto(SITE); await page.waitForTimeout(1500);
await page.addStyleTag({ content: `.topbar, .over__top p, .play__end, .rail, .step, .field__hint { display: none !important; } .over { padding-top: 0.7rem !important; } .over__top { margin-bottom: 0.5rem !important; }
  .play { row-gap: 0.4rem !important; padding-block: 0.7rem 0.9rem !important; } .deals { grid-template-rows: repeat(4, 5.65rem) !important; } :focus-visible { outline: none !important; }` });
await page.locator(".deal", { hasText: "Carbon" }).click(); await page.waitForTimeout(600);
for (let i = 0; i < 2; i++) { await page.evaluate(() => document.querySelector(".play__next").click()); await page.waitForTimeout(2000); }
await page.evaluate(() => scrollTo(0, 0));
await page.screenshot({ path: fileURLToPath(new URL("../public/link-preview.png", import.meta.url)) });
await b.close();
