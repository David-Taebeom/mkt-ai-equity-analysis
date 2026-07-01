---
name: browser-automation
description: Drives a real browser (Playwright) to Yahoo Finance to pull STRUCTURED live data for a ticker — current price, and latest news headlines. Runs HEADED (visible) by default so the work is visible during a demo; auto-falls back to headless without a display.
metadata:
  requires:
    bins:
      - node
    npm:
      - playwright
---

# Browser Automation (Eyes on the Web — structured data)

Use this skill to fetch fast, structured live data with a real browser. We
deliberately do NOT screenshot the chart for vision interpretation (too slow and
non-deterministic) — instead we read the values the page already exposes.

## Prerequisite (one-time)
```bash
cd ~/mkt-agent-immersion/harness-agent
npm install
npx playwright install chromium   # if the browser binary is missing
```

## Usage
```bash
# HEADED (visible) — great for live demos (default)
node .agents/skills/browser-automation/quote.js --ticker NVDA

# HEADLESS + more headlines
node .agents/skills/browser-automation/quote.js --ticker NVDA --headless --news 5
```

## Output
Prints a JSON line: `{ "ticker", "price", "source", "news": [{title, publisher}] }`.

## Notes
- HEADED by default with a slight `slowMo` so the audience sees it navigate.
- Use this for the live price + news; use `stock-analyzer` for computed technicals
  and `earnings-analyzer` for fundamentals + analyst targets.
