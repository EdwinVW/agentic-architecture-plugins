# Architecture Scan — Technical Workflow

This document describes how the architecture scan is actually implemented: the
components involved, the 15 phases it runs through, and the mechanics that make it
resumable. For a non-technical overview of what the scan delivers, see
[README.md](README.md).

## Components

The scan is built entirely as Claude Code configuration — a skill, a subagent, and a
set of per-phase instruction files. There is no separate application code; everything
here runs inside Claude Code itself.

| Component | Location | Role |
|---|---|---|
| **`architecture-scan` skill** | `skills/architecture-scan/SKILL.md` | The orchestrator. Runs Phase 1 (Modernization Goals) directly, then drives a control loop that dispatches one phase at a time and tracks progress in `state.json`. Also runs the generic, in-conversation Phase Review Loop for every phase from 2 through 15, right after that phase's subagent runs — presenting the output, collecting either a confirmation or feedback, and re-dispatching the subagent to address feedback for as many rounds as needed. |
| **`scan-phase` subagent** | `agents/scan-phase.md` | A single generic worker, dispatched for every phase (2–15), potentially more than once per phase if the user requests revisions. It reads one phase instruction file, does the work that file describes, and writes that phase's output file(s) — on a revision dispatch, it rewrites those file(s) from scratch to address the user's feedback. It never touches `state.json` and never dispatches subagents of its own. `.git` and every `Scan-*` folder are hard-wired as always out of scope, on every phase including Phase 2 itself. From Phase 3 onward, it is hard-wired to read `02-navigation-map.md` before opening any other file, to use it as the primary index for what to ingest, and to never read anything matched by an Exclusions row marked `Exclude: yes` or under a Directory Map row marked `In Scope: no`. It never assumes a predetermined internal structure (e.g. a fixed "code" folder plus a "docs" folder) — the scan's source root is always the current working directory, and its structure is discovered by Phase 2, not assumed by any later phase. |
| **Phase instruction files** | `skills/architecture-scan/phases/*.md` | One file per subagent-run phase (14 files), each defining that phase's goal, required inputs, output template, and evidence rules. This is where the actual "what to look for" logic lives — adding, removing, or tuning a phase means editing one of these files, never the skill or the subagent. |

Using a fresh subagent per phase keeps each phase's context small and focused: a phase
only ever reads the specific prior outputs it's told to depend on, never the whole
scan history. This is also what makes the scan affordable on large codebases.

From Phase 3 onward, this cost control is tightened further: the navigation map built
in Phase 2 is the primary index every phase uses to decide what to ingest from the
codebase, and this is a hard requirement enforced directly by the `scan-phase` agent
definition, not something each phase instruction file has to ask for separately (see
"Scoped ingestion" below).

## The 15 phases

Unlike every other phase, Phase 1 has no instruction file under
`skills/architecture-scan/phases/` — its logic lives directly in
`skills/architecture-scan/SKILL.md`. This is deliberate, not an oversight:

- Phase 1 is a pure user-interaction turn (gathering modernization goals) with no
  codebase ingestion at all, so there is nothing for a `scan-phase` subagent's
  scoped-ingestion machinery to do — dispatching a subagent just to ask the user a
  question would add a round trip for no benefit.
- Dispatching a fresh subagent per phase (as Phases 2–15 do) exists specifically
  to keep large codebase reads out of the orchestrator's context. Phase 1 never
  touches the codebase, so that isolation buys nothing here — running it inline is
  both simpler and cheaper.
- `state.json` doesn't exist until Step 1 confirms there is something to scan and
  creates the scan folder — so there is no scan folder yet for a subagent to write
  phase output into even if one were dispatched during Phase 1.

Phase 2 onward reads or writes files under the scan folder and/or the codebase,
which is exactly the kind of work the generic `scan-phase` subagent and its
per-phase instruction file are built for. Every phase from 2 through 15 then pauses
for the same in-conversation Phase Review Loop right after its subagent runs: the
orchestrator presents the output and asks the user to either confirm it or describe
issues; issues get fed back into a re-dispatch of the subagent, which rewrites the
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

    classDef userInput fill:#fff3cd,stroke:#b38600,stroke-width:1px;
    classDef conversation fill:#d4edda,stroke:#2e7d32,stroke-width:1px;
    class U1,REVIEW userInput;
    class P1 conversation;
```

Every phase from 2 through 15 (Navigation Map through Upgrade Roadmap) pauses for user
review after each subagent run, and can loop through as many revision rounds as the
user needs before moving on — only Phase 1's modernization-goals gathering, before
any subagent runs, uses a different, purpose-built interaction flow (see "Phase 1"
below).

| # | Phase | Goal | Reads | Writes |
|---|---|---|---|---|
| 1 | Modernization Goals | Gather the organization's actual modernization goals from the user, up front, so later trade-offs can be weighed against them. | User input | `01-goals.md`, `state.json` |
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

Every phase in this table (2 through 15) pauses for the Phase Review Loop after its
subagent run — see "Resumability" below for the state machine and "Phase Review Loop"
in `SKILL.md` for the full mechanics.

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

`scan_folder` and `created` are set when the folder is created in Step 1; every entry
under `phases` starts as `{ "status": "pending" }` for all 15 phases. Phase 1 is the
exception, moving through its own
`pending → awaiting_user_fill → awaiting_clarity_review → done` sequence while the user
fills in and then reviews the clarity of their modernization goals — it never touches
the codebase, so it has no subagent output for a reviewer to critique.

Every phase from `02-navigation-map` through `15-roadmap` instead moves through the generic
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
skill re-reads `state.json`, finds the first phase that isn't `done`, and continues
from there. A completed scan can also be re-run fresh (e.g. after remediation) without
overwriting the original — each run gets its own dated folder.

## Extending the scan

Because each phase is just a markdown instruction file consumed by a generic
subagent, adding a new phase (or changing what an existing one looks for) never
requires touching the skill or the subagent definition — only the relevant file under
`skills/architecture-scan/phases/`.
