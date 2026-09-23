# Phase 12: Operational Readiness

## Goal
Assess evidence of observability (structured logging, metrics, tracing), monitoring/
alerting configuration, and health-check/readiness endpoints per subsystem.

## Inputs
- `03-navigation-map.md`
- `05-subsystems.md`
- `11-cicd-maturity.md`

## Output
Write `12-operational-readiness.md` with these sections:

```
# Phase 12: Operational Readiness

## Summary
<2-4 sentences: overall operational maturity impression>

## Per-Subsystem Observability
| Subsystem | Structured logging? | Metrics? | Tracing? | Health/readiness endpoint? | Evidence |
|---|---|---|---|---|---|

Use "NONE FOUND" explicitly where applicable — do not leave cells blank.

## Monitoring & Alerting Configuration
Describe any monitoring dashboards, alert rules, or SLO/SLA definitions found in the
repo itself (config-as-code) — do not speculate about external tools that might exist
outside the codebase.

## Positive Observations
Good observability practices found: consistent structured logging, meaningful health
checks, useful metrics instrumentation.
```

## Evidence Rules
Every "yes" in the table needs `path:line` evidence (a logging call, a metrics
instrumentation library import and its usage, a health-check route definition). Every
"NONE FOUND" must state what was checked.

Any claim that cannot be backed by a `path:line` citation must be explicitly marked `(inference)`.
