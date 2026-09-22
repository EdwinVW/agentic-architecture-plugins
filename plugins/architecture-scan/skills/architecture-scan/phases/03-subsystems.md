# Phase 3: Subsystems

## Goal
Identify the distinct subsystems in the codebase: independently deployable or runnable
units (services, applications, jobs, libraries published separately) — the structural
building blocks, as opposed to business meaning (that's Phase 4, Domains).

## Inputs
- `02-navigation-map.md`
- `01-tech-stack.md`

## Output
Write `03-subsystems.md` with these sections:

```
# Phase 3: Subsystems

## Summary
<2-4 sentences: how many subsystems, monorepo vs. multi-repo shape, overall topology>

## Subsystem Inventory
For each subsystem:
### <Subsystem name>
- **Responsibility:** what it does, one or two sentences
- **Location:** root path(s) in the codebase
- **Tech:** which stack elements from Phase 1 it uses
- **Communicates with:** other subsystems it calls or is called by, and how (HTTP,
  message queue, shared database, shared library import, etc.), with evidence

## Uncertain Boundaries
Note any case where subsystem boundaries were ambiguous (e.g. a shared library that
might be its own subsystem or might just be internal utility code) and how you decided.
```

## Evidence Rules
Every subsystem must cite the navigation-map entries or specific files that justify
treating it as a separate unit (its own manifest/build file, its own entry point, its
own deployment config). Communication between subsystems must cite the specific code
(`path:line`) that makes the call, publishes/consumes the message, or shares the schema
— not just "these seem related."

Any claim that cannot be backed by a `path:line` citation must be explicitly marked `(inference)`.
