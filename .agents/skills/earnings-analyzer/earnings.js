#!/usr/bin/env node
/**
 * Earnings Analyzer — real fundamental data via Playwright.
 *
 * Reads curated public sources from sources.json, navigates to the ticker's
 * key-statistics page, and extracts real fundamental metrics (revenue growth,
 * EPS, margins, P/E, etc.). Optionally HEADED so the audience sees it work.
 *
 * Usage:
 *   node earnings.js --ticker NVDA
 *   node earnings.js --ticker NVDA --headed
 */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

function arg(name, def = null) {
  const i = process.argv.indexOf(`--${name}`);
  if (i !== -1 && process.argv[i + 1] && !process.argv[i + 1].startsWith("--")) return process.argv[i + 1];
  return process.argv.includes(`--${name}`) ? true : def;
}

(async () => {
  const ticker = (arg("ticker", "NVDA") + "").toUpperCase();
  const headed = arg("headed", false) === true;
  const sources = JSON.parse(fs.readFileSync(path.join(__dirname, "sources.json"), "utf8"));
  const url = sources.primary.key_statistics.replace("{TICKER}", ticker);

  console.log(`[earnings] Source: ${url}`);
  console.log(`[earnings] Launching ${headed ? "HEADED" : "headless"} Chromium...`);
  let browser;
  try {
    browser = await chromium.launch({ headless: !headed, slowMo: headed ? 250 : 0 });
  } catch (e) {
    console.log(`[earnings] Headed launch failed (${e.message.split("\n")[0]}). Falling back to headless.`);
    browser = await chromium.launch({ headless: true });
  }
  const ctx = await browser.newContext({
    viewport: { width: 1400, height: 900 },
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForTimeout(2500);
  try {
    const b = await page.$('button[name="agree"], button:has-text("Accept all"), button:has-text("Accept")');
    if (b) { await b.click(); await page.waitForTimeout(1500); }
  } catch (e) {}

  const wanted = new RegExp(
    sources.metrics_of_interest.map((m) => m.replace(/[()\/]/g, "\\$&")).join("|"),
    "i"
  );

  const data = await page.evaluate((wantedSrc) => {
    const re = new RegExp(wantedSrc, "i");
    const out = {};
    document.querySelectorAll("tr").forEach((r) => {
      const cells = r.querySelectorAll("td");
      if (cells.length >= 2) {
        const k = cells[0].innerText.trim();
        const v = cells[cells.length - 1].innerText.trim();
        if (re.test(k)) out[k] = v;
      }
    });
    return out;
  }, wanted.source);

  if (Object.keys(data).length === 0) {
    console.error("[earnings] WARNING: no metrics extracted (page layout may have changed).");
  }

  // Also pull analyst rating + price target from stockanalysis.com (very parseable)
  let analyst = {};
  try {
    const saUrl = sources.secondary.stockanalysis_overview.replace("{TICKER}", ticker);
    console.log(`[earnings] Analyst data source: ${saUrl}`);
    await page.goto(saUrl, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForTimeout(2000);
    analyst = await page.evaluate(() => {
      const out = {};
      document.querySelectorAll("table tr").forEach((tr) => {
        const tds = tr.querySelectorAll("td");
        if (tds.length >= 2) {
          const k = tds[0].innerText.trim();
          const v = tds[tds.length - 1].innerText.trim();
          if (/Analyst|Price Target|Beta|52-Week Range/i.test(k) && v) out[k] = v;
        }
      });
      return out;
    });
  } catch (e) {
    console.log("[earnings] analyst data skipped:", e.message);
  }

  await browser.close();

  const result = {
    ticker,
    source: url,
    fetched_at: new Date().toISOString(),
    metrics: data,
    analyst,
  };
  console.log("[earnings] Extracted fundamentals + analyst view:");
  console.log(JSON.stringify(result, null, 2));
  // Single-line JSON for machine parsing by run-analysis.js
  console.log(JSON.stringify(result));
})().catch((e) => {
  console.error("[earnings] ERROR:", e.message);
  process.exit(1);
});
