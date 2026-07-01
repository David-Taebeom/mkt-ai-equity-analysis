# MKT AI Equity Analysis Demo

This repository serves as a demonstration of an AI Equity Analyst Harness. It highlights the difference between a generic AI assistant (without harness) and an AI assistant equipped with context, rules, and external tools (with harness).

## Overview

The harness provides the AI agent with:
1.  **Context (`CONTEXT.md`)**: Investment philosophy, coverage universe, and what a "done" analysis looks like.
2.  **Rules (`AGENTS.md`)**: Behavioral constraints, mandatory output formats, and instructions on how to cross-check data and avoid hallucination.
3.  **Skills (`.agents/skills/`)**: A set of executable scripts that fetch real-time data, bypassing the AI's internal training data limitations.
    *   `browser-automation`: Scrapes live quotes and news.
    *   `earnings-analyzer`: Fetches fundamental metrics.
    *   `market-intel`: Gathers positioning and sentiment data.
    *   `peer-comparison`: Compares the target company with sector peers.
    *   `stock-analyzer`: Computes deterministic technical analysis.
    *   `gchat-notifier`: Posts the final formatted report to a Google Chat space.

## Running the Demo

For detailed instructions on running the demo comparing a vanilla AI run versus a harnessed run, refer to `DEMO_GUIDE.md`.

### Prerequisites

```bash
npm install
npx playwright install chromium
```

### Full Analysis Run

You can orchestrate the full analysis pipeline, which runs all skills and posts the report to Google Chat:

```bash
# Run with visible browsers and send to Chat
node run-analysis.js --ticker NVDA

# Run headlessly and preview report only (no send)
node run-analysis.js --ticker NVDA --headless --print
```
