# Migration Traceability Reference

Shared reference for the migration phases (16–21). It defines the stable ID formats, the shared vocabularies, the shape of every machine-readable companion file, and the schema of `migration-index.json`. Every migration phase must follow it exactly so that IDs issued in one phase resolve in every later phase, in the index, and in the target repository's own tracking.

This file is not a phase instruction file and produces no output of its own. The orchestrator passes its absolute path to every migration-phase dispatch.

## ID formats

| ID | Issued by | Meaning | Example |
|---|---|---|---|
| `FR-<DOMAIN>-NNN` | 16 | Functional requirement (observed behavior) in one domain | `FR-WORKSHOP-007` |
| `NFR-NNN` | 16 | Non-functional requirement observed in the code/config | `NFR-004` |
| `OQ-<PP>-NNN` | 16–19 (`<PP>` = issuing phase number) | Open question that blocks a `verified` statement, or a runtime fact static analysis cannot settle | `OQ-17-004` |
| `CT-REST-NNN` | 17 | One HTTP/REST (or gRPC/SOAP) operation | `CT-REST-003` |
| `CT-MSG-NNN` | 17 | One message/event/command type on a broker or bus | `CT-MSG-011` |
| `CT-PERSIST-NNN` | 17 | A persisted format another version must read/write | `CT-PERSIST-002` |
| `CT-OTHER-NNN` | 17 | Any other compatibility constraint (files, emails, URLs, UI contracts) | `CT-OTHER-001` |
| `TS-NNN` | 18 | Existing test reusable as a portable behavior specification | `TS-021` |
| `CHR-NNN` | 18 | Characterization test to write (behavior with no test coverage) | `CHR-009` |
| `ACC-NNN` | 18 | Existing end-to-end scenario reusable as an acceptance test | `ACC-002` |
| `CAP-NNN` | 18 | Runtime recording the user must capture (golden master / contract) | `CAP-004` |
| `CFG-NNN` | 19 | Configuration key, env var, port, queue/topic, schedule, or runtime assumption | `CFG-030` |
| `EXT-NNN` | 19 | External integration (SMTP, payment provider, third-party API, etc.) | `EXT-002` |
| `MAP-NNN` | 19 | Source-construct → target-construct mapping row | `MAP-015` |
| `MU-NN` | 20 | Migration unit | `MU-03` |
| `WP-NN` | 21 | Agent work package | `WP-07` |
| `OQ-21-NNN` | target repository | Open question raised while executing a work package (recorded in the target repository's open-questions file, never in this scan) | `OQ-21-003` |

`<DOMAIN>` is a short uppercase code (letters/digits only, max 12 characters) that Phase 16 assigns to each domain from `05-domains.md` and lists in its Domain Codes table. Finding numbers `F1`, `F2`, … are issued by `14-findings.md` and reused as-is.

### ID stability rules (all migration phases)

- Number sequentially per prefix, zero-padded (`NNN` = 3 digits, `NN` = 2 digits), starting at 1.
- On a revision dispatch, keep every ID already present in the existing output for the same item. Never renumber. New items take the next free number for their prefix. An item that is removed keeps its ID retired: list it under the phase's `Retired IDs` section with the reason, and never reuse the number.
- Never reference an ID that does not exist in the file that issues it. Before finishing, check every referenced upstream ID against its source file.
- Write ID lists out in full in both markdown and JSON (`CT-REST-001, CT-REST-002`); never use ranges such as `CT-REST-001..014` or shorthand such as `FR-WORKSHOP-001, -002`.
- Open-question links run both ways: an `OQ-*` lists in `blocks` every item it blocks, and each of those items lists that `OQ-*` in its `open_questions` (where the item has that field).

## Shared vocabularies

- `confidence`: `verified` (the statement is backed by code the phase read and cited at `path:line`) or `inferred` (marked `(inference)` in the markdown; must link an `OQ-<PP>-NNN`).
- `priority`: `must` (parity required at cutover), `should` (parity expected, a short gap is tolerable), `could` (nice to keep; may be dropped by decision).
- `disposition` (set by Phase 20): `port-as-is`, `fix-before-migration`, `fix-in-target`, `drop`, `undecided`. Phase 20's finding table additionally uses `n/a` for findings that do not affect the migration; `n/a` is never a requirement's disposition.
- `status` (initial value written by Phase 21; updated later by the target project): `not-started`, `in-progress`, `ported`, `parity-verified`, `dropped`.
- `source_refs`: array of strings `path/to/file:line` or `path/to/file:start-end`, relative to the scan's source root — one range per string; never join several ranges with commas (write `a.cs:12` and `a.cs:40-44` as two strings).
- NFR `category` (in `16-functional-spec.json`): one of `health`, `logging`, `resilience`, `concurrency`, `consistency`, `performance`, `security`, `configuration`, `lifecycle`.

## Secrets

No companion file may contain a secret value (password, API key, token, private key, certificate, or the credential part of a connection string). Record the key name and the `path:line` where the value is set; for connection strings record only the shape, e.g. `Server=<host>;Database=Pitstop;User Id=<redacted>;Password=<redacted>`.

## Companion file shapes

All companion files are UTF-8 JSON with a top-level `"schema_version": "1.0"`. Use `null` for an unknown scalar, `[]` for an empty list; never omit a key defined below. Each list item may add a `"notes"` string. `19-platform-inventory.md` has no JSON companion; its `OQ-19-NNN` questions live in its markdown and are carried into the index from there.

### `16-functional-spec.json`

```json
{
  "schema_version": "1.0",
  "domains": [ { "code": "WORKSHOP", "name": "Workshop Management", "subsystems": ["WorkshopManagementAPI"] } ],
  "requirements": [
    {
      "id": "FR-WORKSHOP-001",
      "kind": "functional",
      "category": "use-case | business-rule | validation | calculation | state-transition | error-handling | scheduled | side-effect | authorization | query",
      "domain": "WORKSHOP",
      "subsystems": ["WorkshopManagementAPI"],
      "title": "Plan a maintenance job",
      "statement": "One or two sentences, precise enough to re-implement.",
      "details": { "inputs": [], "outputs": [], "constants": {}, "patterns": {}, "limits": {}, "transitions": [], "errors": [], "side_effects": [], "schedule": null },
      "source_refs": ["src/WorkshopManagementAPI/Domain/WorkshopPlanning.cs:40-62"],
      "confidence": "verified",
      "priority": "must",
      "open_questions": []
    }
  ],
  "open_questions": [ { "id": "OQ-16-001", "question": "…", "blocks": ["FR-WORKSHOP-003"], "how_to_resolve": "read X / ask the team / capture at runtime" } ]
}
```

`kind` is `functional` for `FR-*` IDs and `non-functional` for `NFR-*` IDs (`domain` may be `null` for an NFR). `details` keeps exact literals: regexes verbatim, numeric limits and constants with units, enum values verbatim, error messages/codes verbatim.

### `17-contracts.json`

```json
{
  "schema_version": "1.0",
  "rest": [
    {
      "id": "CT-REST-001", "subsystem": "…", "method": "POST", "route": "/api/workshopplanning/{planningDate}/jobs",
      "auth": "none | scheme + policy/role", "request": { "content_type": "application/json", "schema": {} },
      "responses": [ { "status": 201, "when": "…", "schema": {} } ],
      "consumers": ["…"], "requirements": ["FR-…"], "source_refs": ["…"]
    }
  ],
  "messages": [
    {
      "id": "CT-MSG-001", "name": "CustomerRegistered", "kind": "event | command | other",
      "broker": "…", "exchange": "…", "exchange_type": "…", "routing_key": "…", "queues": ["…"],
      "producer": "…", "consumers": ["…"],
      "serialization": { "format": "json", "property_casing": "PascalCase | camelCase | snake_case | other", "type_discriminator": "where the message type travels (header/property/routing key) and its exact value", "envelope": "…", "date_format": "…", "enum_format": "name | number", "null_handling": "…" },
      "headers": {}, "delivery": { "ack": "…", "retry": "…", "dead_letter": "…", "ordering": "…", "idempotency": "…" },
      "schema": {}, "requirements": ["FR-…"], "source_refs": ["…"]
    }
  ],
  "persistence": [
    {
      "id": "CT-PERSIST-001", "store": "…", "what": "event-store payloads | table | document | file", "format": "…",
      "embedded_type_info": "language-specific type names or assembly-qualified names stored in the data, verbatim, or null",
      "writers": ["…"], "readers": ["…"], "schema": {}, "requirements": ["FR-…"], "source_refs": ["…"]
    }
  ],
  "other": [ { "id": "CT-OTHER-001", "description": "…", "constraint": "…", "requirements": ["FR-…"], "source_refs": ["…"] } ],
  "open_questions": [ { "id": "OQ-17-001", "question": "…", "blocks": ["CT-MSG-002"], "how_to_resolve": "…" } ]
}
```

`schema` values are JSON-Schema-like objects (`type`, `properties`, `required`, `format`, `pattern`, `enum`, `items`), with property names spelled exactly as they appear on the wire (after serializer casing rules are applied).

### `18-behavior-baseline.json`

```json
{
  "schema_version": "1.0",
  "test_specs": [ { "id": "TS-001", "test_ref": "tests/…:12-40", "level": "unit | integration | e2e | contract", "framework": "…", "pins": "what behavior the test asserts", "requirements": ["FR-…"], "contracts": ["CT-…"], "portability": "port-as-spec | rewrite | not-portable", "notes": "" } ],
  "characterization_backlog": [ { "id": "CHR-001", "requirements": ["FR-…"], "behavior": "…", "suggested_level": "unit | integration | contract | e2e", "priority": "must | should | could" } ],
  "acceptance": [ { "id": "ACC-001", "source_ref": "…", "scenario": "…", "requirements": ["FR-…"], "contracts": ["CT-…"] } ],
  "runtime_capture": [ { "id": "CAP-001", "what": "…", "why": "…", "contracts": ["CT-…"], "requirements": ["FR-…"], "how": "…", "scrub": "secrets/PII to remove before storing" } ],
  "coverage": [ { "requirement": "FR-…", "covered_by": ["TS-…", "ACC-…"], "backlog": ["CHR-…"], "captures": ["CAP-…"] } ],
  "open_questions": [ { "id": "OQ-18-001", "question": "…", "blocks": ["TS-004"], "how_to_resolve": "…" } ]
}
```

`coverage` has exactly one entry per `FR-*`/`NFR-*` ID in `16-functional-spec.json`, and each entry is exactly derived from the items: `covered_by` = every `TS-*`/`ACC-*` whose `requirements` list the requirement, `backlog` = every such `CHR-*`, `captures` = every such `CAP-*`.

## `migration-index.json` (written by Phase 21)

The single traceability index for the migration. It is derived only from the migration phase outputs (16–21; finding numbers arrive via `20-migration-strategy.md`'s Finding Decisions table); it introduces no new facts.

```json
{
  "schema_version": "1.0",
  "scan_folder": "Scan-YYYY-MM-DD",
  "migration_target": "one-line target from 01-goals.md (or \"unspecified\")",
  "generated_from": ["16-functional-spec.json", "17-contracts.json", "18-behavior-baseline.json", "19-platform-inventory.md", "20-migration-strategy.md", "21-work-packages.md"],
  "summary": {
    "requirements_total": 0, "requirements_verified": 0, "requirements_inferred": 0,
    "requirements_with_existing_tests": 0, "requirements_needing_characterization": 0,
    "contracts_total": 0, "work_packages_total": 0, "open_questions_total": 0
  },
  "requirements": [
    {
      "id": "FR-WORKSHOP-001", "kind": "functional", "title": "…", "domain": "WORKSHOP",
      "priority": "must", "confidence": "verified", "disposition": "port-as-is", "findings": ["F3"],
      "source_refs": ["…"], "contracts": ["CT-REST-001"], "config": ["CFG-004"],
      "tests": { "existing": ["TS-001"], "acceptance": ["ACC-001"], "characterization_backlog": ["CHR-001"], "runtime_capture": ["CAP-001"] },
      "migration_unit": "MU-01", "work_package": "WP-02", "open_questions": [], "status": "not-started"
    }
  ],
  "contracts": [ { "id": "CT-REST-001", "kind": "rest | message | persistence | other", "name": "…", "requirements": ["FR-…"], "work_packages": ["WP-…"], "status": "not-started" } ],
  "migration_units": [ { "id": "MU-01", "name": "…", "subsystems": ["…"], "depends_on": ["MU-…"], "risk": "low | medium | high", "order": 1 } ],
  "work_packages": [ { "id": "WP-01", "migration_unit": "MU-01", "title": "…", "requirements": ["FR-…"], "contracts": ["CT-…"], "tests": ["TS-…", "CHR-…", "ACC-…", "CAP-…"], "config": ["CFG-…"], "depends_on": ["WP-…"], "status": "not-started" } ],
  "open_questions": [ { "id": "OQ-16-001", "question": "…", "blocks": ["FR-…"], "source_file": "16-functional-spec.json" } ]
}
```

Rules:

- Every `FR-*`/`NFR-*` from `16-functional-spec.json` appears exactly once in `requirements`, with exactly one `work_package` unless its `disposition` is `drop` (then `work_package` is `null` and `status` is `dropped`).
- Every `CT-*` from `17-contracts.json` appears exactly once in `contracts` and is assigned to at least one work package.
- Every ID referenced anywhere in the index exists in the file that issues it.
- `summary` counts are computed from the arrays in the same file: `requirements_with_existing_tests` counts requirements with a non-empty `tests.existing` (TS only; acceptance scenarios are not counted), `requirements_needing_characterization` counts those with a non-empty `tests.characterization_backlog`, and `open_questions_total` is the length of `open_questions`.
- During execution the target repository keeps its own working copy of this file; open questions raised there use `OQ-21-NNN` with `source_file` set to the target repository's open-questions file, and `open_questions_total` is recomputed from the array.
- `scripts/validate-migration.py <scan folder>` (next to this skill) checks these rules mechanically.
- Progress is measured by the target project updating `status` fields (e.g. share of `must` requirements in `parity-verified`); the scan itself never sets anything other than `not-started` or `dropped`.
