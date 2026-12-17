// Print the course-notes HTML written by build.py to A4 PDF.
//
//   node scripts/course-notes/render.mjs OUT_DIR
//
// Reads OUT_DIR/manifest.json, prints each document with page numbers in the
// footer, and refuses to keep a PDF with a near-empty page: on 2026-10-10 the
// sold PDFs carried 249 pages holding one oversized icon and nothing else,
// and a page count alone never showed it. Needs playwright-core and a
// Chromium (PLAYWRIGHT_CORE and CHROME override the defaults below).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const out = process.argv[2];
if (!out) { console.error("usage: render.mjs OUT_DIR"); process.exit(2); }
const PW = process.env.PLAYWRIGHT_CORE || "/opt/node-tools/node_modules/playwright-core/index.mjs";
const CHROME = process.env.CHROME || "/opt/pw-browsers/chromium_headless_shell-1194/chrome-linux/headless_shell";
const { chromium } = await import(PW);

const manifest = JSON.parse(fs.readFileSync(path.join(out, "manifest.json"), "utf8"));
const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage();
// The sandbox has no network; anything not on disk is dropped rather than waited on.
await page.route("**/*", (r) => r.request().url().startsWith("file:") ? r.continue() : r.abort());
let failed = 0;
// Course text carries maths as \( ... \) and \[ ... \]. Printed bare it shows the
// LaTeX source (Causal Inference, Language Models and Intervention were sold that
// way until 2026-12-17), so KaTeX from vendor/ typesets it before printing.
const KATEX = path.resolve(path.dirname(new URL(import.meta.url).pathname), "vendor/katex");
for (const m of manifest) {
  await page.goto("file://" + path.resolve(m.html), { waitUntil: "load" });
  await page.addStyleTag({ url: "file://" + path.join(KATEX, "katex.min.css") });
  await page.addScriptTag({ path: path.join(KATEX, "katex.min.js") });
  await page.addScriptTag({ path: path.join(KATEX, "auto-render.min.js") });
  await page.evaluate(() => window.renderMathInElement(document.body, {
    delimiters: [{ left: "\\[", right: "\\]", display: true }, { left: "\\(", right: "\\)", display: false }],
    throwOnError: false, strict: false }));
  await page.evaluate(() => document.fonts.ready);
  // Measure at the printed width (A4 less margins is about 665 CSS px), not the screen's.
  await page.setViewportSize({ width: 665, height: 900 });
  await page.emulateMedia({ media: "print" });
  // A display formula wider than its box would be cut at the page edge: shrink it to fit.
  await page.evaluate(() => document.querySelectorAll(".katex-display > .katex").forEach((k) => {
    const room = k.clientWidth - 8, w = k.scrollWidth;
    if (w > room) k.style.zoom = String(room / w);
  }));
  const bad = await page.evaluate(() => document.querySelectorAll(".katex-error").length);
  if (bad) console.log(`warn ${m.pdf}: ${bad} formula(s) KaTeX could not parse`);
  const file = path.join(out, m.pdf);
  const foot = `<div style="font-size:7pt;color:#64748B;width:100%;padding:0 17mm;display:flex;justify-content:space-between;font-family:Arial">` +
    `<span>${m.title.replace(/&/g, "&amp;")}: ImpactMojo Course Notes</span><span class="pageNumber"></span></div>`;
  await page.pdf({ path: file, format: "A4", printBackground: true, displayHeaderFooter: true,
    headerTemplate: "<span></span>", footerTemplate: foot, margin: { top: "18mm", bottom: "20mm", left: "17mm", right: "17mm" } });
  const pages = Number(execFileSync("pdfinfo", [file]).toString().match(/Pages:\s+(\d+)/)[1]);
  const thin = [];
  for (let i = 2; i <= pages; i++) { // page 1 is the cover
    const words = execFileSync("pdftotext", ["-f", String(i), "-l", String(i), file, "-"]).toString().split(/\s+/).filter(Boolean).length;
    if (words < 25) thin.push(i);
  }
  const raw = execFileSync("pdftotext", [file, "-"]).toString().split("\n").filter((l) => /\\\(|\\\[|\\(frac|underbrace|mathbb|text)\b/.test(l)).length;
  if (raw) { console.log(`FAIL ${m.pdf}: ${raw} line(s) still show LaTeX source`); failed++; }
  const ok = thin.length === 0;
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${m.pdf}: ${pages} pages, ${m.modules} modules${ok ? "" : ", near-empty pages " + thin.join(",")}`);
}
await browser.close();
process.exit(failed ? 1 : 0);
