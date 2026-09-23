# Phase 14: Upgrade Roadmap

## Goal
Synthesize everything found in Phases 0–13 into the upgrade-roadmap report. Do not
open the codebase or documentation directly — every claim in your output must trace
back to something a prior phase file already stated and cited. If you find you need
information no prior phase captured, note it as a limitation in your output rather
than going to read the code yourself. The roadmap must also state an explicit
recommendation on whether to evolve, rebuild, or take a hybrid approach, per the design
spec.

The recommendation and prioritization must also be weighed against the organization's
stated modernization goals in `goals.md` — a technically sound finding can still be
de-prioritized, re-scoped, or reframed if it doesn't serve those goals, and a goal can
surface priorities that pure technical findings wouldn't (e.g. a goal to "optimize for
agentic engineering" pulls test coverage and documentation gaps higher up the list even
if they're not the most severe findings in isolation).

## Inputs
All prior phase output files in the scan folder: `00-scoping.md`, `01-tech-stack.md`,
`02-navigation-map.md`, `03-subsystems.md`, `04-domains.md`, `05-architecture-style.md`,
`06-code-quality.md`, `07-test-coverage.md`, `08-security-posture.md`,
`09-cicd-maturity.md`, `10-operational-readiness.md`, `11-data-architecture.md`,
`12-docs-vs-reality.md`, `13-findings.md`, plus `goals.md` (the organization's
modernization goals, gathered and clarity-reviewed by the orchestrator before this
phase runs).

## Output
Write `14-upgrade-roadmap.md`:

```
# Upgrade Roadmap

## Summary
<2-4 sentences: overall direction — what would move this codebase furthest toward
being future-proof and maintainable, in light of the stated modernization goals>

## Modernization Goals
List the goals from `goals.md` verbatim (or lightly summarized if long), each with a
one-line note on how it shapes the recommendation below (e.g. which quick
wins/medium-term/structural items it promotes, demotes, or reframes).

## Modernization Approach
State an explicit recommendation: evolve the existing codebase incrementally, rebuild it
completely (optionally AI-assisted), or a hybrid — evolving some subsystems while
rebuilding others. Give a per-subsystem recommendation if subsystems differ enough to
warrant different approaches. Justify the recommendation using Phase 1 (tech stack
currency), Phase 6 (code quality), and Phase 5 (architecture style) findings — cite
which of those files' conclusions drove the choice — and state how the goals in
`goals.md` confirmed, tempered, or overrode that technical justification.

## Quick Wins (low effort, meaningful impact)
Numbered list. Each item references the risk/gap it addresses (from
13-findings.md), gives a concrete next step, and notes which stated goal(s) it serves
(or "not goal-driven" if it's included purely on technical merit).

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
no prior phase captured. The exception is `goals.md`: cite it by filename for goal
claims, but it needs no `path:line` — it's the organization's input, not a codebase
observation.

Any claim that cannot be backed by a `path:line` citation must be explicitly marked
`(inference)`.
