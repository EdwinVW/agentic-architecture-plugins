# Phase 12: Documentation vs. Reality

## Goal
Compare the documentation provided as scan input against what Phases 1–11 actually
found in the code. Flag documentation that is stale, missing, or contradicts observed
reality — and separately flag places where the code implements something with no
corresponding documentation at all.

## Inputs
- Documentation under `docs_path`
- `01-tech-stack.md`, `02-navigation-map.md`, `03-subsystems.md`, `04-domains.md`,
  `05-architecture-style.md`, `06-code-quality.md`, `07-test-coverage.md`,
  `08-security-posture.md`, `09-cicd-maturity.md`, `10-operational-readiness.md`,
  `11-data-architecture.md`

## Output
Write `12-docs-vs-reality.md` with these sections:

```
# Phase 12: Documentation vs. Reality

## Summary
<2-4 sentences: overall documentation freshness and reliability>

## Confirmed by Code
Documentation claims that the prior phases' findings support — brief list, this shows
what's trustworthy in the docs.

## Contradicted or Stale
| Doc claim | Doc location | What the code actually shows | Evidence (phase file + code path) |
|---|---|---|---|

## Undocumented
Significant subsystems, domains, or architectural decisions found in code (per Phases
1–11) with no corresponding documentation found. Prioritize by how much a new engineer
would need this to safely make changes.

## Documentation Coverage Gaps
If `docs_path` contained little or no relevant documentation at all, state that
plainly as a finding — an empty or sparse docs folder is itself a maturity signal.
```

## Evidence Rules
Every "Contradicted or Stale" row must cite both the specific documentation location
and the specific prior-phase file/finding that contradicts it. Do not flag a doc as
stale based on your own assumption about what "should" be true — only based on what an
earlier phase actually found and cited.

Any claim that cannot be backed by a `path:line` citation must be explicitly marked `(inference)`.
