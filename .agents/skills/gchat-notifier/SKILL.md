---
name: gchat-notifier
description: Sends a message to the "MKT Agent Demo" Google Chat space using the gws CLI. This is the "Action" / always-on plugin that delivers alerts when a strong bullish signal is detected.
metadata:
  requires:
    bins:
      - gws
---

# Google Chat Notifier (Action Plugin)

> **PREREQUISITE:** The `gws` CLI must be installed and authenticated with Chat
> scopes: `gws auth login --services chat`. See `gws-shared` and `gws-chat` skills.

Use this skill as the FINAL action when BOTH the chart and earnings show a strong
bullish signal (per AGENTS.md rule 6). The target space is fixed.

## Target Space (fixed)
- **Name:** MKT Agent Demo
- **ID:** `spaces/AAQA1RwEHSQ`
- **URL:** https://chat.google.com/room/AAQA1RwEHSQ

## Usage
```bash
# Short message
python3 .agents/skills/gchat-notifier/notify.py --message "Your alert text"

# Long, multi-line report (recommended for the full analysis)
python3 .agents/skills/gchat-notifier/notify.py --message-file /path/to/report.txt
```

Tip: `run-analysis.js` (repo root) builds a detailed, source-cited report from all
5 data skills and calls this notifier automatically via `--message-file`.

## Manual equivalent (for reference / live demo)
```bash
gws chat spaces messages create \
  --params '{"parent": "spaces/AAQA1RwEHSQ"}' \
  --json '{"text": "📈 NVDA bullish convergence detected."}'
```

## Notes
- Append `--dry-run` to validate without actually sending (great for rehearsals).
- You must be a member of the "MKT Agent Demo" space for the post to succeed.
- Per gws security rules, confirm before sending in interactive mode; in autonomous
  (`--dangerously-skip-permission`) mode the agent sends directly.
