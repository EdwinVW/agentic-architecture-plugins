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
| **`architecture-scan` skill** | `skills/architecture-scan/SKILL.md` | The orchestrator. Runs Phase 0 (Scoping) directly, then drives a control loop that dispatches one phase at a time and tracks progress in `state.json`. |
| **`scan-phase` subagent** | `agents/scan-phase.md` | A single generic worker, dispatched fresh for every phase (1–14). It reads one phase instruction file, does the work that file describes, and writes that phase's output file(s). It never touches `state.json` and never dispatches subagents of its own. |
| **Phase instruction files** | `skills/architecture-scan/phases/*.md` | One file per phase (14 files), each defining that phase's goal, required inputs, output template, and evidence rules. This is where the actual "what to look for" logic lives — adding, removing, or tuning a phase means editing one of these files, never the skill or the subagent. |

Using a fresh subagent per phase keeps each phase's context small and focused: a phase
only ever reads the specific prior outputs it's told to depend on, never the whole
scan history. This is also what makes the scan affordable on large codebases.

## The 15 phases

Phase 0 runs in the orchestrating conversation itself, because it needs to ask the
user to confirm scope before anything else happens. Every other phase is a `scan-phase`
subagent dispatch.

```mermaid
flowchart TD
    P0["Phase 0 — Scoping<br/>(runs in-conversation)"] --> P1["Phase 1 — Tech Stack"]
    P1 --> P2["Phase 2 — Navigation Map"]
    P2 --> P3["Phase 3 — Subsystems"]
    P3 --> P4["Phase 4 — Domains"]
    P4 --> P5["Phase 5 — Architecture Style"]
    P5 --> P6["Phase 6 — Code Quality"]
    P6 --> P7["Phase 7 — Test Coverage"]
    P7 --> P8["Phase 8 — Security Posture"]
    P8 --> P9["Phase 9 — CI/CD Maturity"]
    P9 --> P10["Phase 10 — Operational Readiness"]
    P10 --> P11["Phase 11 — Data Architecture"]
    P11 --> P12["Phase 12 — Docs vs. Reality"]
    P12 --> P13["Phase 13 — Findings"]
    P13 --> P14["Phase 14 — Upgrade Roadmap"]
```

| # | Phase | Goal | Reads | Writes |
|---|---|---|---|---|
| 0 | Scoping | Confirm codebase path, docs path, and exclusions with the user before spending any tokens on scanning. | User input, working directory | `00-scoping.md`, `state.json` |
| 1 | Tech Stack | Identify every language, runtime, framework, package manager, and major dependency in use, per subsystem if the repo is polyglot. | Codebase root directly (no nav map exists yet) | `01-tech-stack.md` |
| 2 | Navigation Map | Build the index every later phase uses instead of re-exploring the codebase — a directory tree with purpose summaries, key entry points, and build/deploy config locations. | Codebase root, `01-tech-stack.md` | `02-navigation-map.md` |
| 3 | Subsystems | Identify independently deployable/runnable units — the structural building blocks. | Nav map, tech stack | `03-subsystems.md` |
| 4 | Domains | Identify business/functional domains, independent of subsystem boundaries. | Nav map, subsystems, provided docs | `04-domains.md` |
| 5 | Architecture Style | Determine the architecture style(s) in use, per subsystem and overall, with a system diagram. | Nav map, subsystems, domains | `05-architecture-style.md` |
| 6 | Code Quality | Assess consistency, complexity, duplication, and linting/static-analysis presence. | Nav map, subsystems | `06-code-quality.md` |
| 7 | Test Coverage | Determine whether automated tests exist, what kind, and their apparent scope. | Tech stack, nav map, code quality | `07-test-coverage.md` |
| 8 | Security Posture | Identify secrets, weak auth/authz, and other risks visible from static inspection. | Nav map, tech stack, subsystems | `08-security-posture.md` |
| 9 | CI/CD Maturity | Determine how the system is built, tested, and deployed; flag missing CI/CD explicitly rather than skipping it. | Nav map, subsystems, tech stack | `09-cicd-maturity.md` |
| 10 | Operational Readiness | Assess logging, metrics, tracing, and health/readiness endpoints. | Nav map, subsystems, CI/CD maturity | `10-operational-readiness.md` |
| 11 | Data Architecture | Identify data stores, migration approach, cross-subsystem data flow, and sensitive-data handling. | Nav map, subsystems, domains | `11-data-architecture.md` |
| 12 | Docs vs. Reality | Compare provided documentation against everything phases 1–11 actually found. | Provided docs, phases 1–11 | `12-docs-vs-reality.md` |
| 13 | Findings | Consolidate every phase's findings into one risks/positives report, positives first. | Phases 0–12 (markdown only, no codebase access) | `13-findings.md` |
| 14 | Upgrade Roadmap | Turn the findings into a prioritized plan, including an explicit evolve/rebuild/hybrid recommendation. | Phases 0–13, including `13-findings.md` (markdown only, no codebase access) | `14-upgrade-roadmap.md` |

### Evidence rules

From Phase 3 onward, every specific claim a phase makes about the codebase must cite
a `path:line` (or line range). Anything that can't be backed by a citation must be
explicitly marked `(inference)` rather than presented as an observed fact. This keeps
the final reports auditable — every risk, gap, and recommendation traces back through
the phase chain to a real location in the code.

## Resumability

Everything lives in one folder: `Scan-<YYYY-MM-DD>/`, created on first run, containing
one markdown file per phase plus `state.json`.

```json
{
  "scan_folder": "Scan-2026-09-22",
  "codebase_path": "/absolute/path/to/customer/repo",
  "docs_path": "/absolute/path/to/customer/docs",
  "scope_exclusions": ["node_modules", "vendor", "*.generated.cs"],
  "phases": {
    "00-scoping": { "status": "done" },
    "01-tech-stack": { "status": "pending" }
  }
}
```

Each phase's status moves through `pending → in_progress → done` (or `failed`, with an
`error` field). Phase completion is atomic and phase-level: there's no partial credit
within a phase, so a crash or interruption mid-phase just means that one phase re-runs
from scratch.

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
