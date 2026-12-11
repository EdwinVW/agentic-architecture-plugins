# Phase 19: Configuration, Runtime, and Platform Inventory (migration mode only)

## Goal
Inventory everything the running system depends on outside its business logic, so the migrated implementation can be configured, deployed, and operated identically: configuration keys and environment variables, connection strings (location and shape only), ports, queues/topics, timers/schedules, container and orchestration runtime assumptions, and external integrations. Then identify the source-stack mechanisms with no direct equivalent in the migration target (ORM migrations, dependency injection, resiliency libraries, view engines, serialization quirks, reflection-based conventions, hosted/background services, etc.) and map each source construct to a target construct.

This phase only runs when the orchestrator has enabled migration mode.

## Inputs
- `02-navigation-map.md` (scope contract — skip any Directory Map row marked `In Scope: no` and anything matching an Exclusions row marked `Exclude: yes`; its Build & Deploy Configuration Locations section is the starting index)
- `01-goals.md` (its `## Migration target` section — the target stack and platform)
- `03-tech-stack.md`, `04-subsystems.md`, `06-architecture-and-integrations.md`, `09-security-posture.md`, `10-cicd-maturity.md`, `11-operational-readiness.md`, `12-data-architecture.md`
- `15-upgrade-roadmap.md` (its Migration Considerations and sequencing notes — mapping rows must not contradict them)
- `16-functional-spec.md`, `17-contracts.md` (to link configuration and constructs to requirement and contract IDs)
- The migration traceability reference (absolute path given in the dispatch prompt) — ID formats

## Method
1. **Configuration:** read configuration files (e.g. `appsettings*.json`, `.env` templates, `application.yml`), startup/composition code that reads configuration, Dockerfiles, compose files, Kubernetes/Helm/IaC manifests, and CI variables referenced in pipeline files. For each key: name, purpose, default value (if not secret), per-environment overrides, which subsystem reads it (cite the read site), and whether it is a secret. Also record how the framework layers configuration sources (files, environment variables, command-line arguments) and the exact environment-variable names it reads, so one deployment configuration can serve both stacks.
2. **Runtime:** ports and protocols exposed and consumed, broker topology declared in code or infra, scheduled/timer configuration, container base images and OS assumptions, filesystem paths/volumes, time zone/culture/locale assumptions, resource limits, probes, replica counts, startup ordering/dependencies, and how traffic is routed to instances (service selectors/labels, mesh routing rules) — this decides whether a new instance silently starts receiving traffic.
3. **External integrations:** every system outside the scanned sources that a subsystem calls or is called by (SMTP, payment providers, identity providers, third-party APIs, monitoring backends), with protocol, configuration keys, and the code that calls it.
4. **Source-stack mechanisms:** from `03-tech-stack.md` and the composition/startup code, list every framework or library mechanism the behavior depends on, especially ones that are implicit (convention-based routing, model binding/validation attributes, DI lifetimes, middleware ordering, ORM change tracking and migrations, resiliency policies, background services, view engines, serializer settings and polymorphism, culture-dependent formatting).
5. **Construct mapping:** map each mechanism to the target stack from `01-goals.md`. If the target stack is unspecified, give 2–3 candidate options per row and flag the row `target undecided`. Mark each mapping `direct` (equivalent exists), `adapt` (equivalent exists but behavior differs — say how), or `gap` (no equivalent; something must be built or the behavior changed). Target-side claims are general knowledge, not codebase observations: mark them `(inference)` and link an `OQ-19-NNN` unless the sources in scope already contain target-stack code. A replacement for a message consumer takes over the old consumer's subscription (stop the old one, then consume the same queue/subscription with an identical declaration); never propose a parallel subscription unless duplicate side effects are acceptable.
6. Anything only visible at runtime or outside scope (platform-side secrets, cluster config not in the repo) is an `OQ-19-NNN`, not a guess.

## Output
Write `19-platform-inventory.md` (no JSON companion; the IDs here are carried into `migration-index.json` by Phase 21):

```
# Phase 19: Configuration, Runtime, and Platform Inventory

## Summary
<2-4 sentences: configuration surface size, number of external integrations, and the hardest construct gaps for the migration target>

## Configuration Keys and Environment Variables
| ID | Key / env var | Subsystem(s) | Purpose | Default (non-secret only) | Overrides (where) | Secret? | Read at (path:line) |
|---|---|---|---|---|---|---|---|

## Connection Strings and Endpoints
| ID | Name | Target system | Shape (credentials replaced by `<redacted>`) | Set at (path:line) | Read at (path:line) |
|---|---|---|---|---|---|

## Ports, Queues, Topics, and Schedules
| ID | Kind (port / exchange / queue / topic / schedule) | Name or value | Subsystem(s) | Declared at (path:line) | Contract / FR IDs |
|---|---|---|---|---|---|

## Container and Orchestration Assumptions
| ID | Assumption (base image, OS, volumes, probes, resources, replicas, startup order, time zone/culture) | Subsystem(s) | Evidence |
|---|---|---|---|

## External Integrations
| ID | System | Protocol | Direction | Subsystem(s) | Config keys | Calling code (path:line) | FR / CT IDs |
|---|---|---|---|---|---|---|---|

## Source-Stack Mechanisms Without Direct Equivalent
Short prose per mechanism: what it does implicitly in this codebase and which behavior (FR/CT IDs) depends on it, with evidence. This is the input for the mapping table below.

## Source → Target Construct Mapping
Target: <target stack from `01-goals.md`, or "unspecified — options given">

| ID | Source construct | Where used (path:line) | Target construct (or options) | Fit (direct / adapt / gap) | Behavior differences to preserve or decide | FR / CT IDs |
|---|---|---|---|---|---|---|

## Open Questions
| ID | Question | Blocks | How to resolve (read / ask / capture at runtime) |
|---|---|---|---|

## Retired IDs
IDs removed in a revision, with the reason. "None" on an initial run.
```

## Evidence Rules
- Every source-side row cites `path:line`. Target-side statements are `(inference)` unless backed by target-stack code in scope.
- **Never reproduce a secret value** — passwords, keys, tokens, certificates, or credentials inside connection strings — even if it is committed in plain text (Phase 9 already reports that). Give the key name, the `path:line`, and the shape with `<redacted>` in place of each credential. Non-secret values (port numbers, queue names, timeouts) are copied verbatim, because parity depends on them.
- Use `CFG-*` IDs for configuration keys, connection strings, ports, queues, topics, schedules, and container/orchestration assumptions; `EXT-*` for external integrations; `MAP-*` for mapping rows. Follow the ID stability rules in the traceability reference.

## Self-check (do this before finishing)
1. Every configuration key read in code has a row, and every key defined in config files is either read somewhere (cite it) or noted as unused.
2. Every queue/exchange in `17-contracts.md` has a `CFG-*` row, and every external integration referenced in `06-architecture-and-integrations.md` has an `EXT-*` row.
3. No cell contains a secret value.
4. IDs are unique, and every referenced `FR-*`/`CT-*` exists in its source file.
