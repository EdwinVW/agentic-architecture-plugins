# Phase 2: Exclusions

## Goal
Determine which parts of the source root should be left out of every later phase,
before any content-level scanning happens. This phase looks only at directory and file
*names* — never file contents — and produces a reasoned exclusion list the user can
review and adjust before Phase 3 builds the navigation map. This is the first phase
that touches the codebase at all, so no prior phase output exists yet.

## Inputs
- The current working directory (the scan's source root)

## Step 1 — Filenames-only listing (do not read file contents)

1. Enumerate every file and directory under the current working directory with a
   recursive glob (e.g. `**/*`). Do not open, read, or grep the contents of any file in
   this phase — only names and paths matter here.
2. While enumerating, do not descend into `.git` or any `Scan-*` folder — these are
   always excluded (see Step 3), so walking their contents would only waste tokens.
3. From the resulting list, note every directory name, file extension, and naming
   pattern that looks structurally significant: dependency/vendor folders, build output
   folders, generated-file suffixes, and anything else repeated often enough to matter.

## Step 2 — Judge each candidate

Examine the list from Step 1 and decide, for each notable name or pattern, whether it
should be excluded from every later phase. Make an actual judgment per row — do not
default every row to the same answer:

- A `vendor/` folder that appears to contain only third-party dependency code →
  exclude (`yes`).
- A folder whose name suggests third-party code but whose contents (by name alone —
  e.g. filenames matching the project's own naming conventions) suggest first-party
  code → do not exclude (`no`), and say so in the rationale.
- Standard dependency/build/output folders when present (`node_modules`, `vendor`,
  `bin`, `obj`, `target`, `venv`, `.venv`, `dist`, `build`, and similar) → exclude.
- Generated-code patterns inferable from naming alone (e.g. `*.generated.*`,
  `*_pb2.py`) → exclude.
- Anything you're unsure about from names alone → do not exclude; say in the rationale
  that content-level phases should make the call instead.

## Step 3 — Output

Write `02-exclusions.md`:

```
# Phase 2: Exclusions

## Exclusions
One row per candidate exclusion (a glob pattern, e.g. `node_modules/**`, `**/*.generated.*`).

| Exclusion | Rationale | Exclude (yes\|no) |
|---|---|---|
| `.git/**` | version-control internals, never source material | yes |
| `Scan-*/**` | this scan's own prior/current output, never scanned as source | yes |
| `node_modules/**` | third-party JS dependencies, vendored | yes |

## Notes
Anything relevant to how this list was derived, including candidates you deliberately
did not exclude and why.
```

`.git/**` and `Scan-*/**` must always appear as rows with `Exclude` set to `yes` — but
note in this file's Notes section that these two are always excluded from every later
phase regardless of what this table says; that invariant is enforced by the
`scan-phase` agent itself, not by the table's contents, so the user reviewing this file
cannot accidentally re-include the scan's own output or VCS internals.

## Evidence Rules
Every row must be backed by something actually observed in Step 1's listing — do not
invent a candidate that doesn't appear in the codebase. Do not read file contents at
any point in this phase; if you cannot judge a candidate from its name/path alone,
mark it `no` and defer the call to later phases (see Step 2).

## Scoping Role
After you write this file, the orchestrator pauses the scan so the user can review the
Exclusions table — either by editing the `Exclude` column directly, or by describing
issues in words for you to address on a re-dispatch — before Phase 3 starts. If you are
re-dispatched for this phase with prior output and feedback to address, see the
"Revision" mode described in your agent definition. Otherwise, just make sure every row
reflects a real candidate you found in Step 1 and a genuine judgment call, not a
rubber-stamped default.
