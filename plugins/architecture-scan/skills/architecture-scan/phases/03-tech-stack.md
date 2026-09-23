# Phase 3: Technology Stack

## Goal
Identify every language, runtime, framework, package manager, and major third-party
dependency in use in the codebase, broken out per subsystem if the repo contains more
than one deployable/runnable unit. This is the first analysis phase — no navigation
map exists yet, so explore the codebase root directly, but stay shallow: look at
manifest/config/lockfiles and top-level structure rather than reading full source
files.

## Inputs
- `codebase_path` (from state.json, supplied in your dispatch prompt)
- `scope_exclusions` (from state.json — do not scan these paths)
- `02-exclusions.md` in the scan folder, for any scope notes

## Output
Write `03-tech-stack.md` with these sections:

```
# Phase 3: Technology Stack

## Summary
<2-4 sentences: overall stack shape — single stack, polyglot, monorepo, etc.>

## Stack Inventory
| Category | Element | Version (if known) | Location where detected |
|---|---|---|---|
| Language | ... | ... | path/to/manifest |
| Framework | ... | ... | path/to/manifest |
| Package manager | ... | ... | path/to/lockfile |
| Runtime | ... | ... | path/to/config |

Repeat rows as needed. If the repo has multiple subsystems with different stacks, add
a `Subsystem` column and group rows by subsystem instead of one flat table.

## Notable Dependencies
List third-party dependencies that materially shape the architecture (web frameworks,
ORMs, message brokers, major SDKs) — not every line of every lockfile. One line each,
with the file where it's declared.

## Open Questions
Anything you could not determine (e.g. a runtime version pinned only implicitly) —
list explicitly rather than guessing silently.
```

## Evidence Rules
Every stack element must cite the manifest, config, or lockfile file path where it was
detected (e.g. `package.json`, `*.csproj`, `go.mod`, `requirements.txt` — whatever
applies to this codebase). Line numbers are not required for this phase since these are
typically whole-file declarations, but cite the file. Never assume a technology is in
use without a file that declares it.
