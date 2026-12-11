# Phase 16: Functional Specification (migration mode only)

## Goal
Describe the system's observable behavior precisely enough that a coding agent can re-implement it in the migration target stack without reading the original code first: per domain, every use case/capability, business rule, validation, calculation/constant, state/lifecycle transition, error/edge-case behavior, scheduled/timer-driven behavior, and side effect — plus the non-functional behavior the code actually implements. Earlier phases describe *what exists*; this phase describes *what it does*. The code is the specification: where documentation and code disagree, specify what the code does and note the disagreement.

This phase only runs when the orchestrator has enabled migration mode. It reads source code directly (scoped by the navigation map), so it is the first phase that must reach statement-level precision rather than structure-level.

## Inputs
- `02-navigation-map.md` (scope contract — skip any Directory Map row marked `In Scope: no` and anything matching an Exclusions row marked `Exclude: yes`)
- `01-goals.md` (its `## Migration target` section: which subsystems are in migration scope)
- `04-subsystems.md`, `05-domains.md`, `06-architecture-and-integrations.md`, `12-data-architecture.md`
- The `## Migration Open Questions` sections of `05-domains.md`, `06-architecture-and-integrations.md`, and `12-data-architecture.md` — resolve their items where they matter for a requirement, or carry them over as `OQ-16-*`
- The migration traceability reference (absolute path given in the dispatch prompt) — ID formats, vocabularies, and the `16-functional-spec.json` shape

## Method
1. Build the domain list from `05-domains.md` and assign each domain a short uppercase code per the traceability reference. Every subsystem in migration scope (per `01-goals.md`; all of `04-subsystems.md` if it says "all" or is silent) must map to at least one domain — including auxiliary subsystems (audit logging, notification, simulators, scheduled jobs). If one maps to none, add it as its own domain rather than dropping it.
2. For each domain, read the code `04-subsystems.md` and `05-domains.md` point to: API handlers/controllers, command and event handlers, domain model/aggregates, validators, services, background jobs/timers, persistence mappings, and — for user-facing subsystems — the UI templates/views and client-side scripts in scope (screens, fields, formats, client-side validation, error and offline pages). Read as deeply as needed to state each behavior exactly — follow calls into helper classes and base classes in scope.
3. Record each behavior as one requirement. Split compound behavior so each requirement is independently testable. Capture literals exactly as the code states them: regexes verbatim, numeric limits and constants with units, enum values, default values, date/time and rounding rules, error messages and error codes, ordering/sorting, and case-sensitivity.
4. For state/lifecycle behavior, list every allowed transition and every transition the code rejects (and how it rejects it).
5. For side effects (messages published, emails sent, files written, external calls), name what is produced, when, and under which condition; the exact wire format belongs to Phase 17 — here, name the side effect and reference it by message/endpoint name, without stating field names, casing, or serialization.
6. Record non-functional behavior that the code or config implements (not aspirations): health checks, logging/correlation, retry/circuit-breaker/timeouts, concurrency control (optimistic locking, versioning, idempotency), transactions/consistency boundaries, caching, pagination limits, startup/shutdown behavior, and configuration validation (exact messages, check order, how missing or empty values are treated).
7. If the code in scope can settle a statement, read it rather than opening a question. Any statement you still could not verify by reading the cited code is `inferred`: mark it `(inference)` and create an `OQ-16-NNN` for it saying exactly what to read, ask, or capture at runtime to settle it. Behavior that only runtime can show (e.g. actual timer cadence from deployment config not in scope) is an open question, not a guess.

## Output
Write two files: `16-functional-spec.md` and `16-functional-spec.json`.

`16-functional-spec.md`:

```
# Phase 16: Functional Specification

## Summary
<2-4 sentences: number of domains and requirements, share verified vs. inferred, and the areas where behavior is least certain>

## Domain Codes
| Code | Domain | Subsystem(s) | Source (05-domains.md section) |
|---|---|---|---|

## Requirements by Domain
One subsection per domain, `### <CODE> — <Domain name>`, containing one table:

| ID | Category | Requirement | Exact details (literals, limits, transitions, errors) | Evidence | Confidence | Priority |
|---|---|---|---|---|---|---|
| FR-WORKSHOP-001 | validation | License number must match the plate format | regex `^[A-Z0-9]{1,3}-[A-Z0-9]{1,3}-[A-Z0-9]{1,3}$`, case-insensitive; on failure HTTP 400 with message "..." | `src/.../Validator.cs:12-20` | verified | must |

Category is one of: use-case, business-rule, validation, calculation, state-transition, error-handling, scheduled, side-effect, authorization, query. Escape a literal `|` inside a table cell as `\|` (the JSON keeps the unescaped literal).

## State Machines
For each entity with a lifecycle: a mermaid `stateDiagram-v2` plus a table of transitions (from, trigger, guard, to, FR ID, evidence). Omit this section's body with "No lifecycle state found" plus what was checked if none exist.

## Scheduled and Timer-Driven Behavior
| ID | What runs | Trigger/cadence | Where configured | Evidence |
|---|---|---|---|---|

## Non-Functional Requirements
| ID | Concern (health, logging, resilience, concurrency, consistency, performance, security) | Observed behavior | Evidence | Confidence |
|---|---|---|---|---|

## Docs vs. Code Disagreements
Behavior where documentation (per `05-domains.md`/`06-architecture-and-integrations.md` or docs read here) says something different from the code. The FR states what the code does; list the disagreement here so Phase 20 can decide.

## Open Questions
| ID | Question | Blocks | How to resolve (read / ask / capture at runtime) |
|---|---|---|---|

## Scope Limitations
Subsystems in migration scope whose code is under an `In Scope: no` row or an `Exclude: yes` pattern, and therefore could not be specified. Never read them; list them here so the user can re-scope.

## Retired IDs
IDs removed in a revision, with the reason. "None" on an initial run.
```

`16-functional-spec.json`: exactly the `16-functional-spec.json` shape in the traceability reference, containing the same domains, every `FR-*`/`NFR-*` from the markdown (scheduled items are FRs with category `scheduled`), and every `OQ-16-*`.

## Evidence Rules
- Every requirement cites `path:line` (or a range) for the code that implements it. A requirement with no citation is `inferred`, marked `(inference)`, and linked to an `OQ-16-*`. Never invent behavior to fill a gap, and never paraphrase a literal (regex, constant, message) — copy it.
- Never reproduce a secret value. If behavior depends on a secret (e.g. an API key), name the config key and its location only.
- Follow the ID stability rules in the traceability reference; on a revision, keep existing IDs for the same behavior.

## Self-check (do this before finishing)
1. Every subsystem in migration scope has at least one FR, or is listed under Scope Limitations.
2. Every ID this phase issues (excluding Retired IDs, which never go into the JSON) appears in both the markdown and the JSON; IDs are unique; every `(inference)` row links an `OQ-16-*` that exists.
3. Every cited path is a file you actually opened in scope.
4. The JSON is well-formed (balanced brackets, double-quoted keys, no trailing commas, no comments) and has every key the reference defines.
5. Every `OQ-16-*` `blocks` list and every requirement's `open_questions` list agree in both directions, in the markdown and the JSON; every `source_refs` string holds one `path:line` or `path:start-end`.
