# Phase 8: Code Quality

## Goal
Assess code quality signals: internal consistency, complexity hot spots, duplication,
adherence to stated or inferred conventions, and presence/configuration of linting or
static analysis tooling. Sample representative files per subsystem rather than reading
the entire codebase.

## Inputs
- `04-navigation-map.md`
- `05-subsystems.md`

## Output
Write `08-code-quality.md` with these sections:

```
# Phase 8: Code Quality

## Summary
<2-4 sentences: overall impression, and whether quality is consistent across
subsystems>

## Tooling Present
List linting/formatting/static-analysis configuration found (or explicitly note none
found), with file paths.

## Findings
| # | Finding | Severity (Low/Medium/High) | Evidence | Scope (one file / pattern across codebase) |
|---|---|---|---|---|

## Positive Observations
Things done well: consistent patterns, clear separation of concerns, good naming,
well-factored modules. This report feeds a customer-facing risk report that leads with
positives — capture them here, don't only hunt for problems.
```

## Evidence Rules
Every finding needs `path:line` (or a line range). For a finding that describes a
pattern repeated across many files, cite at least three representative locations
rather than a single example generalized without support.

Any claim that cannot be backed by a `path:line` citation must be explicitly marked `(inference)`.
