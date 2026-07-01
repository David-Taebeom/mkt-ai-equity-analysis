---
name: peer-comparison
description: Compares the subject ticker against its sector peers (market cap, P/E, revenue growth, analyst rating) by visiting each peer's stockanalysis.com overview. Peer sets are configurable.
metadata:
  requires:
    bins:
      - node
    npm:
      - playwright
---

# Peer Comparison

Use this to answer "is this expensive/cheap vs. its peers?" — valuation and growth
context the single-stock view can't provide.

## Peer sets
Defaults live in `../earnings-analyzer/sources.json` under `default_peers`
(e.g. NVDA -> AMD, AVGO, INTC). Override per run with `--peers`.

## Usage
```bash
node .agents/skills/peer-comparison/peers.js --ticker NVDA
node .agents/skills/peer-comparison/peers.js --ticker NVDA --peers AMD,AVGO,INTC --headed
```

## Output (real example)
```
### Peer Comparison
Ticker | Market Cap        | P/E     | Revenue (ttm)      | Rating
-------+-------------------+---------+--------------------+-----------
*NVDA  | 4.77T +34.8%      | 29.86   | 253.49B +70.7%     | Strong Buy
 AMD   | 911.38B +364.0%   | 179.90  | 37.45B +35.0%      | Strong Buy
 AVGO  | 1.78T +48.2%      | 61.99   | 75.47B +32.3%      | Strong Buy
 INTC  | 690.47B +662.1%   | n/a     | 53.76B +1.4%       | Hold
```

## Notes
- The subject company is marked with `*`.
- Edit `default_peers` in sources.json to add tickers/sectors.
