#!/usr/bin/env node
/**
 * run-analysis.js — Orchestrates the full AI Equity Analyst pipeline and posts a
 * detailed, source-cited report to Google Chat.
 *
 * Runs all 5 data skills, parses their JSON output, builds a rich report (with
 * an explicit Sources section), and hands it to gchat-notifier.
 *
 * Usage:
 *   node run-analysis.js --ticker NVDA            # headed browsers, sends to Chat
 *   node run-analysis.js --ticker NVDA --headless # no visible windows
 *   node run-analysis.js --ticker NVDA --dry-run  # build report, don't send
 *   node run-analysis.js --ticker NVDA --print    # just print the report
 */
const { execFileSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

function arg(name, def = null) {
  const i = process.argv.indexOf(`--${name}`);
  if (i !== -1 && process.argv[i + 1] && !process.argv[i + 1].startsWith("--")) return process.argv[i + 1];
  return process.argv.includes(`--${name}`) ? true : def;
}

const TICKER = (arg("ticker", "NVDA") + "").toUpperCase();
const HEADLESS = arg("headless", false) === true;
const DRY = arg("dry-run", false) === true;
const PRINT_ONLY = arg("print", false) === true;
// Optional: a file containing web-search synthesis (e.g. produced by the agy agent
// via its search_web tool) to merge into the report's News & Sentiment section.
const NEWS_NOTES_FILE = arg("news-notes", null);
const SKILLS = path.join(__dirname, ".agents", "skills");

// Parse the trailing JSON line emitted by each skill.
function runSkill(cmd, cmdArgs) {
  const out = execFileSync(cmd, cmdArgs, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
  const lines = out.trim().split("\n").filter(Boolean);
  for (let i = lines.length - 1; i >= 0; i--) {
    const t = lines[i].trim();
    if (t.startsWith("{")) {
      try { return JSON.parse(t); } catch (e) {}
    }
  }
  return {};
}

function fmtNews(news) {
  if (!news || !news.length) return "  _(no headlines retrieved)_";
  return news.map((n, i) => `  ${i + 1}. ${n.title} — _${n.publisher}_`).join("\n");
}

function fmtPeers(peers, subject) {
  if (!peers || !peers.length) return "  _(no peer data)_";
  return peers
    .map((p) => {
      const mark = p.ticker === subject ? "▶ " : "  ";
      return `${mark}*${p.ticker}*: MCap ${p.marketCap}, P/E ${p.pe}, Rev ${p.revenue}, ${p.rating}`;
    })
    .join("\n");
}

(async () => {
  const browserFlag = HEADLESS ? ["--headless"] : [];
  const headedFlag = HEADLESS ? [] : ["--headed"];

  console.log(`\n=== Running full analysis for ${TICKER} (${HEADLESS ? "headless" : "HEADED"}) ===\n`);

  console.log("[1/5] quote + news ...");
  const q = runSkill("node", [path.join(SKILLS, "browser-automation", "quote.js"), "--ticker", TICKER, "--news", "4", ...browserFlag]);
  console.log("[2/5] technicals ...");
  const tech = runSkill("node", [path.join(SKILLS, "stock-analyzer", "analyze.js"), "--ticker", TICKER, ...headedFlag]);
  console.log("[3/5] fundamentals + analyst ...");
  const fund = runSkill("node", [path.join(SKILLS, "earnings-analyzer", "earnings.js"), "--ticker", TICKER, ...headedFlag]);
  console.log("[4/5] market intel ...");
  const intel = runSkill("node", [path.join(SKILLS, "market-intel", "intel.js"), "--ticker", TICKER, ...headedFlag]);
  console.log("[5/5] peer comparison ...");
  const peers = runSkill("node", [path.join(SKILLS, "peer-comparison", "peers.js"), "--ticker", TICKER, ...headedFlag]);

  const m = fund.metrics || {};
  const a = fund.analyst || {};
  const ix = intel.intel || {};
  const now = new Date().toISOString().replace("T", " ").slice(0, 16) + " UTC";

  // Optional web-research synthesis to merge in (from agy's search_web, etc.)
  let newsNotes = "";
  if (NEWS_NOTES_FILE) {
    try { newsNotes = fs.readFileSync(NEWS_NOTES_FILE, "utf8").trim(); }
    catch (e) { console.log("[run-analysis] news-notes file unreadable:", e.message); }
  }

  // Build the detailed, source-cited report (Google Chat markdown)
  const report = `📊 *${TICKER} — AI Equity Analysis*  _(generated ${now})_

*💰 Live Quote*
  • Price: *$${q.price || "n/a"}*
  • Source: Yahoo Finance

*📉 Technical View*  _(computed from daily OHLC)_
  • Trend: *${tech.trend || "n/a"}*  (price $${tech.price} vs SMA20 $${tech.SMA20} / SMA50 $${tech.SMA50})
  • Support $${tech.support} / Resistance $${tech.resistance}
  • 52-week position: ${tech.pct_in_52w_range} of $${tech.week52_low}–$${tech.week52_high}
  • Volume: ${tech.momentum} (${tech.volume_vs_30d_avg} of 30-day avg)
  • Source: Yahoo Finance chart API (6mo, 1d)

*📈 Fundamental View*
  • Revenue (ttm): ${m["Revenue (ttm)"] || "n/a"}  |  Qtrly Rev Growth: ${m["Quarterly Revenue Growth (yoy)"] || "n/a"} YoY
  • Diluted EPS (ttm): ${m["Diluted EPS (ttm)"] || "n/a"}  |  Qtrly Earnings Growth: ${m["Quarterly Earnings Growth (yoy)"] || "n/a"} YoY
  • Profit Margin: ${m["Profit Margin"] || "n/a"}  |  ROE: ${m["Return on Equity (ttm)"] || "n/a"}
  • Valuation: Trailing P/E ${m["Trailing P/E"] || "n/a"} / Forward P/E ${m["Forward P/E"] || "n/a"}
  • Analyst Rating: *${a["Analysts"] || "n/a"}*  |  Price Target: ${a["Price Target"] || "n/a"}  |  Beta: ${a["Beta"] || "n/a"}
  • Sources: Yahoo Finance (key-statistics), stockanalysis.com

*🏛️ Market Intel (Positioning)*
  • Institutional Ownership: ${ix["Owned by Institutions (%)"] || "n/a"}  |  Insider: ${ix["Owned by Insiders (%)"] || "n/a"}
  • Short % of Float: ${ix["Short % of Float"] || "n/a"}  (days to cover: ${ix["Short Ratio (days to cover)"] || "n/a"})
  • Short Interest: ${ix["Short Interest"] || "n/a"} (prev month: ${ix["Short Previous Month"] || "n/a"})
  • Next Earnings Date: ${ix["Earnings Date"] || "n/a"}
  • Source: stockanalysis.com (statistics)

*⚖️ Peer Comparison*
${fmtPeers(peers.peers, TICKER)}
  • Source: stockanalysis.com (per-ticker overview)

*📰 Recent Headlines*
${fmtNews(q.news)}
${newsNotes ? "\n*🔎 Web Research & Sentiment*\n" + newsNotes + "\n" : ""}

*🔗 Data Sources*
  • Yahoo Finance — quote, OHLC chart API, key-statistics
  • stockanalysis.com — analyst rating/target, ownership, short interest, peers, news
  • Retrieved live via Playwright (${HEADLESS ? "headless" : "headed"} browser) at ${now}

_— Auto-generated by the AI Equity Analyst harness. Figures are tool-retrieved, not estimated._`;

  if (PRINT_ONLY) {
    console.log("\n" + report);
    return;
  }

  // Write to a temp file and hand to gchat-notifier (handles long text safely)
  const tmp = path.join(os.tmpdir(), `equity_report_${TICKER}_${Date.now()}.txt`);
  fs.writeFileSync(tmp, report, "utf8");
  const notifyArgs = [path.join(SKILLS, "gchat-notifier", "notify.py"), "--message-file", tmp];
  if (DRY) notifyArgs.push("--dry-run");

  console.log("\n=== Sending report to Google Chat ===");
  execFileSync("python3", notifyArgs, { stdio: "inherit" });
  fs.unlinkSync(tmp);
})().catch((e) => {
  console.error("run-analysis ERROR:", e.message);
  process.exit(1);
});
