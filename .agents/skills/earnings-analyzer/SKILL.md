---
name: earnings-analyzer
description: Retrieves REAL fundamental metrics (revenue growth, EPS, margins, P/E, ROE) by navigating curated public sources (Yahoo Finance, stockanalysis.com, SEC EDGAR) with Playwright, then structures them for fundamental analysis.
metadata:
  requires:
    bins:
      - node
    npm:
      - playwright
---

# Earnings Analyzer (Fundamental View — real data)

Use this skill to pull the latest real fundamentals and judge company health, then
cross-check against the chart trend to form a verdict.

## Curated sources
Public sources are stored in `sources.json` (Yahoo Finance key-statistics/financials/
analysis, stockanalysis.com, macrotrends, SEC EDGAR). The skill resolves `{TICKER}`
and visits the page to extract live figures — no hardcoded/mock numbers.

## Usage
```bash
node .agents/skills/earnings-analyzer/earnings.js --ticker NVDA
node .agents/skills/earnings-analyzer/earnings.js --ticker NVDA --headed   # visible browser
```

## Output (real example shape)
```json
{
  "ticker": "NVDA",
  "metrics": {
    "Revenue (ttm)": "253.49B",
    "Quarterly Revenue Growth (yoy)": "85.20%",
    "Diluted EPS (ttm)": "6.53",
    "Quarterly Earnings Growth (yoy)": "210.60%",
    "Profit Margin": "62.97%",
    "Trailing P/E": "37.05"
  },
  "analyst": {
    "Analysts": "Strong Buy",
    "Price Target": "298.93 (+51.4%)",
    "Beta": "2.20",
    "52-Week Range": "151.49 - 236.54"
  }
}
```
Fundamentals come from Yahoo key-statistics; analyst rating + price target come
from stockanalysis.com (both via the real browser session).

## Notes
- Edit `sources.json` to add/prioritize sources or metrics.
- If Yahoo's layout changes, fall back to the `secondary` sources (stockanalysis.com
  is markup-stable and easy to parse).
