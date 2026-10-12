# Phase 4: Subsystems

## Goal
Identify the distinct subsystems in the codebase: independently deployable or runnable
units (services, applications, jobs, libraries published separately) — the structural
building blocks, as opposed to business meaning (that's Phase 5, Domains) or how they
communicate (that's Phase 6, Architecture and Integrations).

## Inputs
- `02-navigation-map.md` (scope contract — skip any Directory Map row marked `In Scope: no`
  and anything matching an Exclusions row marked `Exclude: yes`)
- `03-tech-stack.md`

## Output
Write `04-subsystems.md` with these sections:

```
# Phase 4: Subsystems

## Summary
<2-4 sentences: how many subsystems, monorepo vs. multi-repo shape, overall topology>

## Subsystem Inventory
For each subsystem:
### <Subsystem name>
- **Responsibility:** what it does, one or two sentences
- **Location:** root path(s) in the codebase
- **Tech:** which stack elements from Phase 3 it uses

## Uncertain Boundaries
Note any case where subsystem boundaries were ambiguous (e.g. a shared library that
might be its own subsystem or might just be internal utility code) and how you decided.
```

## Evidence Rules
Every subsystem must cite the navigation-map entries or specific files that justify
treating it as a separate unit (its own manifest/build file, its own entry point, its
own deployment config).
