# Phase 12: Data Architecture

## Goal
Identify data stores in use, schema/migration approach, cross-subsystem data flow, and
any visible handling of sensitive or personal data (PII).

## Inputs
- `02-navigation-map.md` (scope contract — skip any Directory Map row marked `In Scope: no`
  and anything matching an Exclusions row marked `Exclude: yes`)
- `04-subsystems.md`
- `05-domains.md`
- `06-architecture-and-integrations.md` (integration paths and serialization — in
  migration mode, persisted payloads often share the wire format described there)

## Output
Write `12-data-architecture.md` with these sections:

```
# Phase 12: Data Architecture

## Summary
<2-4 sentences: data store landscape and overall data-flow shape>

## Data Stores
| Store | Type (relational/document/cache/queue/etc.) | Owning subsystem | Schema/migration approach | Evidence |
|---|---|---|---|---|

## Cross-Subsystem Data Flow
Describe how data moves between subsystems (shared database, API calls, events,
batch/ETL). Note any case where multiple subsystems write directly to the same store
without a clear owner — this is a common coupling risk worth flagging explicitly.

## Sensitive Data Handling
Note any fields, tables, or data flows that appear to carry personal or sensitive data,
and whether encryption, masking, or access-control evidence was found around them. If
none of this can be determined from static inspection, say so explicitly.

## Positive Observations
Well-managed migrations, clear data ownership per subsystem, evidence of encryption or
access controls around sensitive data.
```

## Migration Mode (only when the dispatch prompt says migration mode is enabled)
For every data store, state the owner(s), the schema source of truth (migrations,
ORM model, or schema-less), and how stored payloads are serialized — explicitly noting
any language-specific type information persisted in the data (e.g. type or assembly
names in an event store or serialized columns). Do not call a persisted format
portable unless its serializer settings and the types it serializes (e.g. tuples,
polymorphic types, dates) have been checked. Any of these still marked `(inference)`
must be verified from the code whenever the code can settle it; list it as an open
question only if it needs the running system, material outside scope, or a user
decision.

Add this section to the end of the output file:

```
## Migration Open Questions
| Item | Why it matters for the migration | What must be checked to resolve it |
|---|---|---|
```

Write "None" under the heading if every such claim was verified. Without migration mode,
neither this rule nor this section applies.

## Evidence Rules
Every data store must cite the connection/config file or ORM/migration file that
defines it. Cross-subsystem flow claims must cite the specific code on both ends where
possible (writer and reader), not just an assumption based on naming similarity.
