#!/usr/bin/env node
/**
 * Market Intel — ownership, short interest, and earnings calendar.
 *
 * Scrapes stockanalysis.com/stocks/{TICKER}/statistics/ for sentiment/positioning
 * signals that don't show up on a chart:
 *   - Institutional ownership %, insider ownership %
 *   - Short interest, short % of float, days-to-cover
 *   - Next/most-recent earnings date, shares outstanding, float
 *
 * Usage:
 *   node intel.js --ticker NVDA
 *   node intel.js --ticker NVDA --headed
 */
const { chromium } = require("playwright");

function arg(name, def = null) {
  const i = process.argv.indexOf(`--${name}`);
  if (i !== -1 && process.argv[i + 1] && !process.argv[i + 1].startsWith("--")) return process.argv[i + 1];
  return process.argv.includes(`--${name}`) ? true : def;
}

(async () => {
  const ticker = (arg("ticker", "NVDA") + "").toUpperCase();
  const headed = arg("headed", false) === true;
  const url = `https://stockanalysis.com/stocks/${ticker}/statistics/`;

  console.log(`[intel] Source: ${url}`);
  let browser;
  try {
    browser = await chromium.launch({ headless: !headed, slowMo: headed ? 200 : 0 });
  } catch (e) {
    console.log("[intel] Headed launch failed; falling back to headless.");
    browser = await chromium.launch({ headless: true });
  }
  const ctx = await browser.newContext({
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(2000);

  const want = /Institution|Insider|Short|Float|Earnings Date|Shares Out/i;
  const data = await page.evaluate((wantSrc) => {
    const re = new RegExp(wantSrc, "i");
    const out = {};
    document.querySelectorAll("table tr").forEach((tr) => {
      const c = tr.querySelectorAll("td");
      if (c.length >= 2) {
        const k = c[0].innerText.trim();
        const v = c[c.length - 1].innerText.trim();
        if (re.test(k) && v) out[k] = v;
      }
    });
    return out;
  }, want.source);

  await browser.close();

  const result = { ticker, source: url, intel: data };
  console.log("### Market Intel (Positioning & Sentiment)");
  console.log(`- Institutional Ownership: ${data["Owned by Institutions (%)"] || "n/a"}`);
  console.log(`- Insider Ownership: ${data["Owned by Insiders (%)"] || "n/a"}`);
  console.log(`- Short % of Float: ${data["Short % of Float"] || "n/a"} (days to cover: ${data["Short Ratio (days to cover)"] || "n/a"})`);
  console.log(`- Short Interest: ${data["Short Interest"] || "n/a"} (prev: ${data["Short Previous Month"] || "n/a"})`);
  console.log(`- Earnings Date: ${data["Earnings Date"] || "n/a"}`);
  console.log(`- Shares Out / Float: ${data["Shares Outstanding"] || "n/a"} / ${data["Float"] || "n/a"}`);
  console.log("\n" + JSON.stringify(result));
})().catch((e) => {
  console.error("[intel] ERROR:", e.message);
  process.exit(1);
});
