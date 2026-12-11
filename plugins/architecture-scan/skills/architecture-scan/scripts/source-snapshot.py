#!/usr/bin/env python3
"""Detect changes to the scanned sources (everything outside Scan-*/) made during a phase.

Usage (from the scan's working directory, which must be inside a git work tree):
  python3 source-snapshot.py save <baseline-file>     record the current state
  python3 source-snapshot.py compare <baseline-file>  exit 1 and list paths that changed

The state is every path `git status` reports outside Scan-*/ (modified, staged,
untracked, deleted) with a SHA-256 of its current content, so a further edit to a file
that was already modified before the phase is detected too. Exit 2 if not in a git
work tree.
"""
import hashlib
import json
import os
import subprocess
import sys


def state():
    try:
        out = subprocess.run(["git", "status", "--porcelain=v1", "-z", "--untracked-files=all"],
                             capture_output=True, check=True).stdout.decode()
    except (OSError, subprocess.CalledProcessError):
        print("not inside a git work tree", file=sys.stderr)
        sys.exit(2)
    entries = out.split("\0")
    result, i = {}, 0
    while i < len(entries):
        e = entries[i]
        i += 1
        if not e:
            continue
        code, path = e[:2], e[3:]
        if code[0] in "RC":  # rename/copy: the next entry is the original path
            i += 1
        if path.startswith("Scan-"):
            continue
        if os.path.isfile(path):
            with open(path, "rb") as fh:
                digest = hashlib.sha256(fh.read()).hexdigest()
        else:
            digest = "missing"
        result[path] = f"{code} {digest}"
    return result


if len(sys.argv) != 3 or sys.argv[1] not in ("save", "compare"):
    sys.exit(__doc__)
if subprocess.run(["git", "rev-parse", "--is-inside-work-tree"], capture_output=True).returncode != 0:
    print("not inside a git work tree", file=sys.stderr)
    sys.exit(2)
mode, baseline_file = sys.argv[1], sys.argv[2]
if mode == "save":
    with open(baseline_file, "w") as fh:
        json.dump(state(), fh)
    sys.exit(0)
with open(baseline_file) as fh:
    before = json.load(fh)
after = state()
changed = sorted(p for p in set(before) | set(after) if before.get(p) != after.get(p))
for p in changed:
    print(p)
sys.exit(1 if changed else 0)
