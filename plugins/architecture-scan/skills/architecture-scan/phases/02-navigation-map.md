# Phase 2: Navigation Map

## Goal
Produce the index that every later phase will consult instead of re-exploring the
codebase from scratch. This is the single most important cost-control artifact in the
whole scan — it must let a later phase go straight to the right directory or file
without a fresh directory walk, and it must tell every later phase exactly what it may
never read. This is the first phase that touches the codebase at all — no prior phase
output exists yet, so explore the codebase root directly.

The output file carries two scope artifacts that together form the scope contract for
every later phase:

- the **Directory Map** — what exists and where to look (with an `In Scope` column the
  user can use to drop directories from the scan); and
- the **Exclusions** list, directly below it — folders, file types, and file patterns
  that are not source material (binaries, libraries, archives, VCS internals, build
  output, etc.) and must never be read by any later phase.

## Inputs
- The current working directory (the scan's source root — it contains everything to
  be scanned, with no predetermined internal structure; this phase's job is to
  discover that structure)

## Step 1 — Exhaustive listing and exclusion detection (do this before anything else)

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
   folders, source and documentation interleaved, etc.). If you list with Glob, its
   results stop at 100 entries: list one directory level at a time (e.g. `src/*`,
   then `src/<dir>/*`) until no result is truncated, so no directory is missed.
2. Never descend into `.git` or any `Scan-*` folder — these are always excluded (see
   Step 3), so walking their contents would only waste tokens.
3. While listing, detect exclusion candidates: folders, file types, and file patterns
   that are not source material a later phase should analyze. Typical candidates
   (only record the ones actually present):
   - VCS and tool internals: `.git`, `.svn`, `.hg`, IDE state folders (`.idea`, `.vs`)
   - Third-party libraries and dependency folders: `node_modules`, `vendor`,
     `packages`, `bower_components`, `venv`, `.venv`, `__pycache__`, `.gradle`, and
     similar
   - Build output: `bin`, `obj`, `target`, `dist`, `build`, `out`, `.next`, coverage
     report output, and similar
   - Binaries and compiled artifacts: `*.dll`, `*.exe`, `*.so`, `*.dylib`, `*.jar`,
     `*.class`, `*.pyc`, `*.o`, `*.a`, `*.nupkg`, `*.whl`, and similar
   - Archives: `*.zip`, `*.tar`, `*.gz`, `*.tgz`, `*.7z`, `*.rar`, and similar
   - Minified, bundled, or generated code: `*.min.js`, `*.min.css`, `*.map`,
     `*.generated.*`, `*_pb2.py`, and similar
   - Media, fonts, and data dumps: video/audio files, font files, database
     backups/dumps (`*.bak`, `*.mdf`, `*.dump`), and similar
   Once you've decided a folder is an exclusion candidate you'll mark `Exclude: yes`
   (see Step 2), do not descend into it any further — record it and move on.
4. Record every other entry returned, regardless of file type or extension — a
   directory containing only YAML, SQL, `.conf`, or shell/PowerShell scripts is just as
   significant as one containing `.cs` files, and must be recorded at this step. Do not
   filter by "looks like source code."
5. If a directory turns out to be empty or has no distinct purpose beyond being a
   mount point/placeholder, still record it — it gets a one-line note in the Directory
   Map (see Step 3), it does not get silently dropped.

## Step 2 — Judge each exclusion candidate

Decide, for each candidate from Step 1, whether it should be excluded from every later
phase. Make an actual judgment per row — do not default every row to the same answer:

- A `vendor/` folder that appears to contain only third-party dependency code →
  exclude (`yes`).
- A folder whose name suggests third-party code but whose contents suggest first-party
  code (e.g. filenames matching the project's own naming conventions) → do not exclude
  (`no`), and say so in the rationale.
- Standard dependency, build-output, binary, and archive candidates from Step 1 →
  exclude (`yes`).
- Images: exclude UI/asset images (e.g. icons, sprites), but do not exclude images in a
  documentation folder — those may be architecture diagrams a later phase needs.
- Never exclude files later phases depend on, even when they sit next to excluded
  material: package manifests and lockfiles (Phase 3 Tech Stack and Phase 9 Security
  Posture need them), CI/CD config, Dockerfiles, IaC, database migration scripts, and
  documentation.
- Anything you're unsure about → do not exclude (`no`); say in the rationale that
  content-level phases should make the call instead.

You may open one representative *text* file inside a candidate folder if its name alone
isn't enough to judge it. Never open binaries, archives, or media files.

### Migration mode only (when the dispatch prompt says migration mode is enabled)

The migration phases (16–21) must specify and plan every deployable unit that will be
migrated, so in migration mode these judgments override the ones above:

- Never mark `Exclude: yes` on first-party code of any deployable unit, however
  secondary it looks — audit/logging services, notification/email services, scheduled
  jobs, simulators, and tools or test harnesses used by end-to-end tests all stay in.
- Never exclude generator inputs (`.proto`, OpenAPI/AsyncAPI specs, `.xsd`, `.avsc`,
  code-generation templates), even when the generated output they produce is excluded.
- Never exclude tests, test data, fixtures, or recorded payloads — Phase 18 uses them
  as the behavior baseline.

## Step 3 — Output

Write `02-navigation-map.md` with these sections:

```
# Phase 2: Navigation Map

## Directory Map
A table of significant directories. One row per significant directory, with a
plain-language purpose summary. Every row's `In Scope` column defaults to `yes` — this
column exists so the user can mark rows `no` after the table is built, to exclude that
part of the codebase from every subsequent phase. Never write `no` into this column
yourself; you always default every row to `yes`.

Every directory recorded in Step 1 must appear as a row here, UNLESS it is matched by
an Exclusions row marked `Exclude: yes` (see the next section) — excluded directories
are listed there, not here. Do not drop a Step-1 directory from the table silently for
any other reason.

| Path | Purpose | In Scope |
|---|---|---|
| `src/orders/` | order-placement domain logic (API handlers, order validation) | yes |
| `src/orders/tests/` | unit tests for order-placement domain logic | yes |

## Exclusions
One row per exclusion candidate from Step 1 — a glob pattern for a folder, file type,
or file pattern (e.g. `**/node_modules/**`, `**/*.zip`, `**/*.generated.*`). Every
later phase treats a row marked `yes` as off-limits: nothing matching it is ever read.

| Exclusion | Rationale | Exclude (yes\|no) |
|---|---|---|
| `.git/**` | version-control internals, never source material | yes |
| `Scan-*/**` | this scan's own prior/current output, never scanned as source | yes |
| `**/node_modules/**` | third-party JS dependencies | yes |
| `**/*.zip` | archives, not readable source material | yes |

## Key Entry Points
List the files a human or agent would open first to understand how the system starts
or is wired together: main/startup files, top-level route/controller registration,
dependency-injection/composition-root files, build entry files. One line each with the
path and a short reason it matters.

## Build & Deploy Configuration Locations
List where build, packaging, and deployment configuration lives (even if you haven't
assessed it yet — Phase 10 will). Just point to the files: CI config, Dockerfiles,
IaC directories, deployment manifests.

## Notes for Later Phases
Anything you noticed while mapping that later phases should specifically follow up on
(e.g. "this repo has two independent top-level app directories — Phase 4 should treat
them as separate subsystems"), including any exclusion candidates you deliberately
left at `no` and why.

Migration mode only: end this section with a `Migration scope` bullet listing every
deployable unit found (one line each: name and Directory Map path), and stating that
marking any of those rows `In Scope: no` removes that unit from what the migration
phases can specify and plan — every deployable unit that must be migrated has to stay
in scope.
```

`.git/**` and `Scan-*/**` must always appear as Exclusions rows with `Exclude` set to
`yes` — but note in the Notes for Later Phases section that these two are always
excluded from every later phase regardless of what the table says; that invariant is
enforced by the `scan-phase` agent itself, not by the table's contents, so the user
reviewing this file cannot accidentally re-include the scan's own output or VCS
internals.

## Step 4 — Self-check (do this before finishing)

1. Cross-check every entry recorded in Step 1 against what you just wrote: every entry
   must either be its own Directory Map row, or be matched by an Exclusions row marked
   `yes`. If anything from Step 1 is missing from both, add it before finishing this
   phase.
2. No Directory Map row may fall under a path matched by an Exclusions row marked
   `yes` — that would give later phases contradictory instructions. Resolve every such
   conflict (either the directory is excluded and has no row, or the exclusion is
   narrowed/marked `no` and the directory keeps its row).
3. Every Exclusions row marked `no` that names a folder must be covered by a Directory
   Map row, so later phases know it exists and what it's for.

This same rule applies to any claim of absence you write elsewhere in the file (e.g.
"no CI config found," "no deployment manifests found"). Before writing such a claim,
confirm it against your Step 1 listing — if a directory or file matching that claim
does exist in the listing, the claim is false; describe what you actually found
instead.

## Evidence Rules
Every directory/file listed must be a path that actually exists under the current
working directory — verify with a directory listing, don't infer paths from naming
conventions in other codebases. If a directory's purpose isn't obvious from its name,
open one representative file inside it to confirm before describing its purpose. Every
Exclusions row must be backed by something actually observed in Step 1's listing — do
not invent a candidate that doesn't appear in the codebase.

## Scoping Role
After you write this file, the orchestrator pauses the scan so the user can review both
the Directory Map and the Exclusions list — either by editing the `In Scope` and
`Exclude` columns directly, or by describing issues in words for you to address on a
re-dispatch — before Phase 3 starts. From Phase 3 onward, every phase honors both
strictly: nothing matching an Exclusions row marked `yes`, and nothing under a
Directory Map row marked `In Scope: no`, is ever read. The Exclusions list works at
folder/file-type/pattern granularity; the `In Scope` column is the structural,
directory-level complement to it. If you are re-dispatched for this phase with prior
output and feedback to address, see the "Revision" mode described in your agent
definition. Otherwise, just make sure every Directory Map row defaults to `yes` and
reflects a real, significant directory, and every Exclusions row reflects a real
candidate and a genuine judgment call, not a rubber-stamped default.
