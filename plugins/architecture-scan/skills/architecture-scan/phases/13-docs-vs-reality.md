# Phase 13: Documentation vs. Reality

## Goal
Compare the documentation provided as scan input against what Phases 2–12 actually
found in the code. Flag documentation that is stale, missing, or contradicts observed
reality — and separately flag places where the code implements something with no
corresponding documentation at all.

## Inputs
- Documentation the navigation map points to (there is no predetermined docs
  location — use whatever directories/files `02-navigation-map.md` identified as
  documentation, wherever they live within the scanned folder — skipping any Directory
  Map row marked `In Scope: no` and anything matching an Exclusions row marked
  `Exclude: yes`)
- `02-navigation-map.md`, `03-tech-stack.md`, `04-subsystems.md`, `05-domains.md`,
  `06-architecture-and-integrations.md`, `07-code-quality.md`, `08-test-coverage.md`,
  `09-security-posture.md`, `10-cicd-maturity.md`, `11-operational-readiness.md`,
  `12-data-architecture.md`

## Output
Write `13-docs-vs-reality.md` with these sections:

```
# Phase 13: Documentation vs. Reality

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
2–12) with no corresponding documentation found. Prioritize by how much a new engineer
would need this to safely make changes.

## Documentation Coverage Gaps
If the navigation map found little or no relevant documentation anywhere in the
scanned folder, state that plainly as a finding — little or no documentation is
itself a maturity signal.
```

## Migration Mode (only when the dispatch prompt says migration mode is enabled)
Add this section to the end of the output file (without migration mode, omit it):

```
## Migration Notes
Documentation that a migrating engineer or coding agent would be misled by: every
"Contradicted or Stale" row that concerns behavior, contracts (APIs, messages, data
formats), or configuration, restated as one line each with "the code is the
specification here" and the evidence. Also list behavior-relevant areas found in
Undocumented that the migration phases must specify from code alone.
```

## Evidence Rules
Every "Contradicted or Stale" row must cite both the specific documentation location
and the specific prior-phase file/finding that contradicts it. Do not flag a doc as
stale based on your own assumption about what "should" be true — only based on what an
earlier phase actually found and cited. If you find a contradiction no prior phase
reported, you may read the code in scope to confirm it: cite the code `path:line`
directly and mark the row "new in this phase". Never cite a prior-phase section or
finding that does not contain the claim.
