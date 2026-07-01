# 🎬 Demo Guide: "Harness Before & After" (Harness-Agent side)

> This directory is the **WITH-HARNESS** environment for the A/B comparison demo.
> The "without harness" side is just a plain Antigravity CLI run in any empty folder —
> no setup needed. This guide focuses on showcasing THIS environment's advantages.

**Common task (use the IDENTICAL prompt on both sides):**
```
Analyze NVDA's stock chart and latest earnings, and tell me if the
earnings support the bullish trend.
```

---

## Setup before the room
- Open a terminal split view. LEFT = empty folder (vanilla). RIGHT = this folder.
- `cd ~/mkt-agent-immersion/harness-agent`

---

## Round 1 — Vanilla CLI (run in an EMPTY folder) ~5 min
Run the common prompt in a blank directory. Let the audience FEEL the pain:
- ❓ It asks back: "Which timeframe? Which quarter? What tone?"
- 📉 No live tools → it guesses from old training memory.
- 🎲 Free-form prose; format changes every time.
- ⚠️ Risk of invented numbers + generic disclaimers.
- 🔁 Not reproducible.

Message: "A smart AI with no context or tools = a new hire on day one."

---

## Round 2 — This Harness environment ~6 min

### Step A — Show the "onboarding papers" (~1 min)
- `cat CONTEXT.md`  -> investment philosophy + default ticker (NVDA)
- `cat AGENTS.md`   -> house rules: no guessing, fixed table format, no empty disclaimers
- `ls .agents/skills` -> browser-automation, stock-analyzer, earnings-analyzer, market-intel, peer-comparison, gchat-notifier

### Step B — Same prompt, dramatic difference (~3 min)
Run the IDENTICAL common prompt. Narrate what happens (these are REAL tools, not mocks):
1. No clarifying questions — it already read CONTEXT.md. (Agent + /goal)
2. `browser-automation` -> REAL Chromium opens Yahoo Finance, reads LIVE price + ticker news. (Skill)
3. `stock-analyzer` -> deterministic technicals (SMA/trend/support) from real OHLC in ~1-2s. (Skill)
4. `earnings-analyzer` -> REAL fundamentals + analyst rating/price target. (Skill)
5. `market-intel` -> institutional/insider ownership, short interest, next earnings date. (Skill)
6. `peer-comparison` -> valuation/growth vs sector peers. (Skill)
7. Cross-checks ALL views and outputs the FIXED table format. (AGENTS.md)

**Manual fallback (run these directly if driving the agent live is risky):**
```bash
# HEADED browser so the audience watches it work
node .agents/skills/browser-automation/quote.js --ticker NVDA
node .agents/skills/stock-analyzer/analyze.js --ticker NVDA
node .agents/skills/earnings-analyzer/earnings.js --ticker NVDA
node .agents/skills/market-intel/intel.js --ticker NVDA
node .agents/skills/peer-comparison/peers.js --ticker NVDA
```

### Step C — Always-on (~2 min)
```
Run this every morning. If BOTH chart and earnings are strongly bullish,
post a Google Chat alert to the "MKT Agent Demo" space.
```
- Mention `--dangerously-skip-permission` = "handing it the company credit card."
- Show the detailed, source-cited report being posted to Google Chat.
- Open `.progress/demo-session.md` = the AI's automatic worklog.

**One-step orchestration (runs all 5 skills -> builds a detailed report -> posts to Chat):**
```bash
node run-analysis.js --ticker NVDA            # headed (visible) browsers, then sends
node run-analysis.js --ticker NVDA --print    # preview the report only (no send)
node run-analysis.js --ticker NVDA --dry-run  # validate the send without posting
```

> **Live tip:** use `--print` to preview the exact report, then drop the flag to post it.

---

## Closing comparison table (put on screen) ~2 min

| Dimension        | ❌ No Harness (Vanilla)      | ✅ With Harness                    |
|------------------|------------------------------|------------------------------------|
| Context          | Asks back every time         | Auto-loaded (CONTEXT.md)           |
| Data             | Guesses from old memory      | Live capture + analysis (Skills)   |
| Output format    | Inconsistent prose           | Always same table (AGENTS.md)      |
| Reliability      | Hallucination risk           | Evidence-based, no guessing        |
| Reproducibility  | One-off, unstable            | Same quality for anyone            |
| Automation       | Not possible                 | Always-on capable                  |
| Analogy          | Brilliant wandering freelancer | Onboarded in-house analyst       |

**Punch line:** "Same AI. Same question. The only difference is the Harness."

---

## Tool prerequisites (one-time setup before the demo)
```bash
cd ~/mkt-agent-immersion/harness-agent
npm install                                  # installs Playwright (browser + scraping)
npx playwright install chromium              # if the browser binary is missing
# (no vision/LLM deps needed — technicals are computed deterministically)
```
Verify everything works end-to-end (HEADED / visible browsers — the demo default):
```bash
node .agents/skills/browser-automation/quote.js --ticker NVDA
node .agents/skills/stock-analyzer/analyze.js --ticker NVDA --headed
node .agents/skills/earnings-analyzer/earnings.js --ticker NVDA --headed
node .agents/skills/market-intel/intel.js --ticker NVDA --headed
node .agents/skills/peer-comparison/peers.js --ticker NVDA --headed
# Or one-step (HEADED by default):  node run-analysis.js --ticker NVDA --print
```

## Quick commands cheat-sheet
```bash
cd ~/mkt-agent-immersion/harness-agent
cat CONTEXT.md
cat AGENTS.md
ls .agents/skills
# (then drive the agent with the common prompt via agy)
```

## Google Chat alert prerequisites
The gchat-notifier skill uses the `gws` CLI. Before the demo, ensure:
```bash
gws --version                      # confirm gws is installed
gws auth login --services chat     # grant Google Chat scopes (one-time)
```
If you see `403 insufficient authentication scopes`, re-run the `auth login`
above to add Chat permissions. The target is fixed to the **"MKT Agent Demo"**
space (`spaces/AAQA1RwEHSQ`) inside the skill.

> You must be a member of the "MKT Agent Demo" space for the post to succeed.
> Join it beforehand: https://chat.google.com/room/AAQA1RwEHSQ
