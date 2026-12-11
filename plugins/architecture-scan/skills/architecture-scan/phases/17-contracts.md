# Phase 17: Contracts and Wire Compatibility (migration mode only)

## Goal
Catalog every contract the migrated system must honor so that old and new implementations can coexist and clients/consumers notice no difference: HTTP/REST (and gRPC/SOAP, if any) operations, messages/events/commands on any broker or bus, persisted formats that another version must read or write, and any other externally observable format. For each, capture the details a re-implementation gets wrong most easily: exact routes and status codes, property names after serializer casing rules, type discriminators, date/enum/null encoding, exchange/queue/routing-key names, headers, and delivery/ack/retry semantics. Language-specific type information embedded in data (e.g. .NET type names or assembly-qualified names in message headers or event-store payloads) must be called out explicitly — it is the most common silent blocker in a cross-stack migration.

This phase only runs when the orchestrator has enabled migration mode.

## Inputs
- `02-navigation-map.md` (scope contract — skip any Directory Map row marked `In Scope: no` and anything matching an Exclusions row marked `Exclude: yes`)
- `01-goals.md` (its `## Migration target` section, especially the coexistence requirement)
- `04-subsystems.md`, `06-architecture-and-integrations.md`, `12-data-architecture.md`, `16-functional-spec.md`, `16-functional-spec.json`
- The `## Migration Open Questions` sections of `06-architecture-and-integrations.md` and `12-data-architecture.md`
- The migration traceability reference (absolute path given in the dispatch prompt) — ID formats and the `17-contracts.json` shape

## Method
1. **REST/RPC:** from the route registrations and handlers in scope, list every operation: method, full route template (including base path and versioning), route/query/header parameters, request body shape, every response status the code can return and when, response body shapes, authentication/authorization requirements, and content negotiation. Derive property names from the serializer configuration in force (default casing, naming policies, custom converters) — read that configuration and cite it. Determine request and response serialization separately: a request body is written by the client's serializer, a response by the server's, and the two can differ.
2. **Messages:** from publisher, consumer/handler, and broker-setup code in scope, list every message type: name, event vs. command, broker, exchange and exchange type, routing key, queue names and bindings, producer, every consumer, serialization format and settings, where the message type travels (header, property, routing key, envelope field) and its exact value, headers, envelope, and delivery semantics (ack mode, prefetch, retry/requeue, dead-lettering, ordering assumptions, idempotency/deduplication). Message field names and types come from the message class plus the serializer settings — cite both. State acknowledgement and error handling per consumer, and mark every field that can be null on the wire as nullable in the schema.
3. **Persistence formats:** for every store from `12-data-architecture.md` that another version must read or write during coexistence or after data migration — event stores, shared tables, document collections, files — record the format, how payloads are serialized, any embedded language/runtime type names (copy them verbatim), and every reader/writer. For an event store or other replayed log, also state the invariants the existing reader enforces on replay (required first event, version numbering, validation that throws): a single row that breaks one makes the existing implementation fail.
4. **Other compatibility constraints:** anything else externally observable that must not change: email templates and subjects, generated file formats, URLs embedded in emails, cookies, CORS policy, UI-facing contracts of a separately deployed front end.
5. Link each contract to the `FR-*` IDs from `16-functional-spec.json` it serves. A contract you find that serves no FR is still recorded, and named in the Summary as a gap in Phase 16.
6. Anything only observable at runtime (broker topology created by infrastructure outside scope, actual header values set by a library default) gets an `OQ-17-NNN` and is listed for runtime capture; never guess a default.

## Output
Write two files: `17-contracts.md` and `17-contracts.json`.

`17-contracts.md`:

```
# Phase 17: Contracts and Wire Compatibility

## Summary
<2-4 sentences: number of REST operations, message types, persistence formats; the biggest wire-compatibility risks for the migration target>

## Serialization Conventions
Per subsystem: serializer library and settings in force (casing, enum format, date format, null handling, polymorphism/type-name handling, custom converters), with evidence. Later sections refer to these instead of repeating them.

## REST/RPC Operations
| ID | Subsystem | Method | Route | Auth | Request (key fields) | Responses (status: meaning) | Consumers | FR IDs | Evidence |
|---|---|---|---|---|---|---|---|---|---|

## Messages and Events
| ID | Name | Kind | Exchange / routing key / queue(s) | Producer | Consumers | Type discriminator (location and exact value) | Delivery (ack/retry/DLQ/ordering/idempotency) | FR IDs | Evidence |
|---|---|---|---|---|---|---|---|---|---|

Follow the table with one short subsection per message (`### CT-MSG-NNN <Name>`) listing every field with its wire name, type, required/optional, and format — the JSON companion carries the same as a schema.

## Persistence Formats Shared Across Versions
| ID | Store | What | Format | Embedded language-specific type info (verbatim) | Writers | Readers | FR IDs | Evidence |
|---|---|---|---|---|---|---|---|---|

## Other Compatibility Constraints
| ID | Constraint | Why it must stay stable | FR IDs | Evidence |
|---|---|---|---|---|

## Coexistence Hazards
Numbered list of specific incompatibilities a naive port to the migration target would introduce (e.g. "consumers dispatch on a `MessageType` header holding the .NET class name — a Go producer must set the identical value"), each citing contract IDs and evidence.

## Open Questions
| ID | Question | Blocks | How to resolve (read / ask / capture at runtime) |
|---|---|---|---|

## Retired IDs
IDs removed in a revision, with the reason. "None" on an initial run.
```

`17-contracts.json`: exactly the `17-contracts.json` shape in the traceability reference, with every `CT-*` and `OQ-17-*` from the markdown. Schemas use wire names (after casing rules).

## Evidence Rules
- Every contract cites `path:line` for where it is defined (route attribute/registration, message class, publisher call, consumer binding, serializer setup). Wire names derived from casing rules cite both the class and the serializer configuration. Anything uncited is marked `(inference)` and linked to an `OQ-17-*`.
- Copy exchange, queue, routing-key, header, route, and type-name strings verbatim — never normalize them.
- Never reproduce a secret value (broker credentials, API keys, tokens): name the setting and its location only.
- Follow the ID stability rules in the traceability reference.

## Self-check (do this before finishing)
1. Every publisher has its consumers listed (or "none found in scope" with what was checked) and every consumer's message has a producer (or an open question).
2. Every ID this phase issues (excluding Retired IDs, which never go into the JSON) appears in both the markdown and the JSON; IDs are unique; every referenced `FR-*` exists in `16-functional-spec.json`.
3. Every cited path is a file you actually opened in scope.
4. The JSON is well-formed (balanced brackets, double-quoted keys, no trailing commas, no comments) and has every key the reference defines.
5. Every schema is self-contained (no `$ref` without a definition in the same file) and marks nullable fields; request and response casing are stated separately for every REST operation.
