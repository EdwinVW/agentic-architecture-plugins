# Phase 11: CI/CD Maturity

## Goal
Determine how the codebase is built, tested, and deployed. If no CI/CD configuration
or documentation describing build/deploy process can be found anywhere in scope, this
MUST be explicitly flagged as a gap in this report — never silently omitted.

## Inputs
- `04-navigation-map.md` (Build & Deploy Configuration Locations section)
- `05-subsystems.md`
- `03-tech-stack.md`

## Output
Write `11-cicd-maturity.md` with these sections:

```
# Phase 11: CI/CD Maturity

## Summary
<2-4 sentences: overall CI/CD maturity, or an explicit statement that no CI/CD
evidence was found>

## Pipeline Inventory
| Subsystem | CI tool/config found | Build steps | Test execution in pipeline? | Deploy mechanism | Location |
|---|---|---|---|---|---|

If no configuration is found for a subsystem, write "NONE FOUND" in that row rather
than leaving it blank or omitting the subsystem.

## Gaps
Explicitly list: missing CI for any subsystem, no automated deployment found, no
evidence of environment promotion (dev/test/prod), no rollback mechanism found, etc.

## Positive Observations
Well-configured pipelines, good separation of build/test/deploy stages, evidence of
automated quality gates.
```

## Evidence Rules
Every pipeline claim must cite the actual config file (`path:line` for specific steps).
A "NONE FOUND" conclusion must state what locations were checked (standard CI config
paths for the detected tech stack, plus anything the navigation map flagged) so the gap
is verifiable, not just asserted.

Any claim that cannot be backed by a `path:line` citation must be explicitly marked `(inference)`.
