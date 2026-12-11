# Phase 18: Behavior Baseline and Test Portability (migration mode only)

## Goal
Establish how behavioral parity between the original and the migrated system will be proven. Classify every existing automated test as a portable behavior specification (what behavior it pins down, mapped to `FR-*`/`CT-*` IDs) or not; list, per requirement, the behavior with no test coverage as a characterization-test backlog; identify end-to-end scenarios reusable as acceptance tests against both implementations; and specify which golden-master/contract recordings must be captured from the running system. The scan is static: this phase never runs tests or the application — runtime recordings are written as a checklist for the user.

This phase only runs when the orchestrator has enabled migration mode.

## Inputs
- `02-navigation-map.md` (scope contract — skip any Directory Map row marked `In Scope: no` and anything matching an Exclusions row marked `Exclude: yes`)
- `08-test-coverage.md` (test locations and frameworks)
- `16-functional-spec.md`, `16-functional-spec.json`, `17-contracts.md`, `17-contracts.json`
- The Build & Deploy Configuration Locations listed in `02-navigation-map.md`, and the timer/scheduler and consumer code of each subsystem in scope — read them where needed to make capture triggers executable
- The migration traceability reference (absolute path given in the dispatch prompt) — ID formats and the `18-behavior-baseline.json` shape

## Method
1. Using `08-test-coverage.md` as the index, read every test file in scope (unit, integration, end-to-end, contract, and test data builders/fixtures they depend on). For each test (or each tightly related group of tests in one file asserting one behavior), state in one sentence what behavior it pins down, and map it to the `FR-*`/`CT-*` IDs it covers.
2. Classify portability: `port-as-spec` (asserts externally observable behavior; can be re-expressed in the target stack against the same inputs/outputs), `rewrite` (valuable behavior but coupled to source-stack internals — mocks of framework types, reflection, private members), or `not-portable` (tests framework plumbing or implementation detail only). Give the reason for `rewrite`/`not-portable`.
3. Identify end-to-end/UI/API scenario tests that drive the system through its public interfaces; these become `ACC-*` acceptance scenarios that both implementations must pass. Record the preconditions/test data they need.
4. For every `FR-*`/`NFR-*` in `16-functional-spec.json`, decide coverage: covered by `TS-*`/`ACC-*`, or not. Every `must`/`should` requirement without coverage gets a `CHR-*` backlog item stating the exact behavior to characterize and the suggested test level. A requirement with only weak coverage (e.g. happy path only, while the FR lists error cases) gets a `CHR-*` for the uncovered part.
5. For every contract in `17-contracts.json`, and every behavior that only the running system can show (exact serialized payloads, headers, timing/ordering, emails), define a `CAP-*` runtime capture: what to record, from which interface, which scenario triggers it, and how it is used as a golden master or contract test. Every `CT-MSG-*` and `CT-PERSIST-*` with embedded type information needs at least one `CAP-*`. Every trigger must be executable on demand: cite the code that decides when the behavior fires (timers, the date or state a handler selects on) and say how to provoke it; state what the procedure does to other captures and to real external systems (e.g. real e-mails sent) and how to avoid that; and name, per `CAP-*`, the secret locations it touches in its scrub list. Any scrub check you prescribe must detect real values, not masked placeholders such as `****`.

## Output
Write two files: `18-behavior-baseline.md` and `18-behavior-baseline.json`.

`18-behavior-baseline.md`:

```
# Phase 18: Behavior Baseline and Test Portability

## Summary
<2-4 sentences: share of requirements covered by portable tests, size of the characterization backlog, and how many runtime captures are needed before migration can start>

## Portable Test Specifications
| ID | Test (path:line) | Level | Framework | Behavior pinned | FR / CT IDs | Portability | Reason (for rewrite / not-portable) |
|---|---|---|---|---|---|---|---|

## Acceptance Scenarios
| ID | Scenario | Source (path:line) | Preconditions / test data | FR / CT IDs |
|---|---|---|---|---|

## Coverage per Requirement
| Requirement | Priority | Covered by | Characterization backlog | Runtime captures |
|---|---|---|---|---|

One row per `FR-*`/`NFR-*` in `16-functional-spec.json`, in the same order.

## Characterization-Test Backlog
| ID | Requirement(s) | Behavior to pin (inputs → expected outputs, including error cases) | Suggested level | Priority |
|---|---|---|---|---|

## Runtime Capture Checklist (user action)
The scan is static; these recordings must be captured by the user from a running instance of the original system before the corresponding work packages start. Every item is a checkbox:

- [ ] **CAP-001** — <what to record> · Trigger: <scenario> · Interface: <HTTP endpoint / queue / store / mailbox> · Used for: <golden master / contract test for CT-… / FR-…> · Scrub before storing: <secrets, tokens, PII fields to remove or mask>

Close the list with general instructions: record from a non-production environment where possible, store recordings with the target repository's test fixtures, scrub every secret and personal-data value before committing, and note the original system version the recording came from.

## Open Questions
| ID | Question | Blocks | How to resolve (read / ask / capture at runtime) |
|---|---|---|---|

## Retired IDs
IDs removed in a revision, with the reason. "None" on an initial run.
```

`18-behavior-baseline.json`: exactly the `18-behavior-baseline.json` shape in the traceability reference, with every `TS-*`, `ACC-*`, `CHR-*`, `CAP-*`, and `OQ-18-*` from the markdown, and one `coverage` entry per requirement.

## Evidence Rules
- Every `TS-*` and `ACC-*` cites the test's `path:line` range. The behavior-pinned sentence must reflect what the test actually asserts, not what its name suggests — read the assertions.
- "No coverage" for a requirement is a claim of absence: it must follow from having checked the test locations `08-test-coverage.md` lists for that subsystem. If a test location is out of scope, say so instead of claiming absence.
- Never reproduce a secret value, including credentials or tokens found in test fixtures or test configuration — name the location only, and add it to the relevant `CAP-*` scrub list.
- Follow the ID stability rules in the traceability reference.

## Self-check (do this before finishing)
1. Coverage per Requirement has exactly one row per `FR-*`/`NFR-*` in `16-functional-spec.json`, each row is exactly the set of `TS-*`/`ACC-*`/`CHR-*`/`CAP-*` items that link that requirement, and every uncovered `must`/`should` requirement has a `CHR-*`.
2. Every `CT-MSG-*` and `CT-PERSIST-*` with embedded type information has at least one `CAP-*`.
3. Every ID this phase issues (excluding Retired IDs, which never go into the JSON) appears in both the markdown and the JSON; IDs are unique; every referenced `FR-*`/`CT-*` exists in its source file.
4. The JSON is well-formed (balanced brackets, double-quoted keys, no trailing commas, no comments) and has every key the reference defines.
