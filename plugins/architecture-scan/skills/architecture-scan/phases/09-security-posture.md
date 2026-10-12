# Phase 9: Security Posture

## Goal
Identify security-relevant findings visible from static inspection: secure-coding violations, 
dependencies with known-outdated or unpinned versions (do not attempt a live CVE lookup — 
flag version ranges/absence of lockfiles as a risk instead), secrets or credentials committed 
to the repo, authentication/authorization patterns, and input-handling patterns at trust
boundaries (e.g. API entry points).

## Inputs
- `02-navigation-map.md` (scope contract — skip any Directory Map row marked `In Scope: no`
  and anything matching an Exclusions row marked `Exclude: yes`)
- `03-tech-stack.md`
- `04-subsystems.md`

## Output
Write `09-security-posture.md` with these sections:

```
# Phase 9: Security Posture

## Summary
<2-4 sentences: overall security posture impression>

## Findings
| # | Finding | Severity (Low/Medium/High/Critical) | Evidence | Recommendation |
|---|---|---|---|---|

## Secrets & Credentials Scan
Explicitly state what you checked for (hardcoded API keys/passwords/connection
strings/tokens in source, config, or history-adjacent files) and what you found, even
if the answer is "none found in the files scanned."

## Authentication & Authorization Patterns
Describe what mechanism(s) are used, where they're enforced, and any trust boundaries
where enforcement looked inconsistent or absent.

## Positive Observations
Security practices done well (e.g. secrets externalized to environment/vault, consistent
authorization middleware, dependency pinning in place).
```

## Evidence Rules
Every finding needs `path:line`. Do not claim a vulnerability exists in a specific
dependency version without citing the manifest/lockfile line that pins that version —
if you can't verify the exact version, say so and flag it as an open question rather
than asserting a CVE.
