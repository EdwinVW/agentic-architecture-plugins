# Phase 7: Architecture and Integrations

## Goal
Determine the architecture style(s) in use — per subsystem and overall — e.g. layered
monolith, modular monolith, microservices, event-driven, CQRS, hexagonal/ports-and-
adapters, or a mix — and identify how the subsystems found in Phase 5 communicate and
integrate with each other (HTTP, message queue, shared database, shared library
import, etc.). Do not force-fit a single label if the codebase is genuinely mixed.

## Inputs
- `03-navigation-map.md`
- `05-subsystems.md`
- `06-domains.md`

## Output
Write `07-architecture-and-integrations.md` with these sections:

```
# Phase 7: Architecture and Integrations

## Summary
<2-4 sentences: dominant style(s), whether it's applied consistently, and the overall
shape of how subsystems integrate>

## Per-Subsystem Architecture
For each subsystem from Phase 5, name its architecture style and the specific
structural evidence for that label (layering visible in directory structure,
dependency direction, presence/absence of a shared database, message-broker usage,
etc.).

## Subsystem Communication
For each pair of subsystems that interact, describe how (HTTP, message queue, shared
database, shared library import, etc.), with evidence citing the specific code
(`path:line`) that makes the call, publishes/consumes the message, or shares the
schema — not just "these seem related."

## System Diagram
A mermaid diagram (flowchart or C4-style) showing subsystems and their communication,
built from this phase's Subsystem Communication section.

## Consistency Notes
Where the same style is applied inconsistently across subsystems, or where a style is
partially adopted (e.g. CQRS naming conventions present but commands and queries still
share a model), call it out specifically.
```

## Evidence Rules
Every style label and every communication link must cite the specific structural
evidence (`path:line` or directory structure from the nav map) that supports it — not
just a vibe. If a codebase claims a style in its documentation that the code doesn't
support, note the mismatch (feeds Phase 14).

Any claim that cannot be backed by a `path:line` citation must be explicitly marked `(inference)`.
