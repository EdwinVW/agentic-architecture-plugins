# Phase 21: Agent Work Packages and Traceability Index (migration mode only)

## Goal
Turn the migration strategy into self-contained work packages that a coding agent can execute one at a time in the target repository, and produce `migration-index.json`, the traceability index that maps every requirement to its source code, contracts, tests, migration unit, and work package so progress and parity coverage can be measured. Also provide a ready-to-copy `AGENTS.md`/`CLAUDE.md` section for the target repository.

A work package must be executable without the agent reading this scan in full: it lists exactly which source files to read, which requirement and contract IDs to satisfy, which tests prove parity, the target conventions, the explicit non-goals, and the definition of done.

Do not open the codebase or documentation directly — every claim in your output must trace back to something a prior phase file already stated and cited. If you need information no prior phase captured, record it as a limitation rather than reading the code yourself.

This phase only runs when the orchestrator has enabled migration mode.

## Inputs
- `01-goals.md` (its `## Migration target` section)
- `16-functional-spec.md`, `16-functional-spec.json`
- `17-contracts.md`, `17-contracts.json`
- `18-behavior-baseline.md`, `18-behavior-baseline.json`
- `19-platform-inventory.md`
- `20-migration-strategy.md`
- The migration traceability reference (absolute path given in the dispatch prompt) — ID formats, vocabularies, and the `migration-index.json` schema

## Method
1. For each migration unit in `20-migration-strategy.md`, in wave order, create one or more `WP-NN` packages. Keep each package small enough for one agent run: as a guideline at most ~15 requirements, one coherent capability or contract group, and one unit. Split larger units by domain/FR group or by contract group; never split one contract across packages.
2. If the strategy requires shared groundwork (target repository skeleton, parity/contract-test harness that runs `ACC-*`/`CAP-*` tests against both implementations, message-compatibility helpers, configuration loading), make each its own package that the others depend on, placed first.
3. Assign every `FR-*`/`NFR-*` with a disposition other than `drop` to exactly one package, and every `CT-*` to at least one package (the one that implements the producer/server side owns it; consumers list it as a dependency). Requirements with disposition `drop` are listed only as non-goals of the package for their unit.
4. Derive each package's source-file reading list from the `source_refs` of its requirements and contracts (deduplicated, grouped by file), plus the `CFG-*`/`EXT-*`/`MAP-*` rows of `19-platform-inventory.md` that apply. Never put a line that holds a secret value in a reading list — name the configuration key (`CFG-*`) instead.
5. Derive the parity evidence from `18-behavior-baseline`: `TS-*` to port, `CHR-*` to write first (characterize, then implement), `ACC-*` to pass, `CAP-*` recordings that must exist before the package starts. Require only the captures and characterizations that `20-migration-strategy.md` schedules at or before the package's wave; list later ones as "used later, not required for this package's done". A `CHR-*` that cannot run against the original (e.g. a hard-wired clock) or that pins behavior whose disposition changes it (`fix-in-target`, `fix-before-migration`) is exempt from "first green on the original" — say how its parity is shown instead.
6. Carry over every `OQ-*` whose `blocks` include a requirement, contract, or test of the package as a "stop and ask" condition — an agent must not guess the answer — plus the entry-gate conditions of its wave.
7. Build `migration-index.json` from all of the above, following the schema in the traceability reference exactly.

## Output
Write two files: `21-work-packages.md` and `migration-index.json`.

`21-work-packages.md`:

```
# Phase 21: Agent Work Packages

## Summary
<2-4 sentences: number of packages and waves, which packages can run in parallel, and what must happen (captures, open questions) before the first package starts>

## Package Overview
| ID | Title | Unit | Wave | Depends on | FRs | CTs | Parity evidence (TS/CHR/ACC/CAP counts) | Blocking open questions |
|---|---|---|---|---|---|---|---|---|

## Dependency Graph
A mermaid flowchart of packages and their `depends on` edges.

## Work Packages
One subsection per package, `### WP-NN — <title>`, each with exactly these fields:

- **Migration unit / wave:** MU-NN, wave N
- **Depends on:** WP IDs that must be done first (or "none")
- **Objective:** one or two sentences
- **Read first (source):** bullet list of `path/to/file` (with line ranges where only part matters) from the original system
- **Read first (scan):** the exact sections/IDs of `16-functional-spec.md`, `17-contracts.md`, `19-platform-inventory.md` that apply
- **Requirements to satisfy:** table | FR/NFR ID | Title | Priority | Disposition | Note (e.g. "preserve known defect F7 as-is") |
- **Contracts to honor:** CT IDs, with the coexistence hazards from `17-contracts.md` that apply
- **Configuration and platform:** CFG/EXT IDs to support, MAP rows that dictate the target construct
- **Parity evidence:** TS IDs to port, CHR IDs to write before implementing, ACC IDs to pass, CAP recordings required (must already be captured)
- **Target conventions:** the conventions from the Target Repository Agent Instructions below that matter most here, plus any package-specific ones from `20-migration-strategy.md`
- **Non-goals:** explicit list — behavior not to change, requirements dropped, refactors not to do, other units' code not to touch
- **Stop and ask if:** blocking `OQ-*` IDs, and any behavior the listed sources and specs do not settle
- **Definition of done:** every listed requirement implemented; every listed TS/CHR/ACC/contract test green against the target (and, for CHR, first proven green against the original, except the exemptions in Method step 5); wire formats identical to the CT specs; no secrets committed; `migration-index.json` statuses updated; deviations reported. Only items available by the package's wave may be required.

## Target Repository Agent Instructions (AGENTS.md / CLAUDE.md template)
A fenced markdown block the user copies into the target repository, filled in for this migration (not a generic placeholder), containing:
- Context: what is being migrated, from which stack to which (from `01-goals.md`), and where the original sources and this scan's files live (fill in every path that is known; placeholders only for what is not)
- Decisions and open questions: a placeholder for the migration owner who decides open questions; where the owner records decisions (a decisions file in the target repository, numbered by the owner, never by an agent); where agents record new questions (`OQ-21-NNN` in an open-questions file, per the traceability reference); and that agents update a working copy of `migration-index.json` in the target repository while this scan stays read-only
- Lookup rule: agents may read the definition of every ID a package lists (in `16`–`20`), in addition to the package's reading list
- Source of truth: the original code's behavior as specified in `16-functional-spec.md` and `17-contracts.md`; dispositions in `20-migration-strategy.md` decide when behavior may change — never "improve" behavior whose disposition is `port-as-is`
- Target conventions: language/framework choices and construct mappings (from the `MAP-*` rows), project layout, configuration and secrets handling, logging/health conventions required by the `NFR-*` rows
- Wire compatibility rules: copy names, routes, casing, type discriminators, headers, and queue/exchange names verbatim from `17-contracts.json`
- How to verify parity: characterize first (`CHR-*`), port `TS-*`, run `ACC-*` and the `CAP-*`-based contract tests against both implementations where coexistence requires it
- How to report: update `status` of each FR/CT/WP in `migration-index.json`, list FR/CT IDs in each commit/PR description, report deviations and newly discovered behavior as new open questions rather than silently resolving them
- Never commit secrets or unscrubbed runtime recordings

## Limitations
Anything a package needs that the prior phases did not capture (e.g. unresolved `must` open questions, missing captures), and which packages it blocks.

## Retired IDs
IDs removed in a revision, with the reason. "None" on an initial run.
```

`migration-index.json`: exactly the schema in the traceability reference. `status` is `not-started` everywhere, except `dropped` for requirements with disposition `drop`. `source_refs` are copied from the source phase files, never rewritten.

## Evidence Rules
- Every package field must trace to a prior phase file and ID; do not introduce requirements, contracts, tests, or findings that no prior phase issued. `01-goals.md` is cited by filename only.
- Never reproduce a secret value — not in packages, not in the template, not in the index.
- Follow the ID stability rules in the traceability reference for `WP-*` IDs.

## Self-check (do this before finishing)
1. Every `FR-*`/`NFR-*` in `16-functional-spec.json` is in exactly one package or is `drop`; every `CT-*` in `17-contracts.json` is in at least one package; every `MU-*` in `20-migration-strategy.md` has at least one package.
2. The package dependency graph is acyclic and consistent with the wave order in `20-migration-strategy.md`.
3. `migration-index.json` satisfies every rule in the traceability reference's index section: each requirement and contract appears exactly once, every referenced ID exists in its issuing file, and `summary` counts match the arrays.
4. The JSON is well-formed (balanced brackets, double-quoted keys, no trailing commas, no comments).
5. Every package's "Stop and ask if" contains every `OQ-*` whose `blocks` include its requirements, contracts, or tests; no reading list points at a line holding a secret value; every Definition of done can be met with what is available by the package's wave; a rule stated for one package is applied to every package it equally affects.
