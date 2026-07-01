#!/usr/bin/env python3
"""
Google Chat Notifier (Action Plugin)
Sends a message to the fixed demo Space via the `gws` CLI.

Target Space:
  "MKT Agent Demo"  ->  spaces/AAQA1RwEHSQ

Usage:
  python3 notify.py --message "alert text"
  python3 notify.py --message "alert text" --dry-run   # validate only
"""
import argparse, json, subprocess, sys

# Fixed target: the "MKT Agent Demo" space
# https://chat.google.com/room/AAQA1RwEHSQ
SPACE = "spaces/AAQA1RwEHSQ"
SPACE_LABEL = "MKT Agent Demo"


def run(cmd):
    print(f"  $ {' '.join(cmd)}")
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        print(res.stderr.strip(), file=sys.stderr)
        return None
    return res.stdout.strip()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--message", help="message text")
    ap.add_argument("--message-file", help="read message text from a file (for long reports)")
    ap.add_argument("--dry-run", action="store_true",
                    help="validate the gws call without actually sending")
    args = ap.parse_args()

    if args.message_file:
        with open(args.message_file, encoding="utf-8") as f:
            args.message = f.read()
    if not args.message:
        print("Error: provide --message or --message-file", file=sys.stderr)
        sys.exit(2)

    print(f"💬 [ACTION] Posting to Google Chat space '{SPACE_LABEL}' ({SPACE}) ...")

    send_cmd = ["gws", "chat", "spaces", "messages", "create",
                "--params", json.dumps({"parent": SPACE}),
                "--json", json.dumps({"text": args.message})]
    if args.dry_run:
        send_cmd.append("--dry-run")

    out = run(send_cmd)
    if out is None:
        print("❌ Failed to send. Run `gws auth login --services chat` and ensure "
              "you are a member of the space.", file=sys.stderr)
        sys.exit(1)

    if args.dry_run:
        print("✅ [dry-run] messages.create validated.")
        print(f"   Would deliver to '{SPACE_LABEL}':\n   \"{args.message}\"")
        return

    print("-" * 44)
    print(args.message)
    print("-" * 44)
    print(f"✅ Delivered to Google Chat space '{SPACE_LABEL}'.")


if __name__ == "__main__":
    main()
