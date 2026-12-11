# Phase 5: Domains

## Goal
Identify the distinct business/functional domains represented in the codebase — the
meaning-level grouping, independent of subsystem/deployment boundaries. A domain can
span multiple subsystems, or several domains can live inside one subsystem.

## Inputs
- `02-navigation-map.md` (scope contract — skip any Directory Map row marked `In Scope: no`
  and anything matching an Exclusions row marked `Exclude: yes`)
- `04-subsystems.md`
- Any documentation the navigation map points to (there is no predetermined docs
  location — use whatever directories/files `02-navigation-map.md` identified as
  documentation; read what exists, and if none of it is domain-relevant, say so rather
  than fabricating documentation content)

## Output
Write `05-domains.md` with these sections:

```
# Phase 5: Domains

## Summary
<2-4 sentences: how domain boundaries relate to subsystem boundaries — aligned,
crosscutting, unclear>

## Domain Inventory
For each domain:
### <Domain name>
- **Scope:** what business capability this domain covers
- **Lives in:** which subsystem(s)/directories implement it, with paths
- **Source:** whether this domain was named in provided documentation, inferred from
  code structure (e.g. directory/module naming), or both

## Domains Suggested by Docs but Not Found in Code (or vice versa)
Flag mismatches here — this is raw input for Phase 13 (Docs vs. Reality), so be
explicit and specific rather than vague.
```

## Migration Mode (only when the dispatch prompt says migration mode is enabled)
Every subsystem from `04-subsystems.md` must map to at least one domain — auxiliary
subsystems (audit, notification, simulators, scheduled jobs) included; give one its own
domain rather than leaving it unmapped. Any claim marked `(inference)` about a domain's
boundary, ownership, or the code that implements it must be verified (read the code in
scope and cite `path:line`) whenever the code can settle it; list it as an open
question only if it needs the running system, material outside scope, or a user
decision.

Add this section to the end of the output file:

```
## Migration Open Questions
| Item | Why it matters for the migration | What must be checked to resolve it |
|---|---|---|
```

Write "None" under the heading if every such claim was verified. Without migration mode,
neither this rule nor this section applies.

## Evidence Rules
Every domain-to-code mapping must cite specific `path:line` locations from the
navigation map or source files — not just a directory name. If a domain is asserted
purely from documentation with no corresponding code found, mark it `(inference)`
rather than presenting it as confirmed.
