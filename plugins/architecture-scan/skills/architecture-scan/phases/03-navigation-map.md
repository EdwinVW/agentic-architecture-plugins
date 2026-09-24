# Phase 3: Navigation Map

## Goal
Produce the index that every later phase will consult instead of re-exploring the
codebase from scratch. This is the single most important cost-control artifact in the
whole scan — it must let a later phase go straight to the right directory or file
without a fresh directory walk. This is also the first analysis phase — no prior
phase output exists yet, so explore the codebase root directly.

## Inputs
- The current working directory (the scan's source root — it contains everything to
  be scanned, with no predetermined internal structure; this phase's job is to
  discover that structure)
- `02-exclusions.md` in the scan folder — do not scan any path matching a row marked
  `Exclude: yes` (this includes `.git` and every `Scan-*` folder, which are always
  excluded regardless of that file's contents)

## Step 1 — Exhaustive listing (do this before anything else)

Pattern-based exploration (globbing for `*.cs`, following `.sln` → `.csproj` →
`Program.cs`, etc.) is biased toward source code and will silently skip directories
that hold no code — deployment manifests, infra config, database init scripts, ops
scripts. Those directories matter just as much to the Directory Map as source
directories do, so they must not depend on being *found* by a code-oriented search.

Before building the Directory Map:

1. Run a non-recursive directory listing (e.g. `ls`, or `find <path> -maxdepth 1`) of
   the current working directory itself, and of every immediate subdirectory that
   itself contains further subdirectories (e.g. `src/`). Do not assume any
   predetermined structure (such as a fixed top-level "code" folder plus a "docs"
   folder) going in — this listing is how that structure gets discovered, whatever
   shape it turns out to have (a single source tree, several independent top-level
   folders, source and documentation interleaved, etc.).
2. Record every entry returned, excluding only entries matched by a row in
   `02-exclusions.md` marked `Exclude: yes` (including `.git` and every `Scan-*`
   folder).
3. Do this regardless of file type or extension — a directory containing only YAML,
   SQL, `.conf`, or shell/PowerShell scripts is just as significant as one containing
   `.cs` files, and must be recorded at this step. Do not filter by "looks like source
   code."
4. If a directory turns out to be empty or has no distinct purpose beyond being a
   mount point/placeholder, still record it — it gets a one-line note in the Directory
   Map (see Step 2), it does not get silently dropped.

## Step 2 — Directory Map

Write `03-navigation-map.md` with these sections:

```
# Phase 3: Navigation Map

## Directory Map
A table of significant directories (skip excluded paths). One row per significant
directory, with a plain-language purpose summary. Every row's `In Scope` column
defaults to `yes` — this column exists so the user can mark rows `no` after the table
is built, to exclude that part of the codebase from every subsequent phase. Never write
`no` into this column yourself; you always default every row to `yes`.

Every directory recorded in Step 1 must appear as a row here, UNLESS it is deeply
nested generated code (e.g. `bin/`, `obj/`, build output) — in which case note its
parent directory's row as covering it rather than adding a separate row, and say so in
one line. Do not drop a Step-1 directory from the table silently for any other reason.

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

## Step 3 — Self-check (do this before finishing)

Cross-check every entry recorded in Step 1 against the Directory Map you just wrote:
every non-excluded entry must either be its own row, or be explicitly covered by a
parent row per the generated-code exception in Step 2. If anything from Step 1 is
missing from the table, add it before finishing this phase.

This same rule applies to any claim of absence you write elsewhere in the file (e.g.
"no CI config found," "no deployment manifests found"). Before writing such a claim,
confirm it against your Step 1 listing — if a directory or file matching that claim
does exist in the listing, the claim is false; describe what you actually found
instead.

## Evidence Rules
Every directory/file listed must be a path that actually exists under the current
working directory — verify with a directory listing, don't infer paths from naming
conventions in other codebases. If a directory's purpose isn't obvious from its name,
open one representative file inside it to confirm before describing its purpose.

## Scoping Role
After you write this file, the orchestrator pauses the scan so the user can review the
Directory Map — either by editing the `In Scope` column directly, or by describing
issues in words for you to address on a re-dispatch — before Phase 4 starts. Marking a
row `In Scope: no` excludes that directory from every phase from Phase 4 onward — this
is a finer-grained, structural complement to the file/pattern exclusions gathered in
Phase 2 (Exclusions). If you are re-dispatched for this phase with prior output and
feedback to address, see the "Revision" mode described in your agent definition.
Otherwise, just make sure every row defaults to `yes` and reflects a real, significant
directory.
