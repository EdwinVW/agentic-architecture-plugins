# Architecture Scan — Technical Workflow

This document describes how the architecture scan is actually implemented: the
components involved, the 15 core phases it runs through (plus the 6 optional migration
phases of migration mode), and the mechanics that make it resumable. For a non-technical overview of what the scan delivers, see
[README.md](README.md).

## Components

The scan is built entirely as Claude Code configuration — a skill, a subagent, and a
set of per-phase instruction files. There is no separate application code; everything
here runs inside Claude Code itself.

| Component | Location | Role |
|---|---|---|
| **`architecture-scan` skill** | `skills/architecture-scan/SKILL.md` | The orchestrator. Runs Phase 1 (Modernization Goals) directly, then drives a control loop that dispatches one phase at a time and tracks progress in `state.json`. Also runs the generic, in-conversation Phase Review Loop for every phase from 2 through 15 (and 16 through 21 in migration mode), right after that phase's subagent runs — presenting the output, collecting either a confirmation or feedback, and re-dispatching the subagent to address feedback for as many rounds as needed. |
| **`scan-phase` subagent** | `agents/scan-phase.md` | A single generic worker, dispatched for every phase (2–15, plus 16–21 in migration mode), potentially more than once per phase if the user requests revisions. It reads one phase instruction file, does the work that file describes, and writes that phase's output file(s) — on a revision dispatch, it updates those file(s) in place (Edit for targeted changes, Write only where the structure changes), checks every feedback claim against the sources before writing it in, and makes sure nothing correct was dropped. It never hands back output it knows is wrong. It never touches `state.json`, never dispatches subagents of its own, and never reproduces a secret value in any output. It writes a phase's migration-only sections only when the dispatch prompt says migration mode is enabled. `.git` and every `Scan-*` folder are hard-wired as always out of scope, on every phase including Phase 2 itself. From Phase 3 onward, it is hard-wired to read `02-navigation-map.md` before opening any other file, to use it as the primary index for what to ingest, and to never read anything matched by an Exclusions row marked `Exclude: yes` or under a Directory Map row marked `In Scope: no`. It never assumes a predetermined internal structure (e.g. a fixed "code" folder plus a "docs" folder) — the scan's source root is always the current working directory, and its structure is discovered by Phase 2, not assumed by any later phase. |
| **Phase instruction files** | `skills/architecture-scan/phases/*.md` | One file per subagent-run phase (14 core files, `02`–`15`, plus 6 migration files, `16`–`21`), each defining that phase's goal, required inputs, output template, and evidence rules. This is where the actual "what to look for" logic lives — tuning a phase means editing one of these files, never the skill or the subagent (adding or removing a phase also touches the phase order in the skill — see "Extending the scan"). |
| **Migration traceability reference** | `skills/architecture-scan/references/migration-traceability.md` | Migration mode only. Defines the stable ID formats (`FR-<DOMAIN>-NNN`, `CT-*`, `TS-*`/`CHR-*`/`ACC-*`/`CAP-*`, `CFG-*`/`EXT-*`/`MAP-*`, `MU-NN`, `WP-NN`, `OQ-<PP>-NNN`), the ID stability rules across revisions, the shapes of the JSON companion files, and the `migration-index.json` schema. The orchestrator passes its path to every migration-phase dispatch. |
| **Source guard hook** | `hooks/hooks.json`, `hooks/scan-guard.py` | A plugin-level `PreToolUse` hook on `Write`/`Edit`. It does nothing for the main session or other agents; for the `scan-phase` agent it refuses every write outside `<working directory>/Scan-*/` and to `state.json` (symlinks and `..` resolved). It is a plugin hook because Claude Code ignores `hooks:` in plugin subagent frontmatter. |
| **Source integrity check** | `skills/architecture-scan/scripts/source-snapshot.py` | Backstop for the hook: the orchestrator records a content fingerprint of everything git reports outside `Scan-*/` before each dispatch and compares after it; any change fails the phase and is reported to the user (never reverted automatically). Skipped, with a notice, outside a git work tree. |
| **Migration validator** | `skills/architecture-scan/scripts/validate-migration.py` | Migration mode only. Run by the orchestrator after every dispatch of phases 16, 17, 18, and 21; checks the JSON companions and `migration-index.json` against the traceability reference (IDs, links in both directions, coverage, index rules, summary counts, `source_refs` form, secret-looking values). Errors trigger up to two automated revision rounds before the output is presented. |

Using a fresh subagent per phase keeps each phase's context small and focused: a phase
only ever reads the specific prior outputs it's told to depend on, never the whole
scan history. This is also what makes the scan affordable on large codebases.

From Phase 3 onward, this cost control is tightened further: the navigation map built
in Phase 2 is the primary index every phase uses to decide what to ingest from the
codebase, and this is a hard requirement enforced directly by the `scan-phase` agent
definition, not something each phase instruction file has to ask for separately (see
"Scoped ingestion" below).

## The phases

Unlike every other phase, Phase 1 has no instruction file under
`skills/architecture-scan/phases/` — its logic lives directly in
`skills/architecture-scan/SKILL.md`. This is deliberate, not an oversight:

- Phase 1 is a pure user-interaction turn (gathering modernization goals) with no
  codebase ingestion at all, so there is nothing for a `scan-phase` subagent's
  scoped-ingestion machinery to do — dispatching a subagent just to ask the user a
  question would add a round trip for no benefit.
- Dispatching a fresh subagent per phase (as Phases 2–21 do) exists specifically
  to keep large codebase reads out of the orchestrator's context. Phase 1 never
  touches the codebase, so that isolation buys nothing here — running it inline is
  both simpler and cheaper.
- `state.json` doesn't exist until Step 1 confirms there is something to scan and
  creates the scan folder — so there is no scan folder yet for a subagent to write
  phase output into even if one were dispatched during Phase 1.

Phase 2 onward reads or writes files under the scan folder and/or the codebase,
which is exactly the kind of work the generic `scan-phase` subagent and its
per-phase instruction file are built for. Every phase from 2 through 15 (and 16 through 21 in migration mode) then pauses
for the same in-conversation Phase Review Loop right after its subagent runs: the
orchestrator presents the output and asks the user to either confirm it or describe
issues; issues get fed back into a re-dispatch of the subagent, which updates the
output to address them, and the loop repeats until the user confirms. That review
loop itself is handled by the orchestrator, not a subagent — it's pure user
interaction with no codebase ingestion, the same reason Phase 1 runs in-conversation.

```mermaid
flowchart TD
    U1(["User input:<br/>modernization goals"]) --> P1["Phase 1 — Modernization Goals<br/>(in-conversation)"]
    P1 --> LOOP

    subgraph LOOP["Phases 2–15 — scan-phase subagent + review loop, one phase at a time"]
        direction TD
        RUN["Dispatch scan-phase subagent<br/>(initial run or revision)"] --> REVIEW(["User input:<br/>confirm, or describe issues"])
        REVIEW -- "issues raised" --> RUN
        REVIEW -- confirmed --> NEXT["Mark phase done,<br/>advance to next phase"]
        NEXT -.-> RUN
    end

    LOOP --> P15DONE["Phase 15 — Upgrade Roadmap<br/>confirmed"]
    P15DONE --> MIG{"Migration mode<br/>enabled in Phase 1?"}
    MIG -- no --> DONE(["Scan complete"])
    MIG -- yes --> MLOOP["Phases 16–21 — same subagent + review loop:<br/>functional spec → contracts → behavior baseline →<br/>platform inventory → migration strategy → work packages"]
    MLOOP --> DONE

    classDef userInput fill:#fff3cd,stroke:#b38600,stroke-width:1px;
    classDef conversation fill:#d4edda,stroke:#2e7d32,stroke-width:1px;
    class U1,REVIEW userInput;
    class P1 conversation;
```

Every phase from 2 through 15 (Navigation Map through Upgrade Roadmap), and in migration mode 16 through 21 (Functional Specification through Agent Work Packages), pauses for user
review after each subagent run, and can loop through as many revision rounds as the
user needs before moving on — only Phase 1's modernization-goals gathering, before
any subagent runs, uses a different, purpose-built interaction flow (see "Phase 1"
below).

| # | Phase | Goal | Reads | Writes |
|---|---|---|---|---|
| 1 | Modernization Goals | Gather the organization's actual modernization goals from the user, up front, so later trade-offs can be weighed against them — and ask whether the modernization includes migrating to a different tech stack/platform; if so, record the target, scope, coexistence requirement, and success criteria (`## Migration target`) and enable migration mode. | User input | `01-goals.md`, `state.json` |
| 2 | Navigation Map | Build the index and scope contract every later phase uses instead of re-exploring the codebase — a directory table (with an `In Scope` column) with purpose summaries, an Exclusions list directly below it (folders, file types, and file patterns that are not source material — binaries, libraries, archives, VCS internals, build output, etc. — detected while walking the sources), key entry points, and build/deploy config locations. The user reviews/adjusts both the `In Scope` and `Exclude` columns (directly, or via the Phase Review Loop) before any content-level scanning starts. Discovers whatever internal structure the current working directory actually has (source, IaC, docs, reports, etc., in any arrangement); no phase assumes a predetermined layout, and there is no separate codebase/docs path to configure. | Current working directory directly (no prior phase output exists yet) | `02-navigation-map.md` |
| 3 | Tech Stack | Identify every language, runtime, framework, package manager, and major dependency in use, per subsystem if the repo is polyglot, scoped to the directories the navigation map marked in scope. | Nav map | `03-tech-stack.md` |
| 4 | Subsystems | Identify independently deployable/runnable units — the structural building blocks. | Nav map, tech stack | `04-subsystems.md` |
| 5 | Domains | Identify business/functional domains, independent of subsystem boundaries. | Nav map, subsystems, provided docs | `05-domains.md` |
| 6 | Architecture and Integrations | Determine the architecture style(s) in use, per subsystem and overall, and how subsystems communicate/integrate, with a system diagram. | Nav map, subsystems, domains | `06-architecture-and-integrations.md` |
| 7 | Code Quality | Assess consistency, complexity, duplication, and linting/static-analysis presence. | Nav map, subsystems | `07-code-quality.md` |
| 8 | Test Coverage | Determine whether automated tests exist, what kind, and their apparent scope. | Tech stack, nav map, code quality | `08-test-coverage.md` |
| 9 | Security Posture | Identify secrets, weak auth/authz, and other risks visible from static inspection. | Nav map, tech stack, subsystems | `09-security-posture.md` |
| 10 | CI/CD Maturity | Determine how the system is built, tested, and deployed, and which pipeline security gates (SCA, SAST, secret/container/IaC scanning, branch protection, signing) are in place; flag missing CI/CD or gates explicitly rather than skipping them. | Nav map, subsystems, tech stack | `10-cicd-maturity.md` |
| 11 | Operational Readiness | Assess logging, metrics, tracing, and health/readiness endpoints. | Nav map, subsystems, CI/CD maturity | `11-operational-readiness.md` |
| 12 | Data Architecture | Identify data stores, migration approach, cross-subsystem data flow, and sensitive-data handling. | Nav map, subsystems, domains | `12-data-architecture.md` |
| 13 | Docs vs. Reality | Compare provided documentation against everything phases 2–12 actually found. | Provided docs, phases 2–12 | `13-docs-vs-reality.md` |
| 14 | Findings | Consolidate every phase's findings into one risks/positives report, positives first. | Phases 2–13 (markdown only, no codebase access) | `14-findings.md` |
| 15 | Upgrade Roadmap | Turn the findings into a prioritized plan, weighed against the Phase 1 modernization goals, including an explicit evolve/rebuild/hybrid recommendation. | Phases 2–14, including `14-findings.md` and `01-goals.md` (markdown only, no codebase access) | `15-upgrade-roadmap.md` |
| 16 | Functional Specification *(migration mode)* | Specify observable behavior per domain precisely enough to re-implement it: use cases, business rules, validations (exact literals), calculations/constants, state transitions, errors, scheduled behavior, side effects, and observed non-functional behavior, each with a stable `FR-<DOMAIN>-NNN`/`NFR-NNN` ID, evidence, confidence, and priority. | Nav map, goals, subsystems, domains, architecture, data architecture, traceability reference, in-scope code | `16-functional-spec.md`, `16-functional-spec.json` |
| 17 | Contracts and Wire Compatibility *(migration mode)* | Catalog REST/RPC operations, messages/events (exchange, routing, serialization, type discriminators, delivery semantics), shared persistence formats (incl. embedded language-specific type names), and other compatibility constraints as `CT-*` IDs. | Nav map, goals, subsystems, architecture, data architecture, Phase 16, traceability reference, in-scope code | `17-contracts.md`, `17-contracts.json` |
| 18 | Behavior Baseline and Test Portability *(migration mode)* | Classify existing tests as portable specs (`TS-*`), list acceptance scenarios (`ACC-*`), a characterization-test backlog per uncovered requirement (`CHR-*`), and a user checklist of runtime recordings to capture (`CAP-*`). | Nav map, test coverage, Phases 16–17, traceability reference, in-scope test code | `18-behavior-baseline.md`, `18-behavior-baseline.json` |
| 19 | Configuration, Runtime, and Platform Inventory *(migration mode)* | Inventory config keys/env vars, connection strings (location and shape only — never secret values), ports, queues, schedules, container assumptions, external integrations, and map each source-stack construct to a target construct. | Nav map, goals, Phases 3, 4, 6, 9–12, 16–17, traceability reference, in-scope config/infra/code | `19-platform-inventory.md` |
| 20 | Migration Strategy and Sequencing *(migration mode)* | Define migration units, dependency graph, risk, order, coexistence, data migration, cutover/rollback, and a port-as-is/fix/drop decision for every finding. | Goals, Phases 4, 6, 12, 14–19, traceability reference (markdown only, no codebase access) | `20-migration-strategy.md` |
| 21 | Agent Work Packages *(migration mode)* | Turn the strategy into self-contained work packages for coding agents, a target-repo `AGENTS.md`/`CLAUDE.md` template, and the traceability index. | Goals, Phases 16–20, traceability reference (markdown/JSON only, no codebase access) | `21-work-packages.md`, `migration-index.json` |

Every phase in this table (2 through 15, and 16 through 21 in migration mode) pauses for the Phase Review Loop after its
subagent run — see "Resumability" below for the state machine and "Phase Review Loop"
in `SKILL.md` for the full mechanics.

### Migration mode

Migration mode is opt-in: it is enabled only if the user, in Phase 1, says the
modernization includes migrating to a different tech stack/platform and fills in the
`## Migration target` section of `01-goals.md`. Without it, the scan runs phases 1–15
exactly as described above and produces identical output. With it:

- the orchestrator adds the line `Migration mode: enabled; target: <target>` to every
  dispatch from Phase 2 onward. Phases 2, 5, 6, 12, 13, and 15 react to that line with
  clearly labeled migration-only additions: Phase 2 never excludes first-party code of
  any deployable unit (however auxiliary), generator inputs, or tests; Phases 5, 6, and
  12 add a `Migration Open Questions` section, so every `(inference)` about a
  migration-critical item is either verified or listed; Phase 13 adds `Migration Notes`
  (docs the code contradicts — the code is the specification); Phase 15 adds
  `Migration Considerations` (fix before, during, or not at all).
- Phases 16–21 run after Phase 15, because the strategy (20) needs the findings (14)
  and roadmap (15), and each migration phase builds on the previous one. Phases 16–19
  read in-scope code under the same scoped-ingestion rules as every other phase; 20 and
  21, like 14 and 15, read only prior phase output.
- Phases 16, 17, 18, and 21 also write a machine-readable JSON companion. All IDs
  follow `references/migration-traceability.md`; IDs are kept stable across revision
  rounds, and `migration-index.json` (Phase 21) links every requirement to its source
  code references, contracts, tests, migration unit, and work package, with a `status`
  per item that the target project updates to measure progress.
- The scan never runs the application: anything only observable at runtime is an open
  question (`OQ-<PP>-NNN`) or a recording on Phase 18's Runtime Capture Checklist.
- After phases 16, 17, 18, and 21 the orchestrator runs
  `scripts/validate-migration.py`; validation errors become automated feedback (at most
  two rounds) before the output is shown to the user. For migration phases the
  orchestrator also recommends an independent read-only review against the sources
  before confirming.
- A phase that is already `done` can be reopened when a later phase exposes an error in
  it; the orchestrator then names the later phases that consumed it as possibly stale.

### Evidence rules

From Phase 4 onward, every specific claim a phase makes about the codebase must cite
a `path:line` (or line range). Anything that can't be backed by a citation must be
explicitly marked `(inference)` rather than presented as an observed fact. This keeps
the final reports auditable — every risk, gap, and recommendation traces back through
the phase chain to a real location in the code.

### Scoped ingestion (token cost control)

`.git` and every `Scan-*` folder are hard-wired as always out of scope, on every phase
including Phase 2 itself, regardless of any file's contents. Phase 2 detects everything
else that isn't source material while walking the sources and records it in the
Exclusions list of `02-navigation-map.md`, directly below the Directory Map. From
Phase 3 onward, every phase must read `02-navigation-map.md` before opening any other
file and honor it strictly: anything matched by an Exclusions row marked
`Exclude: yes`, and anything under a Directory Map row the user marked `In Scope: no`
during the Phase 2 review, is out of scope for that phase and everything after it.
Glob/Grep calls must be pointed at in-scope directories rather than the whole source
root, and any hit under an excluded path is discarded unread. This is a hard
requirement enforced by the `scan-phase` agent definition itself, not something each
phase instruction file has to ask for. These exclusions are absolute: an excluded path
is never read, regardless of how relevant it might seem to a later phase's focus area
— if a phase needs it, it reports that as a limitation instead.

From Phase 3 onward, `02-navigation-map.md` is also the input that determines *what* to scan:
its Directory Map tells a phase which directories/areas (out of everything not already
excluded) are relevant to that phase's focus area. It is not, however, a whitelist of
individual files — a phase must not do an unscoped recursive read of the whole source
root, and must not open a directory the navigation map doesn't identify as relevant to
its focus, but once inside a directory/area the map does point it at, it should scan
those sources as necessary for its focus area, prioritizing completeness over minimizing
file reads. This is what keeps large, sprawling codebases affordable to scan: scanning
effort is bounded to the parts the navigation map (and its Exclusions list) say matter, not
to a fixed file list within those parts.

## Resumability

Everything lives in one folder: `Scan-<YYYY-MM-DD>/`, created on first run, containing
one markdown file per phase plus `state.json`.

```json
{
  "scan_folder": "Scan-2026-09-22",
  "created": "2026-09-22T06:00:00Z",
  "migration": { "enabled": false },
  "phases": {
    "01-goals": { "status": "done", "completed_at": "2026-09-22T06:05:00Z" },
    "02-navigation-map": {
      "status": "revising",
      "feedback": [
        {
          "text": "The scripts/ folder holds deployment scripts, not build tooling — split it into its own row.",
          "requested_at": "2026-09-22T06:09:00Z"
        }
      ]
    },
    "03-tech-stack": { "status": "pending" },
    "04-subsystems": { "status": "pending" },
    "05-domains": { "status": "pending" },
    "06-architecture-and-integrations": { "status": "pending" },
    "07-code-quality": { "status": "pending" },
    "08-test-coverage": { "status": "pending" },
    "09-security-posture": { "status": "pending" },
    "10-cicd-maturity": { "status": "pending" },
    "11-operational-readiness": { "status": "pending" },
    "12-data-architecture": { "status": "pending" },
    "13-docs-vs-reality": { "status": "pending" },
    "14-findings": { "status": "pending" },
    "15-roadmap": { "status": "pending" }
  }
}
```

`scan_folder`, `created`, and `migration` (`{ "enabled": false }`) are set when the
folder is created in Step 1; every entry under `phases` starts as
`{ "status": "pending" }` for all 15 base phases. If the user opts into migration in
Phase 1, the save that completes Phase 1 sets `migration` to
`{ "enabled": true, "target": "Go 1.23 on Kubernetes" }` and appends six more `pending`
keys to `phases` — `16-functional-spec`,
`17-contracts`, `18-behavior-baseline`, `19-platform-inventory`,
`20-migration-strategy`, `21-work-packages`. A folder is resumable only if its keys
match its own `migration` field (the 15 base keys when disabled, the base keys plus all
six migration keys when enabled); anything else, including a missing `migration` field,
is reported as not safely resumable and the user is offered a fresh scan. Phase 1 is the
exception, moving through its own
`pending → awaiting_user_fill → awaiting_clarity_review → done` sequence while the user
fills in and then reviews the clarity of their modernization goals — it never touches
the codebase, so it has no subagent output for a reviewer to critique.

Every phase from `02-navigation-map` through `15-roadmap` (and `16-functional-spec` through `21-work-packages` in migration mode) instead moves through the generic
Phase Review Loop: `pending` → `awaiting_user_review` → (`revising` ↔
`awaiting_user_review`, looping as many rounds as the user needs) → `done`. The
subagent's initial run takes a phase from `pending` to `awaiting_user_review`. From
there, the user either confirms (moving it straight to `done` with a `completed_at`
timestamp) or raises an issue — which appends an entry to that phase's `feedback` array
(`{ "text": ..., "requested_at": ... }`, a full history, never overwritten), moves the
phase to `revising` while the subagent is re-dispatched to address it, and then back to
`awaiting_user_review` once the rewritten output is ready for another look. A phase
moves to `"failed"` with an `error` field if a dispatch (initial or revision) fails;
phase completion is atomic and phase-level, so a crash or interruption mid-phase just
means that one dispatch re-runs, not the whole phase's review history. No later phase is
dispatched while a phase is in `awaiting_user_review` or `revising`. Only the
orchestrating skill ever reads or writes `state.json` — the `scan-phase` subagent never
touches it.

Because `state.json` is the single source of truth for progress, the scan survives a
cleared context window or a restarted session with no loss of work: re-invoking the
skill re-reads `state.json`, finds the first phase that isn't `done` (base phases in
order, then migration phases in order), and continues from there. A completed scan can also be re-run fresh (e.g. after remediation) without
overwriting the original — each run gets its own dated folder.

## Extending the scan

Because each phase is just a markdown instruction file consumed by a generic
subagent, changing what an existing phase looks for never requires touching the skill or
the subagent definition — only the relevant file under
`skills/architecture-scan/phases/`. Adding a new phase also means adding its key to the
fixed phase order (and `state.json` template) in `SKILL.md`, plus any extra inputs it
needs passed on dispatch — as the migration phases do for `01-goals.md` and the
traceability reference.
