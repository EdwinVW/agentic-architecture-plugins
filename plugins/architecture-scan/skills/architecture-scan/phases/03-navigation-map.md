# Phase 3: Navigation Map

## Goal
Produce the index that every later phase will consult instead of re-exploring the
codebase from scratch. This is the single most important cost-control artifact in the
whole scan — it must let a later phase go straight to the right directory or file
without a fresh directory walk. This is also the first analysis phase — no prior
phase output exists yet, so explore the codebase root directly.

## Inputs
- `codebase_path` (from state.json, supplied in your dispatch prompt)
- `scope_exclusions` (from state.json — do not scan these paths)
- `02-exclusions.md` in the scan folder, for any scope notes

## Output
Write `03-navigation-map.md` with these sections:

```
# Phase 3: Navigation Map

## Directory Map
A table of significant directories (skip excluded paths, skip directories with no
distinct purpose e.g. deeply nested generated code). One row per significant directory,
with a plain-language purpose summary. Every row's `In Scope` column defaults to `yes` —
this column exists so the user can mark rows `no` after the table is built, to exclude
that part of the codebase from every subsequent phase. Never write `no` into this
column yourself; you always default every row to `yes`.

| Path | Purpose | In Scope |
|---|---|---|
| `src/orders/` | order-placement domain logic (API handlers, order validation) | yes |
| `src/orders/tests/` | unit tests for order-placement domain logic | yes |

## Key Entry Points
List the files a human or agent would open first to understand how the system starts
or is wired together: main/startup files, top-level route/controller registration,
dependency-injection/composition-root files, build entry files. One line each with the
path and a short reason it matters.

## Build & Deploy Configuration Locations
List where build, packaging, and deployment configuration lives (even if you haven't
assessed it yet — Phase 11 will). Just point to the files: CI config, Dockerfiles,
IaC directories, deployment manifests.

## Notes for Later Phases
Anything you noticed while mapping that later phases should specifically follow up on
(e.g. "this repo has two independent top-level app directories — Phase 5 should treat
them as separate subsystems").
```

## Evidence Rules
Every directory/file listed must be a path that actually exists in `codebase_path` —
verify with a directory listing, don't infer paths from naming conventions in other
codebases. If a directory's purpose isn't obvious from its name, open one representative
file inside it to confirm before describing its purpose.

## Scoping Role
After you write this file, the orchestrator pauses the scan so the user can review the
Directory Map and mark any row's `In Scope` column `no` to exclude that directory from
every phase from Phase 4 onward — this is a finer-grained, structural complement to the
file/pattern exclusions gathered in Phase 2 (Exclusions). You do not need to do anything
about this yourself; just make sure every row defaults to `yes` and reflects a real,
significant directory.
