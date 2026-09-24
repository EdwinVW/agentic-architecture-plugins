# Phase 14: Documentation vs. Reality

## Goal
Compare the documentation provided as scan input against what Phases 3–13 actually
found in the code. Flag documentation that is stale, missing, or contradicts observed
reality — and separately flag places where the code implements something with no
corresponding documentation at all.

## Inputs
- Documentation the navigation map points to (there is no predetermined docs
  location — use whatever directories/files `03-navigation-map.md` identified as
  documentation, wherever they live within the scanned folder)
- `03-navigation-map.md`, `04-tech-stack.md`, `05-subsystems.md`, `06-domains.md`,
  `07-architecture-and-integrations.md`, `08-code-quality.md`, `09-test-coverage.md`,
  `10-security-posture.md`, `11-cicd-maturity.md`, `12-operational-readiness.md`,
  `13-data-architecture.md`

## Output
Write `14-docs-vs-reality.md` with these sections:

```
# Phase 14: Documentation vs. Reality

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
3–13) with no corresponding documentation found. Prioritize by how much a new engineer
would need this to safely make changes.

## Documentation Coverage Gaps
If the navigation map found little or no relevant documentation anywhere in the
scanned folder, state that plainly as a finding — little or no documentation is
itself a maturity signal.
```

## Evidence Rules
Every "Contradicted or Stale" row must cite both the specific documentation location
and the specific prior-phase file/finding that contradicts it. Do not flag a doc as
stale based on your own assumption about what "should" be true — only based on what an
earlier phase actually found and cited.
