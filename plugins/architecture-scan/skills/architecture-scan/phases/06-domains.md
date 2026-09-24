# Phase 6: Domains

## Goal
Identify the distinct business/functional domains represented in the codebase — the
meaning-level grouping, independent of subsystem/deployment boundaries. A domain can
span multiple subsystems, or several domains can live inside one subsystem.

## Inputs
- `03-navigation-map.md`
- `05-subsystems.md`
- Any documentation the navigation map points to (there is no predetermined docs
  location — use whatever directories/files `03-navigation-map.md` identified as
  documentation; read what exists, and if none of it is domain-relevant, say so rather
  than fabricating documentation content)

## Output
Write `06-domains.md` with these sections:

```
# Phase 6: Domains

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
Flag mismatches here — this is raw input for Phase 14 (Docs vs. Reality), so be
explicit and specific rather than vague.
```

## Evidence Rules
Every domain-to-code mapping must cite specific `path:line` locations from the
navigation map or source files — not just a directory name. If a domain is asserted
purely from documentation with no corresponding code found, mark it `(inference)`
rather than presenting it as confirmed.
