---
name: stock-analyzer
description: Computes deterministic technical analysis from real OHLC time series (Yahoo chart API) — moving averages, trend, 52-week position, volume vs average, and support/resistance. Fast (~1-2s) and reproducible; no vision/screenshot needed.
metadata:
  requires:
    bins:
      - node
    npm:
      - playwright
---

# Stock Chart Analyzer (Technical View — deterministic)

Use this skill for the technical read. It fetches the real daily OHLC series and
COMPUTES the technicals — far faster and more reproducible than screenshot+vision.

## Usage
```bash
node .agents/skills/stock-analyzer/analyze.js --ticker NVDA
node .agents/skills/stock-analyzer/analyze.js --ticker NVDA --range 1y
```

## Output (real example)
```
### Technical View (Chart)
- Ticker: NVDA
- Trend: Bearish (price 197.29 vs SMA20 205.6 / SMA50 209.93)
- Key Levels: Support $192.53 / Resistance $222.82
- 52w Position: 53.85% of $151.49–$236.54
- Momentum: Normal volume (0.81x of 30d avg)
```
Also emits a JSON line with all fields for the agent to consume.

## What it computes
- SMA20 / SMA50 / SMA200, trend classification (price vs MAs)
- 52-week high/low and % position within the range
- Recent support/resistance (20-day min/max)
- Volume vs. 30-day average (momentum proxy)

## Notes
- Deterministic: same inputs -> same output (no LLM variance).
- Combine with `earnings-analyzer` (fundamentals + analyst targets) for the verdict.
