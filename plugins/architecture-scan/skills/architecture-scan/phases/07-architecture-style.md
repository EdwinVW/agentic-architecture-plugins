# Phase 7: Architecture Style

## Goal
Determine the architecture style(s) in use — per subsystem and overall — e.g. layered
monolith, modular monolith, microservices, event-driven, CQRS, hexagonal/ports-and-
adapters, or a mix. Do not force-fit a single label if the codebase is genuinely mixed.

## Inputs
- `03-navigation-map.md`
- `05-subsystems.md`
- `06-domains.md`

## Output
Write `07-architecture-style.md` with these sections:

```
# Phase 7: Architecture Style

## Summary
<2-4 sentences: dominant style(s), and whether it's applied consistently>

## Per-Subsystem Architecture
For each subsystem from Phase 5, name its architecture style and the specific
structural evidence for that label (layering visible in directory structure,
dependency direction, presence/absence of a shared database, message-broker usage,
etc.).

## System Diagram
A mermaid diagram (flowchart or C4-style) showing subsystems and their communication,
built from Phase 5's "Communicates with" data.

## Consistency Notes
Where the same style is applied inconsistently across subsystems, or where a style is
partially adopted (e.g. CQRS naming conventions present but commands and queries still
share a model), call it out specifically.
```

## Evidence Rules
Every style label must cite the specific structural evidence (`path:line` or directory
structure from the nav map) that supports it — not just a vibe. If a codebase claims a
style in its documentation that the code doesn't support, note the mismatch (feeds
Phase 14).

Any claim that cannot be backed by a `path:line` citation must be explicitly marked `(inference)`.
