# Phase 4: Navigation Map

## Goal
Produce the index that every later phase will consult instead of re-exploring the
codebase from scratch. This is the single most important cost-control artifact in the
whole scan — it must let a later phase go straight to the right directory or file
without a fresh directory walk.

## Inputs
- `codebase_path`, `scope_exclusions`
- `03-tech-stack.md`

## Output
Write `04-navigation-map.md` with these sections:

```
# Phase 4: Navigation Map

## Directory Map
A tree of significant directories (skip excluded paths, skip directories with no
distinct purpose e.g. deeply nested generated code). For each significant directory,
one line: purpose summary in plain language.

Example row format:
- `src/orders/` — order-placement domain logic (API handlers, order validation)
- `src/orders/tests/` — unit tests for order-placement domain logic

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
