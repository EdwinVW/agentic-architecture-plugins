# Migration mode — end-to-end test results (1.9.0)

## What was tested

The `architecture-scan` skill at the first 1.9.0 commit of this branch was run through all 21 phases, in migration mode, on [EdwinVW/pitstop](https://github.com/EdwinVW/pitstop). Pitstop is a .NET event-driven microservices sample: three REST APIs, five workers, an event-sourced workshop service, RabbitMQ and SQL Server.

Migration target: Python, with the event-driven shape kept and RabbitMQ and SQL Server retained. .NET and Python services run side by side during a service-by-service strangler migration, so message formats and event-store data must stay compatible.

Method:
- The scan was driven through the skill's own state machine and Phase Review Loop.
- Before each phase was confirmed, independent read-only reviewer agents checked its output against the sources and the phase instruction file.
- Material problems went back to the skill as user feedback, which exercised the revision loop.
- After Phase 6, reviewers tagged findings BLOCKING or NON-BLOCKING, and revisions were capped at 1–3 per phase. Anything left at the cap was fixed by a direct user edit, which the skill allows.
- After Phase 21:
  - A script validated the JSON companions against the traceability reference.
  - A fresh coding agent tried to start WP-01 with only `21-work-packages.md` and `migration-index.json` (the "cold start").

## Numbers

- 27 revision rounds across the 20 subagent-run phases; direct user edits in 19 of them.
- Only Phase 08 had no blocking finding on its first review.
- Migration phases 16–21 needed 2–3 revisions each. Phases 20 and 21 still had blocking findings when the cap of 3 revisions was reached.
- Final `migration-index.json`:
  - 0 validation errors;
  - every requirement maps to exactly one work package, every contract to at least one;
  - test, contract and disposition links match phases 16, 17, 18 and 20 exactly.
- Cold start: the agent could plan WP-01 and rated the handoff 6/10 after one Phase 21 revision. Before that revision it was blocked by pointers to secret-bearing lines and by the lack of a decision owner and write-back protocol.
- Cost: migration-phase dispatches took about 200–300k subagent tokens and 6–15 minutes each.

## First-pass errors that reviewers caught (not the plugin)

- **16:** said tuple fields keep their C# names on the wire (they serialize as `Item1..3`). UI views were unread.
- **17:** HTTP casing was inverted: requests are PascalCase via the client's serializer, responses are camelCase. Event-store replay invariants were missing, and nullability was lost in the JSON schemas.
- **18:** the Runtime Capture Checklist was not executable (trigger timing, procedures that wiped other captures, a scrub check that flagged masked values).
- **19:** the Kubernetes selector/mesh routing contract was missing. It proposed new queue names for replacement consumers.
- **20:**
  - Rolling deployments let old and new consumers overlap.
  - "Non-destructive" live evidence would have mailed a real external address.
  - A repair runbook could desync the event store from published projections.
  - Gates relied on a log line the code never writes.
- **21:** reading lists pointed at committed-secret lines. There was no decision owner or write-back protocol. Some definitions of done could not be met in their wave.

## Defects in the plugin and the change made for each

| Defect observed | Change |
|---|---|
| Full rewrites on revision caused regressions in large migration files: markdown/JSON drift, dropped literals and rows. | `scan-phase` gets `Edit`; revisions update in place and must be compared with the previous version (`agents/scan-phase.md`, `SKILL.md`). |
| Agent handed back known-wrong output, asking the user to fix lines (6×). | Agent rule 11: fix it before finishing. |
| Revision agents copied user feedback as fact, including errors, and fixed one item but not its siblings. | Revision mode: verify feedback claims against the sources; apply a rule to every item it equally affects. |
| The "order findings by severity" rule never reached the subagent. | Agent rule 14. |
| "Verified or listed as an open question" invited deferring questions the code could answer. | Agent rule 13; wording in 05, 06, 12, 16, 19. |
| Named inputs silently skipped (15, 19, 20). | Agent rule 12: read all, or report what was skipped. |
| Glob truncation at 100 results hid directories (k8s manifests, scripts). | Agent rule 15; Phase 2 Step 1. |
| Template limits (e.g. "2-4 sentences") repeatedly exceeded; ID ranges not machine-resolvable. | Shared self-check in `agents/scan-phase.md`; reference forbids ID ranges. |
| 13's evidence rule left no way to cite a new contradiction, so the agent fabricated prior-phase citations. | 13 allows a direct code citation marked "new in this phase". |
| 12 could not see the wire format and called persisted JSON "portable". | 12 takes 06 as input; no "portable" claim without checking serializer settings and types. |
| Request vs. response serialization conflated; nullability lost; replay invariants missing. | 17 Method and Self-check. |
| Runtime captures not executable; no way to provoke timer-driven behavior; side effects of procedures unstated. | 18 may read deploy/timer/consumer code; every trigger must be executable with side effects stated; per-CAP secret locations. |
| No Kubernetes routing contract; config layering missing; 19 contradicted 15's cutover rule. | 19 reads 15; records traffic routing and config layering; replacement consumers take over the existing subscription. |
| Invented, unsafe operational procedures in the strategy. | 20: no-overlap cutover, drain from recorded state, read-only production evidence, never delete consumed data, every operational step grounded or marked inference. |
| Work-package handoff gaps. | 21: decision owner and write-back protocol (`OQ-21-NNN`, working copy of the index); no secret lines in reading lists; wave-aware definitions of done; exemptions for clock-bound and changed-behavior tests; stop-and-ask = union of blocking questions. |
| Ambiguous reference: summary counts, NFR categories, comma-joined `source_refs`, one-way OQ links, coverage derivation. | `references/migration-traceability.md` defines all of them. |
| No mechanical check of companions. | `scripts/validate-migration.py`, run by the orchestrator after 16, 17, 18 and 21 with up to two automated revision rounds. On this test it reports 0 errors on the final scan and catches the known defects in the first-pass files. |
| A finished phase could not be corrected when a later phase found an error in it. | `SKILL.md`: reopening a finished phase, and flagging later phases that may be stale. |

## Not verified

- These changes have **not yet been validated by a fresh end-to-end run**. Re-run the scan on Pitstop (or another system) and compare revision counts and first-pass errors with the numbers above.
- The Runtime Capture Checklist and every `CAP-*` item need a running system and were not executed.
- Target-side framework claims (Python libraries) are unverified proposals, marked as inference by the plugin itself.
- Reviewer verdicts are model judgements. Each finding fed back to the skill was re-checked against the code first, but not every "checked and correct" claim was.
