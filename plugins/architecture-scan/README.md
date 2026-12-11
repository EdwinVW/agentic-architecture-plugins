# Architecture Scan

A structured health check of a software system — what it's built from, how it's put
together, how well it's built, and what it would take to bring it up to a modern,
maintainable standard.

It's designed for any codebase, in any technology, in any industry. You don't need to
tell us what to look for; the scan figures out the shape of your system on its own and
adapts its questions to it.

## Installing this plugin

This directory is a self-contained Claude Code plugin — everything needed to run a
scan (the `architecture-scan` skill, the `scan-phase` subagent, the 14 core phase
instruction files, and the 6 optional migration phase files with their shared
traceability reference), with no extra project setup required. Install it using the 
following commands:

```
/plugin marketplace add EdwinVW/agentic-architecture-plugins
/plugin install architecture-scan@agentic-architecture-plugins
```

Once installed, invoke it in any project with `/architecture-scan` (or by describing what
you want, e.g. "scan this codebase's architecture").

The scan always assumes the current working directory already contains everything you
want assessed — source code, infra-as-code, documentation, reports, or anything else
relevant, in whatever structure it naturally has. Place all of that material in one
folder and start the scan from inside it; if the folder is empty, the scan stops with
instructions instead of proceeding.

## What you get

Two reports, written in plain language and backed by concrete evidence from your own
codebase — not generic checklist scores.

- **Risks, Issues, Gaps, and Positives** — starts with what's already working well,
  then lists what's risky, broken, or missing, ordered by how much it matters.
- **Upgrade Roadmap** — a practical plan to close those gaps, split into quick wins,
  medium-term work, and larger structural changes, plus an explicit recommendation on
  whether the best path forward is to evolve the current system, rebuild it, or a
  mix of both.

If the modernization includes moving to a different tech stack or platform, you can
switch on **migration mode** and also get everything a team of AI coding agents needs to
carry out that migration — see [Migration mode](#migration-mode-optional) below.

## What the scan looks at

| Area | What it tells you |
|---|---|
| Technology stack | What languages, frameworks, and tools the system is built on |
| System structure | How the system is organized into subsystems and business areas |
| Architecture | What architectural style is in use, and how consistently it's applied |
| Code quality | How consistent, clear, and maintainable the code is |
| Testing | Whether the system is protected by automated tests |
| Security | Exposed secrets, weak points, and other security risks |
| Build & deployment | How (and how reliably) the system gets built and released, including which security gates (dependency/SCA scanning, SAST, secret scanning, container/IaC scanning, signing) are enforced along the way |
| Operations | Whether problems in production would actually be visible |
| Data | Where data lives and how it flows through the system |
| Documentation | Whether the documentation still matches reality |

## How it works, at a glance

The scan moves through four stages. Each stage builds on the last, and every
conclusion in the final reports can be traced back to something concretely observed
in the codebase — no guesswork, no boilerplate advice.

```mermaid
flowchart LR
    A["Scope &amp; Orient<br/>What are we looking at,<br/>and where does everything live?"]
    B["Map the System<br/>What are the moving parts,<br/>and how are they organized?"]
    C["Assess Quality &amp; Risk<br/>How well is it built,<br/>and what could go wrong?"]
    D["Report &amp; Roadmap<br/>What matters most,<br/>and what should happen next?"]

    E["Prepare Migration (optional)<br/>What exactly must the new system do,<br/>and how do agents get there safely?"]

    A --> B --> C --> D
    D -.->|migration mode| E
```

## Migration mode (optional)

When you tell the scan, while setting goals, that the modernization includes migrating
(part of) the system to a different tech stack or platform — for example from .NET to
Go — it adds six phases after the roadmap. Together they turn the assessment into a
migration package that AI coding agents can execute and that you can measure progress
against:

| Phase | What you get |
|---|---|
| Functional Specification | Every use case, business rule, validation (exact patterns and limits), calculation, state transition, error case, scheduled job, and side effect, per business area, each with a stable ID (`FR-<DOMAIN>-NNN`), its source location, and whether it was verified or inferred. Plus the non-functional behavior the code actually implements. |
| Contracts and Wire Compatibility | Every API operation, message/event, and shared data format the new system must stay compatible with — down to field names, type identifiers, queue names, and retry behavior — as a report and a machine-readable file. |
| Behavior Baseline | Which existing tests can be reused as specifications, which behavior has no test yet (a backlog of characterization tests), which end-to-end scenarios become acceptance tests, and a checklist of recordings you capture from the running system. |
| Platform Inventory | Configuration, environment variables, ports, queues, schedules, container assumptions, and external integrations (secret values are never copied), plus a mapping from each current-stack mechanism to its target-stack counterpart. |
| Migration Strategy | Migration units, their dependencies and risk, a recommended order, how old and new run side by side, data migration, cutover and rollback, and a decision for every finding: port as-is, fix, or drop. |
| Agent Work Packages | Small, self-contained briefs a coding agent can execute one at a time, a ready-to-copy `AGENTS.md`/`CLAUDE.md` section for the target repository, and a traceability index (`migration-index.json`) linking every requirement to its code, contracts, tests, and work package. |

The scan stays static: it never runs your application. Anything that can only be
observed at runtime is listed as an open question or as a recording for you to capture.
Without migration mode, the scan runs exactly as before.

The scan never changes your sources: a plugin hook refuses every write by the scan's
worker agent outside the `Scan-*` folder, and after every phase the orchestrator checks
with git that nothing outside it changed (this needs `python3`, and the git check needs
the folder to be a git work tree).

The JSON companions are checked mechanically after each migration phase
(`scripts/validate-migration.py`, which needs `python3`). Have the migration artifacts
reviewed against the sources before you confirm them: in an end-to-end test on a
.NET sample system, first drafts were most often wrong on exactly the details that
coexistence depends on — see [docs/migration-mode-test-results.md](docs/migration-mode-test-results.md).

The `scan-phase` agent runs on `model: sonnet` (set in `agents/scan-phase.md`); a
migration phase typically costs a few hundred thousand subagent tokens. To trade cost
for accuracy, change that line in your installed copy of the plugin.

For a detailed, technical breakdown of every step — including the specific checks
performed and how the scan is kept resumable — see [WORKFLOW.md](WORKFLOW.md).

## Why this approach

- **Evidence-based.** Every finding points back to a specific, real observation in
  your codebase — not a generic score from a checklist.
- **Balanced.** The first thing you'll read is what's already working well, not just
  a list of problems.
- **Actionable.** The output isn't just a diagnosis — it's a prioritized plan, with an
  explicit recommendation on the best way forward.
- **Resumable.** A scan can be paused and picked up again later without losing
  progress or repeating work, which keeps large engagements practical.
- **Reviewable.** After every phase from the Navigation Map through the Upgrade Roadmap (and through the Agent Work Packages in migration mode), you
  review the output and can raise issues in your own words — the phase is re-run to
  address them, as many rounds as you need, before the scan moves on.
- **Token-efficient.** While building the navigation map (Phase 2), the scan detects
  everything that isn't source material — binaries, libraries, archives, VCS internals,
  build output — and lists it as exclusions right below the map. From Phase 3 onward,
  every phase is required to use the navigation map (and its user-confirmed exclusions)
  to decide *what* to scan — which directories/areas are relevant to its focus —
  instead of re-scanning the whole codebase. Within that scope, phases read as deeply as their analysis needs, favoring
  completeness over minimizing file reads; excluded paths are never scanned. This keeps
  cost proportional to what's actually relevant, even on very large repos.

## Preparation

Before running a scan, ensure the following prerequisites are satisfied:

- You have defined the modernization goals for the scan and are ready to provide these when prompted.
- If the modernization includes migrating to a different tech stack or platform: you know the target stack (or want the scan to propose options), which parts must migrate, whether old and new must run side by side, and how success will be measured.
- You have a working copy of the sources (source-code, infra-as-code, documentation, etc.) in a separate folder (we call this the 'sources' folder).
- Any sensitive or irrelevant directories are removed.
- All documentation is in a format that can be ingested by the scan.
  - Supported formats include Markdown, reStructuredText, and plain text.
  - Office documents are not supported and should be converted to a supported format if needed. Another approach is to install the Anthropic `document-skills` plugin, which can handle Office documents.
  - Images are supported but should be kept to a minimum.
- You have sufficient permissions to read all files and directories in the codebase.
- You run the scan in the sources folder.

## Releases

| Version | Changes |
|---|---|
| 1.9.0 | Optional migration mode, for preparing an agentic migration to a different tech stack/platform (e.g. .NET → Go). Phase 1 now asks whether the modernization includes such a migration; if so, the target, scope, coexistence requirement, and success criteria are recorded in a `## Migration target` section of `01-goals.md`, `state.json` gets a `migration` field, and six phases run after the roadmap: 16 Functional Specification (`16-functional-spec.md` + `.json`), 17 Contracts and Wire Compatibility (`17-contracts.md` + `.json`), 18 Behavior Baseline and Test Portability (`18-behavior-baseline.md` + `.json`), 19 Configuration, Runtime, and Platform Inventory (`19-platform-inventory.md`), 20 Migration Strategy and Sequencing (`20-migration-strategy.md`), and 21 Agent Work Packages (`21-work-packages.md` + `migration-index.json`), all with stable IDs defined in `references/migration-traceability.md` and all going through the Phase Review Loop. In migration mode, phases 2, 5, 6, 12, 13, and 15 add clearly labeled migration-only sections (no exclusion of auxiliary deployable units, open questions for migration-critical inferences, docs the code contradicts, migration considerations). The `scan-phase` agent now never reproduces secret values in any output. `state.json` now always carries a `migration` field (`enabled` true/false); scan folders created by an earlier version can't be resumed with this version, and the orchestrator offers a fresh scan. Based on an end-to-end test run ([results](docs/migration-mode-test-results.md)): revisions update files in place (the agent now has `Edit`) and re-check feedback against the sources; the agent never hands back known-wrong output, reads every named input, verifies what the code can answer instead of opening questions, orders findings by severity, and runs a shared self-check; the orchestrator validates migration companions with `scripts/validate-migration.py` and can reopen a finished phase; the scanned sources are protected by a plugin hook that refuses any `scan-phase` write outside `Scan-*/` plus a git-based integrity check after every phase; phase instructions were tightened (Glob truncation, docs-vs-code evidence, data/wire input graph, request vs. response serialization, replay invariants, executable runtime captures, k8s routing and config layering, grounded cutover/rollback steps, work-package decision protocol and wave-aware definitions of done); and the traceability reference now defines summary counts, NFR categories, `OQ-21-NNN`, and strict ID-list and `source_refs` formats. |
| 1.8.0 | The separate Exclusions phase is gone: exclusions are now detected as part of the Navigation Map phase, while it walks the sources (binaries, third-party libraries, archives, VCS internals, build output, minified/generated code, media, etc.), and written as an `Exclusions` table directly below the Directory Map in `02-navigation-map.md`. The user reviews both the `In Scope` and `Exclude` columns in that one review round. Phases are renumbered accordingly (15 phases instead of 16): 1 Goals, 2 Navigation Map, 3 Tech Stack, 4 Subsystems, 5 Domains, 6 Architecture and Integrations, 7 Code Quality, 8 Test Coverage, 9 Security Posture, 10 CI/CD Maturity, 11 Operational Readiness, 12 Data Architecture, 13 Docs vs. Reality, 14 Findings, 15 Upgrade Roadmap — output files and `state.json` keys follow the new numbers. From Phase 3 onward, the `scan-phase` agent must read `02-navigation-map.md` before opening any other file and honor it strictly: nothing matching an `Exclude: yes` row or under an `In Scope: no` row is ever read, Glob/Grep calls are pointed at in-scope directories only, and a phase that needs an excluded path reports it as a limitation instead of reading it. Scan folders created by an earlier version can't be resumed with this version; the orchestrator detects this and offers a fresh scan. |
| 1.7.0 | Every phase from Exclusions (2) through Upgrade Roadmap (16) now goes through the same iterative Phase Review Loop: after the subagent writes its output, the scan pauses for you to confirm it or raise issues in your own words; issues are fed back into a re-dispatch of the subagent, which rewrites the output to address them, repeating for as many rounds as needed until you confirm. This replaces the one-shot, non-iterative review Phase 2 and 3 previously had (direct table editing is still supported there too, alongside prose feedback). Each phase's `state.json` entry gains a `feedback` array (full history of issues raised) and moves through `pending → awaiting_user_review → (revising ↔ awaiting_user_review) → done`. |
| 1.7.0 | Phase 2 (Exclusions) is now a dispatched `scan-phase` subagent run, like every other analysis phase, instead of running inline in the orchestrator. It builds a filenames-only (no content reads) listing of the whole source root, judges which directories/patterns should be excluded using globs, and writes `02-exclusions.md` as a table (`Exclusion`, `Rationale`, `Exclude (yes\|no)`); the scan then pauses for the user to review/edit that table before Phase 3 starts. `scope_exclusions` no longer exists in `state.json` — every phase now honors `02-exclusions.md` directly, and `.git`/every `Scan-*` folder remain hard-coded as always excluded regardless of the table's contents. |
| 1.6.0 | Phase 11 (CI/CD Maturity) now also checks for security gates in the pipeline: dependency/SCA vulnerability scanning, SAST, secret scanning, container/image scanning, IaC scanning, branch protection/required reviews, and artifact signing/provenance. The scan no longer assumes a separate codebase path and docs path; it always treats the current working directory as containing everything to scan, and Step 1 now stops with instructions if that directory is empty. No phase after Phase 3 assumes any predetermined structure within it — Phase 3 discovers whatever structure actually exists. |
| 1.5.0 | Phase 5 (Subsystems) now only identifies subsystems; it no longer describes how they communicate. That moved into Phase 7, renamed from "Architecture Style" to "Architecture and Integrations", which now covers both architecture style and cross-subsystem communication/integrations (with the system diagram). |
| 1.4.0 | It's now a hard requirement, enforced directly in the `scan-phase` agent definition, that every phase from Phase 5 onward uses the Phase 4 navigation map as the primary index for what to ingest from the codebase, and never reads anything under a directory the user marked `In Scope: no`. Previously this was only followed when a phase's own instruction file asked for it. |
| 1.3.0 | Phase 15's findings (Risks & Issues, and Gaps) are now each assigned a unique finding number, with a summary table (ordered most critical first) added above the detailed list. Later phases, including the roadmap (Phase 16), now cite findings by this number instead of only by source phase file. |
| 1.2.0 | Phase 4's Directory Map is now a table with an `In Scope` column (default `yes`); the scan pauses after Phase 4 for the user to review and exclude directories before Phase 5 starts. Excluded directories are skipped by every later phase, as a finer-grained complement to Phase 2's file/pattern exclusions. Phase 2 (formerly "Scoping") is renamed "Exclusions" to reflect that narrower role. |
| 1.1.0 | Modernization goals are now gathered as their own first phase (Phase 1), before Scoping, instead of being folded into the roadmap phase. Phase numbering now starts at 1 instead of 0. |
| 1.0.0 | Initial version. |
