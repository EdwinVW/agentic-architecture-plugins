#!/usr/bin/env python3
"""PreToolUse guard: the scan-phase subagent may only write inside <cwd>/Scan-*/.

Claude Code ignores `hooks:` in plugin subagent frontmatter, so this plugin-level hook
fires for every Write/Edit while the plugin is enabled. It does nothing for the main
session or other agents (no `agent_type` ending in "scan-phase"). For scan-phase it
blocks (exit 2) any path outside a Scan-* folder of the session's working directory,
and state.json, which only the orchestrator writes. Symlinks and ".." are resolved
first. If the input cannot be read for scan-phase, the call is blocked.
"""
import json
import os
import sys

raw = sys.stdin.read()


def block(reason):
    print(f"architecture-scan guard: {reason}", file=sys.stderr)
    sys.exit(2)


try:
    data = json.loads(raw)
except ValueError:
    # cannot tell who is calling: block only if it looks like scan-phase
    if "scan-phase" in raw:
        block("unreadable hook input for scan-phase; write refused")
    sys.exit(0)

if not str(data.get("agent_type") or "").endswith("scan-phase"):
    sys.exit(0)

tool_input = data.get("tool_input") or {}
target = tool_input.get("file_path") or tool_input.get("notebook_path")
cwd = data.get("cwd")
if not target or not cwd:
    block("missing file path or working directory; write refused")

root = os.path.realpath(cwd)
path = os.path.realpath(os.path.join(root, target))
rel = os.path.relpath(path, root)
parts = rel.split(os.sep)
if rel.startswith("..") or os.path.isabs(rel) or len(parts) < 2 or not parts[0].startswith("Scan-"):
    block(f"scan-phase may only write inside {root}/Scan-*/, not {path}")
if parts[-1] == "state.json":
    block("state.json is managed by the orchestrator only")
sys.exit(0)
