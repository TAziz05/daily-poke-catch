#!/usr/bin/env python3
"""Add a line to the next update's notes in build/versions.json.

The version number only moves when something reaches main: every release to main (the nightly
midnight merge, or a direct push to main) is one update. Changes pushed to the midnight branch
before that release all join the same pending entry, and the release's size is its biggest change:
  --small     +0.01  small fixes and tweaks
  --large     +0.10  larger changes like new rewards or content (the default)
  --gameplay  +1.00  gameplay changes like new collections or modes

  python3 build/version-note.py [--small|--large|--gameplay] "What changed"
  python3 build/version-note.py --collapse         merge every entry newer than main into one
"""
import json, subprocess, sys, datetime, math, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "versions.json")
raw = open(R).read()
pretty = "\n [" in raw            # Drop-In keeps one entry per line; Poké keeps the file on one line
V = json.loads(raw)
subprocess.run(["git", "fetch", "-q", "origin", "+refs/heads/main:refs/remotes/origin/main"], check=False)
main = json.loads(subprocess.run(["git", "show", "origin/main:build/versions.json"], capture_output=True, text=True, check=True).stdout)
last_main = main[-1][0]
num = lambda v: float(v.lstrip("v"))
m = num(last_main)
STEP = {"--small": lambda: m + 0.01, "--large": lambda: math.floor(round(m * 10, 6)) / 10 + 0.1, "--gameplay": lambda: math.floor(m) + 1.0}
args = sys.argv[1:]
size = next((a for a in args if a in STEP), "--large")
args = [a for a in args if a not in STEP]
et = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-5)))   # Eastern standard time
date = et.strftime("%b %-d, %Y") if pretty else et.strftime("%Y-%m-%d")
idx = max(i for i, e in enumerate(V) if e[0] == last_main) if any(e[0] == last_main for e in V) else len(V) - 1
pending = V[idx + 1:]
# the pending update keeps the biggest step any of its changes needed
cur = max(num(e[0]) for e in pending) if pending else 0
want = STEP[size]() if args and args[0] != "--collapse" else 0
nxt = "v%.2f" % max(cur, want)
if pending:
    note = ". ".join(e[2].rstrip(". ") for e in pending)
    V = V[:idx + 1] + [[nxt, date, note]]
if args and args[0] != "--collapse":
    add = " ".join(args).rstrip(". ")
    if len(V) > idx + 1:
        V[-1] = [nxt, date, V[-1][2].rstrip(". ") + ". " + add]
    else:
        V.append([nxt, date, add])
out = json.dumps(V, indent=1, ensure_ascii=False) if pretty else json.dumps(V, ensure_ascii=False)
open(R, "w").write(out + "\n")
print(V[-1][0], V[-1][1], "|", V[-1][2][:140] + ("…" if len(V[-1][2]) > 140 else ""))
