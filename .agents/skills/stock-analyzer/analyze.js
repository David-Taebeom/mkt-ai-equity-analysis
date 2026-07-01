#!/usr/bin/env node
/**
 * Stock Chart Analyzer (Technical View) — deterministic, fast.
 *
 * Instead of screenshotting + vision (slow, non-deterministic), this fetches the
 * real OHLC time series from Yahoo's chart API (via a headed/headless browser
 * context) and COMPUTES the technicals: moving averages, trend, 52-week position,
 * volume vs. average, and recent support/resistance.
 *
 * Usage:
 *   node analyze.js --ticker NVDA
 *   node analyze.js --ticker NVDA --range 1y --headed
 */
const { chromium } = require("playwright");

function arg(name, def = null) {
  const i = process.argv.indexOf(`--${name}`);
  if (i !== -1 && process.argv[i + 1] && !process.argv[i + 1].startsWith("--")) return process.argv[i + 1];
  return process.argv.includes(`--${name}`) ? true : def;
}
const sma = (arr, n) => (arr.length < n ? null : arr.slice(-n).reduce((a, b) => a + b, 0) / n);

(async () => {
  const ticker = (arg("ticker", "NVDA") + "").toUpperCase();
  const range = arg("range", "6mo");
  const headed = arg("headed", false) === true;

  console.log(`[analyzer] Fetching ${range} OHLC for ${ticker} (deterministic technicals)...`);
  let browser;
  try {
    browser = await chromium.launch({ headless: !headed, slowMo: headed ? 200 : 0 });
  } catch (e) {
    console.log(`[analyzer] Headed launch failed; falling back to headless.`);
    browser = await chromium.launch({ headless: true });
  }
  const ctx = await browser.newContext({
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  });
  const page = await ctx.newPage();

  // Demo visibility: when headed, briefly show the actual chart page so the
  // audience sees the agent "looking at the chart" before we compute on the data.
  if (headed) {
    try {
      await page.goto(`https://finance.yahoo.com/quote/${ticker}/chart/`, {
        waitUntil: "domcontentloaded",
        timeout: 20000,
      });
      await page.waitForTimeout(2500);
    } catch (e) {}
  }

  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?range=${range}&interval=1d`;
  const resp = await page.goto(url, { timeout: 20000 });
  const j = JSON.parse(await resp.text());
  await browser.close();

  const res = j.chart.result[0];
  const meta = res.meta;
  const closes = res.indicators.quote[0].close.filter((x) => x != null);
  const vols = res.indicators.quote[0].volume.filter((x) => x != null);
  const price = meta.regularMarketPrice;

  const sma20 = sma(closes, 20), sma50 = sma(closes, 50), sma200 = sma(closes, 200);
  const trend =
    price > sma20 && sma20 > sma50 ? "Bullish" : price < sma20 && sma20 < sma50 ? "Bearish" : "Neutral";
  const pos52 =
    ((price - meta.fiftyTwoWeekLow) / (meta.fiftyTwoWeekHigh - meta.fiftyTwoWeekLow)) * 100;
  const recentVol = sma(vols, 5), avgVol = sma(vols, 30);
  const volRatio = recentVol && avgVol ? recentVol / avgVol : null;
  const support = Math.min(...closes.slice(-20));
  const resistance = Math.max(...closes.slice(-20));

  const result = {
    ticker,
    source: url,
    price: round(price),
    SMA20: round(sma20),
    SMA50: round(sma50),
    SMA200: round(sma200),
    trend,
    support: round(support),
    resistance: round(resistance),
    week52_high: meta.fiftyTwoWeekHigh,
    week52_low: meta.fiftyTwoWeekLow,
    pct_in_52w_range: pos52 != null ? round(pos52) + "%" : null,
    volume_vs_30d_avg: volRatio ? round(volRatio) + "x" : null,
    momentum:
      volRatio > 1.2 ? "Elevated volume" : volRatio < 0.8 ? "Below-average volume" : "Normal volume",
  };

  console.log("### Technical View (Chart)");
  console.log(`- Ticker: ${result.ticker}`);
  console.log(`- Trend: ${result.trend} (price ${result.price} vs SMA20 ${result.SMA20} / SMA50 ${result.SMA50})`);
  console.log(`- Key Levels: Support $${result.support} / Resistance $${result.resistance}`);
  console.log(`- 52w Position: ${result.pct_in_52w_range} of $${result.week52_low}–$${result.week52_high}`);
  console.log(`- Momentum: ${result.momentum} (${result.volume_vs_30d_avg} of 30d avg)`);
  console.log("\n" + JSON.stringify(result));
})().catch((e) => {
  console.error("[analyzer] ERROR:", e.message);
  process.exit(1);
});

function round(x) {
  return x == null ? null : Math.round(x * 100) / 100;
}
