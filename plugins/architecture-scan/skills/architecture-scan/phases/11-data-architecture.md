# Phase 11: Data Architecture

## Goal
Identify data stores in use, schema/migration approach, cross-subsystem data flow, and
any visible handling of sensitive or personal data (PII).

## Inputs
- `02-navigation-map.md`
- `03-subsystems.md`
- `04-domains.md`

## Output
Write `11-data-architecture.md` with these sections:

```
# Phase 11: Data Architecture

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

## Evidence Rules
Every data store must cite the connection/config file or ORM/migration file that
defines it. Cross-subsystem flow claims must cite the specific code on both ends where
possible (writer and reader), not just an assumption based on naming similarity.

Any claim that cannot be backed by a `path:line` citation must be explicitly marked `(inference)`.
