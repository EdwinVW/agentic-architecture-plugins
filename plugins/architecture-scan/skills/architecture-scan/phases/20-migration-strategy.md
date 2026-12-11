# Phase 20: Migration Strategy and Sequencing (migration mode only)

## Goal
Turn the migration phases' outputs into a migration plan to the target stack in `01-goals.md`: cut the system into migration units, show their dependencies, rate risk and complexity per unit, recommend an order, choose a coexistence approach, define data migration, cutover and rollback, and decide for every relevant finding from `14-findings.md` whether the migration ports the behavior as-is, fixes it (before migrating or in the target), or drops it — so that coding agents neither port bugs nor "fix" behavior that must be preserved.

Do not open the codebase or documentation directly — every claim in your output must trace back to something a prior phase file already stated and cited. If you need information no prior phase captured, record it as a limitation rather than reading the code yourself.

This phase only runs when the orchestrator has enabled migration mode.

## Inputs
- `01-goals.md` (modernization goals and its `## Migration target` section: target stack, scope, coexistence requirement, success criteria, constraints)
- `04-subsystems.md`, `06-architecture-and-integrations.md`, `12-data-architecture.md`
- `14-findings.md` (finding numbers `F1`, `F2`, …), `15-upgrade-roadmap.md`
- `16-functional-spec.md`, `17-contracts.md`, `18-behavior-baseline.md`, `19-platform-inventory.md`
- The migration traceability reference (absolute path given in the dispatch prompt) — ID formats and the `disposition` vocabulary

## Method
1. **Migration units:** define `MU-NN` units — usually one per subsystem, split further where one subsystem holds separable capabilities (by domain or FR group), merged where subsystems cannot be migrated independently (shared database writes, shared in-process library state). Every subsystem in migration scope belongs to exactly one unit.
2. **Dependencies:** derive unit dependencies from `06-architecture-and-integrations.md` and `17-contracts.md` (who calls/consumes whom, shared stores, shared libraries).
3. **Risk and complexity per unit:** rate `low`/`medium`/`high` with explicit drivers: number of `must` FRs, inferred FRs and open questions, contract count and coexistence hazards, construct `gap` rows from `19-platform-inventory.md`, characterization backlog size and pending runtime captures, persistence/event-sourcing involvement, related findings.
4. **Order:** recommend waves. Default heuristic, to be overridden only with a stated reason: leaf units with few inbound contracts and simple persistence first; units with event-sourced or shared persistence, or many consumers, later; anything blocked by unresolved `must` open questions only after those are resolved.
5. **Coexistence:** choose the approach per unit (strangler via routing, parallel run/dual-run with comparison, shared bus with wire-compatible messages, shared database, big-bang) consistent with `01-goals.md`, and state the compatibility each choice requires, citing `CT-*` IDs and Coexistence Hazards from `17-contracts.md`.
6. **Data migration:** per store, whether data moves, is shared during coexistence, or is replayed (event stores); what transformation is needed (e.g. rewriting embedded type names); and how it is verified.
7. **Cutover and rollback:** per unit or wave, the cutover trigger, the parity evidence required (`ACC-*`, `CAP-*` based contract tests, `CHR-*`), and the rollback path, including what happens to data and messages written by the new version if rolled back. Every cutover must make overlap of old and new instances impossible for single-consumer and single-writer components (deployment strategy, scaling the old instance to zero first) and must drain in-flight work, judged from observable state a prior phase recorded (e.g. queue ready/unacknowledged counts). Evidence gathered in production is read-only: never create test data that triggers real side effects (e-mails, invoices, capacity use) or cannot be removed. A repair or rollback never deletes data that other components have already consumed (e.g. published events).
8. **Finding decisions:** for every finding in `14-findings.md` that touches behavior, contracts, data, or platform of a unit in migration scope, decide a disposition from the reference vocabulary, with the reason and the affected `FR-*`/`CT-*` IDs. Use `15-upgrade-roadmap.md` to align: a fix already planned there before migration is `fix-before-migration`; a defect that clients depend on is `port-as-is` with a note. Findings irrelevant to the migration (e.g. pure process gaps) are listed with disposition `n/a` and a one-line reason, so the table is complete.
9. Also decide every item in `16-functional-spec.md`'s Docs vs. Code Disagreements section.
10. **Grounding:** every operational step (gate, check, command, log line, metric, tool behavior) must cite a fact a prior phase recorded, or be marked `(inference)` and listed under Risks and Open Questions. Never assume log lines, metrics, or tool behavior that no prior phase recorded, and keep runbooks at the level of verifiable gates rather than inventing procedures.
11. Assign every `FR-*`/`NFR-*` and every `CT-*` to exactly one unit, so Phase 21 never has to guess, and list in Requirement Dispositions every requirement named in the affected IDs of a finding whose disposition is not `port-as-is`.

## Output
Write `20-migration-strategy.md`:

```
# Phase 20: Migration Strategy and Sequencing

## Summary
<2-4 sentences: target, number of units and waves, coexistence approach, and the top risks>

## Migration Target and Success Criteria
Restate the `## Migration target` section of `01-goals.md` (cite it), and translate each success criterion into measurable evidence from the baseline (e.g. "all `must` FRs `parity-verified`; all `CAP-*` contract tests green against the target").

## Migration Units
| ID | Unit | Subsystem(s) | Domains / FR range | Contracts owned (CT IDs) | Stores | Risk | Complexity | Risk drivers |
|---|---|---|---|---|---|---|---|---|

## Dependency Graph
A mermaid flowchart of units and their dependencies (edges labeled with the contract or store that creates the dependency).

## Recommended Order
| Wave | Units | Why this position | Entry criteria (open questions resolved, captures done) | Exit criteria (parity evidence) |
|---|---|---|---|---|

## Coexistence Approach
Per unit: approach, required compatibility (CT IDs, hazards from `17-contracts.md`), and temporary components needed (routing rules, adapters, translators).

## Data Migration
| Store | Approach (move / share / replay / none) | Transformations | Verification | Units affected |
|---|---|---|---|---|

## Cutover and Rollback
Per wave: cutover steps, parity evidence required, rollback path, and data/message reconciliation on rollback.

## Finding Decisions (port as-is / fix / drop)
| Finding | Summary | Disposition | Reason | Affected FR / CT IDs | Unit |
|---|---|---|---|---|---|

Every finding number from `14-findings.md` appears exactly once, in that file's order. Disposition is one of `port-as-is`, `fix-before-migration`, `fix-in-target`, `drop`, `undecided`, `n/a`.

## Docs vs. Code Decisions
| Item (from 16-functional-spec.md) | Decision (code wins / docs win / ask) | Reason | FR IDs |
|---|---|---|---|

## Requirement Dispositions
FR/NFR IDs whose disposition is anything other than `port-as-is` (from the two tables above), one row each. Every other requirement is `port-as-is` by default.

| FR ID | Disposition | Because of (finding / decision) |
|---|---|---|

## Risks and Open Questions Blocking the Plan
Open questions (`OQ-*` from phases 16–19) and limitations that block a unit or wave, ordered by severity, each naming the unit it blocks.

## Retired IDs
IDs removed in a revision, with the reason. "None" on an initial run.
```

## Evidence Rules
- Every item must be traceable to a specific prior phase file (cite it by filename, and by ID where one exists: `F#`, `FR-*`, `CT-*`, `CFG-*`, `MAP-*`, `TS-*`/`CHR-*`/`ACC-*`/`CAP-*`, `OQ-*`). `01-goals.md` is cited by filename only. Do not introduce new findings.
- Never reproduce a secret value.
- Follow the ID stability rules in the traceability reference for `MU-*` IDs.

## Self-check (do this before finishing)
1. Every subsystem in migration scope is in exactly one unit; every unit appears in exactly one wave; the dependency graph has no unit ordered before a unit it depends on (or the exception is explained).
2. Every finding number in `14-findings.md` appears exactly once in Finding Decisions.
3. Every referenced ID exists in its source file.
4. Every requirement and contract belongs to exactly one unit; every cutover step for a consumer or single writer prevents overlap and names its drain check; no production evidence step writes data with real side effects.
