# Phase 6: Architecture and Integrations

## Goal
Determine the architecture style(s) in use — per subsystem and overall — e.g. layered
monolith, modular monolith, microservices, event-driven, CQRS, hexagonal/ports-and-
adapters, or a mix — and identify how the subsystems found in Phase 4 communicate and
integrate with each other (HTTP, message queue, shared database, shared library
import, etc.). Do not force-fit a single label if the codebase is genuinely mixed.

## Inputs
- `02-navigation-map.md` (scope contract — skip any Directory Map row marked `In Scope: no`
  and anything matching an Exclusions row marked `Exclude: yes`)
- `04-subsystems.md`
- `05-domains.md`

## Output
Write `06-architecture-and-integrations.md` with these sections:

```
# Phase 6: Architecture and Integrations

## Summary
<2-4 sentences: dominant style(s), whether it's applied consistently, and the overall
shape of how subsystems integrate>

## Per-Subsystem Architecture
For each subsystem from Phase 4, name its architecture style and the specific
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

## Migration Mode (only when the dispatch prompt says migration mode is enabled)
Every communication link must be evidenced at both ends (the calling/publishing code and
the handling/consuming code), and must name the transport details visible in code
(route, exchange/queue/routing key, message type). Record any language- or
framework-specific serialization or type-name mechanism seen on an integration path
(e.g. a message type header holding a class name) — Phase 17 builds on it. Describe
error and acknowledgement behavior per consumer, not as one pattern for all. Any link or
detail still marked `(inference)` must be verified from the code whenever the code can
settle it; list it as an open question only if it needs the running system, material
outside scope, or a user decision.

Add this section to the end of the output file:

```
## Migration Open Questions
| Item | Why it matters for the migration | What must be checked to resolve it |
|---|---|---|
```

Write "None" under the heading if every such claim was verified. Without migration mode,
neither this rule nor this section applies.

## Evidence Rules
Every style label and every communication link must cite the specific structural
evidence (`path:line` or directory structure from the nav map) that supports it — not
just a vibe. If a codebase claims a style in its documentation that the code doesn't
support, note the mismatch (feeds Phase 13).
