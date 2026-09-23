# Phase 13: Findings — Risks, Issues, Gaps, and Positives

## Goal
Synthesize everything found in Phases 0–12 into the risks/positives report. Do not
open the codebase or documentation directly — every claim in your output must trace
back to something a prior phase file already stated and cited. If you find you need
information no prior phase captured, note it as a limitation in your output rather
than going to read the code yourself.

## Inputs
All prior phase output files in the scan folder: `00-scoping.md`, `01-tech-stack.md`,
`02-navigation-map.md`, `03-subsystems.md`, `04-domains.md`, `05-architecture-style.md`,
`06-code-quality.md`, `07-test-coverage.md`, `08-security-posture.md`,
`09-cicd-maturity.md`, `10-operational-readiness.md`, `11-data-architecture.md`,
`12-docs-vs-reality.md`.

## Output
Write `13-findings.md`:

```
# Risks, Issues, Gaps, and Positives

## What's Working Well
Lead with this section. Pull every "Positive Observations" entry from prior phases
into one consolidated, de-duplicated list, grouped by theme (architecture, code
quality, testing, security, operations, data). Each item cites its source phase file.

## Risks & Issues
All findings from prior phases, consolidated, de-duplicated, and ordered by severity
(Critical, High, Medium, Low). Each item:
- **Finding:**
- **Severity:**
- **Evidence:** (path:line, carried over from the source phase file)
- **Source:** which phase file this came from

## Gaps
Explicit gaps called out by prior phases (missing CI/CD, missing tests, missing
documentation, missing observability) — list separately from Risks & Issues since a
gap is an absence, not a defect in something that exists.
```

## Evidence Rules
Every item must be traceable to a specific prior phase file (cite it by filename) and,
through that file, to a `path:line` in the codebase. Do not introduce new findings that
no prior phase captured.

Any claim that cannot be backed by a `path:line` citation must be explicitly marked
`(inference)`.
