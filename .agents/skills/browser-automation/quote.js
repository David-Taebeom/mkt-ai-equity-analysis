#!/usr/bin/env node
/**
 * Browser Automation — live quote + news via a real browser.
 *
 * Instead of screenshotting a chart (slow to interpret), this drives a real
 * Chromium session to pull STRUCTURED data the agent can use immediately:
 *   - live regular-market price (from the quote page)
 *   - 52-week high/low
 *   - latest news headlines (Yahoo search API, through the browser context)
 *
 * HEADED by default so the audience watches the browser work; auto-falls back to
 * headless when there's no display (SSH/background).
 *
 * Usage:
 *   node quote.js --ticker NVDA
 *   node quote.js --ticker NVDA --headless --news 5
 */
const { chromium } = require("playwright");

function arg(name, def = null) {
  const i = process.argv.indexOf(`--${name}`);
  if (i !== -1 && process.argv[i + 1] && !process.argv[i + 1].startsWith("--")) return process.argv[i + 1];
  return process.argv.includes(`--${name}`) ? true : def;
}

(async () => {
  const ticker = (arg("ticker", "NVDA") + "").toUpperCase();
  const headless = arg("headless", false) === true;
  const newsCount = parseInt(arg("news", "5"), 10);
  const slowMo = headless ? 0 : 250;

  console.log(`[browser] Launching ${headless ? "headless" : "HEADED (visible)"} Chromium for ${ticker}...`);
  let browser;
  try {
    browser = await chromium.launch({ headless, slowMo });
  } catch (e) {
    console.log(`[browser] Headed launch failed; falling back to headless.`);
    browser = await chromium.launch({ headless: true });
  }
  const ctx = await browser.newContext({
    viewport: { width: 1400, height: 900 },
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  });
  const page = await ctx.newPage();

  // 1) Visit the quote page (visible navigation) and read the live price
  const url = `https://finance.yahoo.com/quote/${ticker}/`;
  console.log(`[browser] Navigating to ${url}`);
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForTimeout(2000);
  try {
    const b = await page.$('button[name="agree"], button:has-text("Accept all"), button:has-text("Accept")');
    if (b) { await b.click(); await page.waitForTimeout(1500); }
  } catch (e) {}

  let price = null;
  for (const sel of [
    '[data-testid="qsp-price"]',
    'section[data-testid="quote-hdr"] fin-streamer[data-field="regularMarketPrice"]',
    'fin-streamer[data-symbol="' + ticker + '"][data-field="regularMarketPrice"]',
  ]) {
    try {
      await page.waitForSelector(sel, { timeout: 4000 });
      price = await page.$eval(sel, (el) => el.getAttribute("value") || el.textContent);
      if (price) break;
    } catch (e) {}
  }
  console.log(`[browser] Live price for ${ticker}: ${price || "(not found)"}`);

  // 2) Pull ticker-specific news from stockanalysis.com (more relevant than the
  //    generic Yahoo search feed) in the same browser session.
  let news = [];
  try {
    await page.goto(`https://stockanalysis.com/stocks/${ticker}/`, {
      waitUntil: "domcontentloaded",
      timeout: 25000,
    });
    await page.waitForTimeout(2000);
    const headlines = await page.evaluate(() => {
      const items = [];
      document.querySelectorAll("a").forEach((a) => {
        const t = a.innerText.trim();
        if (t.length > 40) items.push(t);
      });
      return [...new Set(items)];
    });
    news = headlines.slice(0, newsCount).map((title) => ({ title, publisher: "stockanalysis.com" }));
  } catch (e) {
    console.log("[browser] news fetch skipped:", e.message);
  }

  if (!headless) await page.waitForTimeout(1200);
  await browser.close();

  console.log(`[browser] Latest news for ${ticker}:`);
  news.forEach((n, i) => console.log(`  ${i + 1}. ${n.title} (${n.publisher})`));

  console.log("\n" + JSON.stringify({ ticker, price, source: url, news }));
})().catch((e) => {
  console.error("[browser] ERROR:", e.message);
  process.exit(1);
});
