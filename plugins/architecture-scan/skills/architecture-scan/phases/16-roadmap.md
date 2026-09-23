# Phase 16: Upgrade Roadmap

## Goal
Synthesize everything found in Phases 2–15 into the upgrade-roadmap report. Do not
open the codebase or documentation directly — every claim in your output must trace
back to something a prior phase file already stated and cited. If you find you need
information no prior phase captured, note it as a limitation in your output rather
than going to read the code yourself. The roadmap must also state an explicit
recommendation on whether to evolve, rebuild, or take a hybrid approach, per the design
spec.

The recommendation and prioritization must also be weighed against the organization's
stated modernization goals in `01-goals.md` — a technically sound finding can still be
de-prioritized, re-scoped, or reframed if it doesn't serve those goals, and a goal can
surface priorities that pure technical findings wouldn't (e.g. a goal to "optimize for
agentic engineering" pulls test coverage and documentation gaps higher up the list even
if they're not the most severe findings in isolation).

## Inputs
All prior phase output files in the scan folder: `02-exclusions.md`, `03-navigation-map.md`,
`04-tech-stack.md`, `05-subsystems.md`, `06-domains.md`, `07-architecture-and-integrations.md`,
`08-code-quality.md`, `09-test-coverage.md`, `10-security-posture.md`,
`11-cicd-maturity.md`, `12-operational-readiness.md`, `13-data-architecture.md`,
`14-docs-vs-reality.md`, `15-findings.md`, plus `01-goals.md` (the organization's
modernization goals, gathered and clarity-reviewed by the orchestrator before this
phase runs).

## Output
Write `16-upgrade-roadmap.md`:

```
# Upgrade Roadmap

## Summary
<2-4 sentences: overall direction — what would move this codebase furthest toward
being future-proof and maintainable, in light of the stated modernization goals>

## Modernization Goals
List the goals from `01-goals.md` verbatim (or lightly summarized if long), each with a
one-line note on how it shapes the recommendation below (e.g. which quick
wins/medium-term/structural items it promotes, demotes, or reframes).

## Modernization Approach
State an explicit recommendation: evolve the existing codebase incrementally, rebuild it
completely (optionally AI-assisted), or a hybrid — evolving some subsystems while
rebuilding others. Give a per-subsystem recommendation if subsystems differ enough to
warrant different approaches. Justify the recommendation using Phase 4 (tech stack
currency), Phase 8 (code quality), and Phase 7 (architecture and integrations) findings — cite
which of those files' conclusions drove the choice — and state how the goals in
`01-goals.md` confirmed, tempered, or overrode that technical justification.

## Quick Wins (low effort, meaningful impact)
Numbered list. Each item references the risk/gap it addresses by its finding number
(e.g. "Addresses F3, from 15-findings.md"), gives a concrete next step, and notes
which stated goal(s) it serves (or "not goal-driven" if it's included purely on
technical merit).

## Medium-Term (requires planning, moderate effort)
Same structure as Quick Wins.

## Structural (requires architectural change or significant investment)
Same structure as Quick Wins.

## Sequencing Notes
Call out any dependencies between recommendations (e.g. "introduce CI before
increasing test coverage requirements, otherwise coverage can't be enforced").
```

## Evidence Rules
Every item must be traceable to a specific prior phase file (cite it by filename) and,
through that file, to a `path:line` in the codebase. Do not introduce new findings that
no prior phase captured. The exception is `01-goals.md`: cite it by filename for goal
claims, but it needs no `path:line` — it's the organization's input, not a codebase
observation.

Any claim that cannot be backed by a `path:line` citation must be explicitly marked
`(inference)`.
