---
name: market-intel
description: Pulls positioning & sentiment signals not visible on a chart — institutional/insider ownership %, short interest & days-to-cover, next earnings date, shares outstanding/float — from stockanalysis.com via a real browser.
metadata:
  requires:
    bins:
      - node
    npm:
      - playwright
---

# Market Intel (Positioning & Sentiment)

Use this to add context a chart can't show: who owns the stock, how crowded the
short side is, and when the next earnings catalyst lands.

## Usage
```bash
node .agents/skills/market-intel/intel.js --ticker NVDA
node .agents/skills/market-intel/intel.js --ticker NVDA --headed
```

## Output (real example)
```
### Market Intel (Positioning & Sentiment)
- Institutional Ownership: 69.11%
- Insider Ownership: 3.92%
- Short % of Float: 1.29% (days to cover: 1.72)
- Short Interest: 299.67M (prev: 284.72M)
- Earnings Date: May 20, 2026
- Shares Out / Float: 24.22B / 23.25B
```

## How to read it
- High institutional ownership = "smart money" conviction.
- Rising short interest = growing bearish bets (squeeze risk if days-to-cover high).
- Earnings date = the next volatility catalyst to plan around.
