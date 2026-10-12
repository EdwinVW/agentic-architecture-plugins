# Phase 8: Test Coverage & Strategy

## Goal
Determine whether automated tests exist, what kinds (unit/integration/end-to-end/
contract), their apparent scope, and whether test tooling/CI integration is configured.
Do not attempt to compute an exact coverage percentage unless a coverage report file is
already present in the repo — describe apparent coverage qualitatively otherwise.

## Inputs
- `02-navigation-map.md` (scope contract — skip any Directory Map row marked `In Scope: no`
  and anything matching an Exclusions row marked `Exclude: yes`)
- `03-tech-stack.md`
- `07-code-quality.md`

## Output
Write `08-test-coverage.md` with these sections:

```
# Phase 8: Test Coverage & Strategy

## Summary
<2-4 sentences: test presence and apparent maturity per subsystem>

## Test Inventory
| Subsystem | Test type(s) found | Framework | Location | Apparent scope |
|---|---|---|---|---|

## Gaps
Specific areas with no test coverage found (e.g. a subsystem with source but no test
directory at all) — call this out plainly since untested code is a common finding.

## Positive Observations
Well-tested areas, good test structure/naming, useful test utilities/fixtures found.
```

## Evidence Rules
Every row in the Test Inventory must cite the actual test file(s) or directory found.
"No tests found" for a subsystem must state what was checked (directory searched,
naming conventions tried) so a reader can trust the negative finding.
