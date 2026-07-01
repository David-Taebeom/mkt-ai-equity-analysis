#!/usr/bin/env node
/**
 * Peer Comparison — how the ticker stacks up against its sector peers.
 *
 * Visits each peer's stockanalysis.com overview and pulls Market Cap, P/E,
 * Revenue (ttm) growth, and analyst rating, then prints a side-by-side table.
 * Peer sets are configured in ../earnings-analyzer/sources.json (default_peers),
 * or pass --peers AMD,AVGO,INTC.
 *
 * Usage:
 *   node peers.js --ticker NVDA
 *   node peers.js --ticker NVDA --peers AMD,AVGO,INTC --headed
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

  let peers;
  const peersArg = arg("peers", null);
  if (peersArg) {
    peers = [ticker, ...peersArg.split(",").map((s) => s.trim().toUpperCase())];
  } else {
    const sources = JSON.parse(
      fs.readFileSync(path.join(__dirname, "..", "earnings-analyzer", "sources.json"), "utf8")
    );
    peers = (sources.default_peers && sources.default_peers[ticker]) || [ticker, "AMD", "AVGO", "INTC"];
  }
  peers = [...new Set(peers)];

  console.log(`[peers] Comparing ${ticker} vs ${peers.filter((p) => p !== ticker).join(", ")}`);
  let browser;
  try {
    browser = await chromium.launch({ headless: !headed, slowMo: headed ? 150 : 0 });
  } catch (e) {
    console.log("[peers] Headed launch failed; falling back to headless.");
    browser = await chromium.launch({ headless: true });
  }
  const ctx = await browser.newContext({
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  });
  const page = await ctx.newPage();

  const rows = [];
  for (const t of peers) {
    try {
      await page.goto(`https://stockanalysis.com/stocks/${t}/`, { waitUntil: "domcontentloaded", timeout: 25000 });
      await page.waitForTimeout(1500);
      const m = await page.evaluate(() => {
        const out = {};
        document.querySelectorAll("table tr").forEach((tr) => {
          const c = tr.querySelectorAll("td");
          if (c.length >= 2) {
            const k = c[0].innerText.trim();
            const v = c[c.length - 1].innerText.trim();
            if (/Market Cap|PE Ratio|Revenue \(ttm\)|Analysts/i.test(k) && v) out[k] = v;
          }
        });
        return out;
      });
      rows.push({
        ticker: t,
        marketCap: m["Market Cap"] || "-",
        pe: m["PE Ratio"] || "-",
        revenue: m["Revenue (ttm)"] || "-",
        rating: m["Analysts"] || "-",
      });
    } catch (e) {
      rows.push({ ticker: t, marketCap: "-", pe: "-", revenue: "-", rating: "(fetch failed)" });
    }
  }
  await browser.close();

  console.log("\n### Peer Comparison");
  console.log("Ticker | Market Cap        | P/E     | Revenue (ttm)      | Rating");
  console.log("-------+-------------------+---------+--------------------+-----------");
  for (const r of rows) {
    const mark = r.ticker === ticker ? "*" : " ";
    console.log(
      `${mark}${r.ticker.padEnd(5)} | ${r.marketCap.padEnd(17)} | ${r.pe.padEnd(7)} | ${r.revenue.padEnd(18)} | ${r.rating}`
    );
  }
  console.log("(* = subject company)");
  console.log("\n" + JSON.stringify({ ticker, peers: rows }));
})().catch((e) => {
  console.error("[peers] ERROR:", e.message);
  process.exit(1);
});
