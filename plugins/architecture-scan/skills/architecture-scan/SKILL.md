---
name: architecture-scan
description: Run (or resume) a generic architecture/codebase assessment scan. Use when the user asks to scan, audit, or assess a codebase's architecture, quality, security posture, CI/CD maturity, or wants an upgrade roadmap for a customer engagement — or wants to prepare an agentic migration of the codebase to another tech stack/platform (optional migration mode). Produces markdown reports (plus machine-readable migration artifacts in migration mode) in a resumable Scan-<date> folder.
---

# Architecture Scan Orchestrator

You drive an architecture/codebase scan of 15 core phases (1–15), optionally extended
with 6 migration phases (16–21) when the user opts into migration mode in Phase 1 (see
"Migration mode" below). Phase 1 (Modernization Goals) runs in this conversation
directly. Phases 2–15 — and, in migration mode, 16–21 — each run as one dispatch of the
`scan-phase` subagent, parameterized by an instruction file under this skill's own
`phases/` directory. Every one of those subagent-run phases then goes through the same
in-conversation, iterative review loop before it counts as done: the user reviews the
phase's output, and any issues they raise are fed back into a re-dispatch of the
subagent to update the output — repeating as many rounds as the user needs — until
they confirm the phase is done. See "Phase Review Loop (applies to every subagent-run
phase)" below. Without migration mode, the scan behaves exactly as a 15-phase scan.

## Step 1 — Verify there is something to scan, then find or create the scan folder

This scan always assumes the current working directory already contains everything
that should be scanned — source code, infra-as-code, documentation, reports, or
anything else relevant. There is no separate "codebase path" or "docs path" to
configure; the current folder *is* the scan's entire source of truth.

1. List the current working directory. If it contains nothing at all, or contains
   only pre-existing `Scan-*` folders from earlier runs (i.e. there is no actual
   source material to scan), stop immediately — do not create a scan folder or
   `state.json` — and show the user this warning:

   > No sources found in the current folder. This scan reads everything to assess
   > from the current working directory — place all the material you want scanned
   > (source code, infra-as-code, documentation, reports, etc.) into one folder, then
   > start the scan from inside that folder.

2. Otherwise, look in the current working directory for folders matching `Scan-*`.

- **None found:** determine the folder name to use — `Scan-<YYYY-MM-DD>` (today's date)
  by default. Create that folder now and write an initial `state.json`:

```json
{
  "scan_folder": "Scan-<YYYY-MM-DD>",
  "created": "<ISO 8601 timestamp>",
  "migration": { "enabled": false },
  "phases": {
    "01-goals": { "status": "pending" },
    "02-navigation-map": { "status": "pending" },
    "03-tech-stack": { "status": "pending" },
    "04-subsystems": { "status": "pending" },
    "05-domains": { "status": "pending" },
    "06-architecture-and-integrations": { "status": "pending" },
    "07-code-quality": { "status": "pending" },
    "08-test-coverage": { "status": "pending" },
    "09-security-posture": { "status": "pending" },
    "10-cicd-maturity": { "status": "pending" },
    "11-operational-readiness": { "status": "pending" },
    "12-data-architecture": { "status": "pending" },
    "13-docs-vs-reality": { "status": "pending" },
    "14-findings": { "status": "pending" },
    "15-roadmap": { "status": "pending" }
  }
}
```

  These 15 keys are the **base keys**. `migration.enabled` stays `false` until Phase 1
  decides otherwise. The **migration keys** — `16-functional-spec`, `17-contracts`,
  `18-behavior-baseline`, `19-platform-inventory`, `20-migration-strategy`,
  `21-work-packages`, in that order — are never written here; they are appended only
  when Phase 1 enables migration mode (see "Migration mode").

  Then proceed to Step 2.
- **One found:** read its `state.json`, proceed to Step 2.
- **More than one found:** ask the user which one to resume (list the folder names and
  each one's `created` timestamp from its `state.json`).
- **A found folder's `state.json` has no `migration` field, or its `phases` keys don't
  match what that field implies** (the base keys when `migration.enabled` is `false`;
  the base keys plus all migration keys when it is `true`): it was created by another
  version of this plugin, or is inconsistent, and can't be resumed safely. Tell the
  user so, and offer to start a fresh scan instead (using the same folder-naming rule
  as below).
- **A found folder has every phase `"done"`:** ask the user whether they want to (a) just
  view the existing results (point them to the files listed in Step 2's completion
  message), or (b) start a fresh scan — if they choose fresh, determine the folder name to use as follows: start from `Scan-<YYYY-MM-DD>` (today's
  date); if a folder with that name already exists, append `-2`, `-3`, etc. until you
  find a name that doesn't collide; use that name instead of the default when creating
  the new folder above.

## Step 2 — Run remaining phases

Repeat until every key in `phases` is `"done"`, or a phase fails:

1. Find the first phase key whose status is not `"done"`, in the fixed order: the base
   keys as listed in Step 1, then (in migration mode) the migration keys in the order
   listed there — never in the order keys happen to appear in `state.json`.
2. **If that phase key is `01-goals`:** run "Phase 1 — Modernization Goals" below
   instead of dispatching a subagent, then restart this loop from step 1.
3. **If that phase key's status is `"awaiting_user_review"` or `"revising"`:** run
   "Phase Review Loop (applies to every subagent-run phase)" below instead of dispatching a fresh
   initial run, then restart this loop from step 1.
4. **Otherwise** (status `"pending"`), take the source baseline (see "Source integrity
   check" below), then dispatch the `scan-phase` subagent (via the Agent tool) with a
   prompt giving it:
   - the phase instruction file path: resolve `phases/<phase-key>.md` relative to
     this skill's own base directory
     (the directory containing this SKILL.md file — Claude Code provides this as
     context when the skill is invoked), and pass the resulting absolute path
   - the scan folder's absolute path
   - for `15-roadmap` specifically: also pass the absolute path to `01-goals.md`
   - in migration mode only (`migration.enabled` true), for every phase from
     `02-navigation-map` onward: the literal line `Migration mode: enabled; target:
     <migration.target>`. Without migration mode, never include a migration line —
     phases then produce exactly their non-migration output.
   - for every migration key (`16-…` to `21-…`): also the absolute paths to
     `01-goals.md` and to `references/migration-traceability.md` (resolved relative to
     this skill's base directory, like the phase file)
   Then run the source integrity check (below) before anything else; if it fails, the
   phase is `"failed"` regardless of the subagent's result.
   - **If the subagent succeeds** (its expected output file(s) now exist in the scan
     folder): set the phase's status to `"awaiting_user_review"`, initialize its
     `feedback` field to `[]`, save `state.json`, run "Automated validation (migration
     mode)" below if it applies to this phase, then run "Phase Review Loop" below to
     present the output and ask for review — do not mark the phase `"done"` yet.
   - **If the subagent's final message starts with `PHASE FAILED:`, or its expected
     output file(s) don't exist:** set the phase's status to `"failed"` with an `error`
     field containing the reason, save `state.json`, report the failure to the user, and
     stop the loop. Do not dispatch later phases with missing prerequisite data.
5. When every phase is `"done"`, tell the user the scan is complete and point them to
   `14-findings.md` and `15-upgrade-roadmap.md` in the scan folder. In migration mode,
   also point them to `20-migration-strategy.md`, `21-work-packages.md` (including its
   ready-to-copy `AGENTS.md`/`CLAUDE.md` section), `migration-index.json`, and the
   Runtime Capture Checklist in `18-behavior-baseline.md`, which they must complete
   against the running system before the first work package starts.

## Phase 1 — Modernization Goals (runs here, not as a subagent)

Phase 15's roadmap must weigh its recommendations against the organization's actual
modernization goals, not just technical findings. Gathering those goals needs user
interaction, so it happens here, before any codebase scanning starts — the
`15-roadmap` subagent itself is non-interactive and only reads/writes files. Phase 1
also settles whether the modernization includes migrating to a different tech
stack/platform, which decides whether migration mode (phases 16–21) is enabled.

This phase's status moves through `pending` → `awaiting_user_fill` →
`awaiting_clarity_review` → `done`, rather than the simple pending/done other phases
use, to reflect the multi-turn interaction it requires.

1. **Status `"pending"`:** create `01-goals.md` in the scan folder (template below), set
   `phases["01-goals"].status` to `"awaiting_user_fill"` in `state.json` and save it.
   Tell the user the file was created, ask them to fill in — or edit/remove — the
   example goals with the organization's actual modernization goals, and ask
   explicitly: does the modernization include migrating (part of) the system to a
   different tech stack or platform (e.g. .NET → Go)? If yes, they fill in the
   `## Migration target` section, which enables the migration phases; if no, they
   delete it or write "None". Ask them to tell you when they're done. Then stop; do not
   proceed further in this turn.
2. **Status `"awaiting_user_fill"`:** this only continues once the user signals they've
   filled in `01-goals.md`. Read the file and review each stated goal for clarity — is it
   specific enough to guide a roadmap trade-off (e.g. "lower cloud spend by consolidating
   redundant services" is clear; "be more modern" is not)? Also settle the migration
   answer from the `## Migration target` section:
   - **Filled in** (no `<…>` placeholders left in its target stack line): migration is
     wanted. Review it for clarity like a goal — the target stack (or an explicit
     "undecided — propose options"), the subsystems in migration scope, whether old and
     new must coexist, and at least one measurable success criterion (e.g. "all public
     REST and event contracts wire-compatible during coexistence") are required.
   - **Deleted, or "None"/"no":** migration is not wanted.
   - **Still only placeholders:** the answer is unknown — ask the yes/no migration
     question as one of the clarifying questions.
   If every goal is already clear and the migration answer is settled and clear, or the
   user says to proceed as-is (then an unknown migration answer counts as "no"), run
   "Completing Phase 1" below and continue. Otherwise, set the status to
   `"awaiting_clarity_review"`, ask the user targeted clarifying questions about only
   the unclear goals and/or the migration target, and stop; do not proceed further in
   this turn.
3. **Status `"awaiting_clarity_review"`:** once the user answers, update `01-goals.md`
   with the clarified wording (including the `## Migration target` section). If new
   ambiguity remains, repeat step 2's review (stay in `"awaiting_clarity_review"`). Once
   all goals and the migration answer are clear or the user says to proceed as-is, run
   "Completing Phase 1" below.

**Completing Phase 1:** in one single `state.json` save, set `phases["01-goals"].status`
to `"done"` with a `completed_at` timestamp, and set the top-level `migration` field:
leave it `{ "enabled": false }` if migration is not wanted, or set it to
`{ "enabled": true, "target": "<one line: target stack/platform, or 'unspecified'>" }` if
it is — in which case also append every migration key to `phases`, each as
`{ "status": "pending" }`, in the order listed in Step 1. Writing both in one save means
an interrupted session can never leave migration enabled without its phase keys.

`01-goals.md` template (pre-fill with these examples, adapted/trimmed if obviously
irrelevant to the codebase's domain):

```markdown
# Modernization Goals

Fill in, edit, or remove the examples below with this organization's actual goals for
modernizing this codebase. Be as specific as possible — a goal like "lower
implementation costs by reducing the number of distinct frameworks maintained" is
useful input for a roadmap; "be more modern" is not.

- Lower implementation/maintenance costs (e.g. fewer distinct tech stacks, less
  bespoke infrastructure).
- Optimize for agentic engineering (e.g. codebase structure, tests, and docs that let
  AI coding agents work effectively and safely).
- Reduce time-to-market for new features.
- Improve security/compliance posture (e.g. meeting a specific regulatory
  requirement).
- Reduce vendor or platform lock-in.
- Improve developer experience and onboarding time for new engineers.
- Scale to handle significantly more users/transactions.
- Reduce cloud/infrastructure operating costs.
- Improve system resilience and uptime.
- Ease hiring by moving toward more commonly available skills/technologies.

<!-- Organization-specific goals go here -->

## Migration target

<!-- Only fill this in if the modernization includes migrating (part of) the system to a different tech stack or platform (e.g. .NET -> Go). Filling it in enables the migration phases (16–21): functional specification, contracts, behavior baseline, platform inventory, migration strategy, and agent work packages. If no migration is planned, delete this section or write "None". -->

- **Target stack:** <language/runtime and main frameworks, e.g. "Go 1.23, chi, pgx", or "undecided — propose options">
- **Target platform/hosting:** <e.g. "unchanged: Kubernetes", or the new platform>
- **Subsystems in migration scope:** <"all", or a list>
- **Coexistence:** <must old and new run side by side during the migration (strangler / parallel run), or is a big-bang cutover acceptable?>
- **Success criteria:** <measurable, e.g. "all public REST and event contracts wire-compatible during coexistence; all characterization tests pass against both implementations; cutover by Q3">
- **Constraints / non-goals:** <e.g. "keep RabbitMQ and SQL Server in the first wave", "no functional changes during migration">
```

## Phase Review Loop (applies to every subagent-run phase)

Every phase from `02-navigation-map` through `15-roadmap` — and, in migration mode,
`16-functional-spec` through `21-work-packages` — goes through the same
in-conversation review loop before it counts as `"done"`. Because this review happens
in-conversation, a phase in `"awaiting_user_review"` or `"revising"` can never run in
parallel with another phase, and no later phase may start until it resolves to
`"done"`.

The loop's states, held in `phases[<phase-key>]` in `state.json`:

- `"awaiting_user_review"` — the subagent has (re)written the phase's output file(s)
  and the scan is paused, waiting for the user's review.
- `"revising"` — the user raised issues on the last review round; a re-dispatch of the
  subagent to address them is in flight or about to be.
- `"done"` — the user confirmed the output; the phase is complete.

Each phase's state entry also carries a `feedback` array, one entry per review round
the user raised issues on: `{ "text": "<what the user said>", "requested_at": "<ISO
8601 timestamp>" }`. This is a full history, never overwritten — it lets a resumed
session (after a context reset) see exactly what was already asked for and confirm the
latest output addressed it.

1. **Status `"awaiting_user_review"`:** tell the user the phase's output file(s) were
   (re)built (point to the filename(s)), and ask them to review the content and either
   (for migration phases 16–21, also recommend checking the output against the sources
   with an independent, read-only reviewer before confirming — first drafts of these
   artifacts are most often wrong on exactly the details coexistence depends on: wire
   formats, persisted data, ordering of cutover steps):
   - confirm it's good to proceed — with or without their own direct edits made straight
     to the file in the meantime (this is always allowed, and is the normal way to
     resolve Phase 2's `In Scope` (Directory Map) and `Exclude` (Exclusions) columns,
     though prose feedback works for those just as well); or
   - describe what's wrong or missing, in their own words.
   Then stop the turn; do not proceed further until they respond.
2. **If the user confirms:** for `02-navigation-map` only, first re-read
   `02-navigation-map.md` and check that every Exclusions row marked `no` that names a
   folder is covered by a Directory Map row (the user may have flipped a row from `yes`
   to `no` by direct edit, and that folder was never mapped). If any such folder isn't
   covered, don't mark the phase done — tell the user, and handle it as raised issues
   (step 3) with feedback asking to map the re-included folder(s). In migration mode,
   also check whether any Directory Map row is now `In Scope: no` or any Exclusions row
   marked `yes` covers first-party code of a deployable unit; if so, warn the user that
   the migration phases will not be able to specify or plan that code, and ask them to
   confirm before proceeding. Otherwise (and for
   every other phase), set the phase's status to `"done"` with a `completed_at`
   timestamp, save `state.json`, and continue the Step 2 loop (report a one-line
   progress update, e.g. "Phase 7 (Code Quality) done → 07-code-quality.md").
3. **If the user raises issues:** append `{ "text": "<their feedback, verbatim or
   faithfully summarized>", "requested_at": "<now, ISO 8601>" }` to the phase's
   `feedback` array, set its status to `"revising"`, and save `state.json`. Then take
   the source baseline and dispatch the `scan-phase` subagent again (same phase
   instruction file, scan folder,
   and any extra inputs as the initial dispatch, including the migration-mode line —
   see Step 2), additionally passing it:
   - the absolute path(s) to the phase's existing output file(s)
   - the full `feedback` array collected so far for this phase
   telling it this is a revision (and run the source integrity check when it returns):
   it must update the output file(s) in place (the agent's revision mode), still fully conforming to the instruction file's Output
   section, keeping everything that was correct and addressing every piece of
   feedback. On success, set the phase's status back to `"awaiting_user_review"`, save
   `state.json`, run "Automated validation (migration mode)" if it applies, and repeat
   from step 1 (present the updated output for another review round). On failure
   (`PHASE FAILED:` or missing output), set the phase's status to `"failed"` with an
   `error` field, save `state.json`, report the failure, and stop the loop.

**Reopening a finished phase.** If the user (or a later phase's review) finds an error
in a phase that is already `"done"`, do not patch it silently: append the feedback to
that phase's `feedback` array, set its status to `"revising"`, save `state.json`, and
run step 3 for it. When it is confirmed again, name every later phase whose
instruction file lists the reopened phase's output as an input, tell the user those
outputs may now be stale, and offer to reopen them the same way. The Step 2 loop always
resumes at the first phase that is not `"done"`.

Note: for `02-navigation-map`, `.git` and every `Scan-*` folder (this scan's own output
folders, including this one) remain excluded from every later phase regardless of what
the Exclusions table says or what feedback the user gives — that invariant is enforced
directly by the `scan-phase` agent definition, not by the table's contents.

## Source integrity check

The scan must never change the scanned sources. The plugin's `PreToolUse` hook
(`hooks/scan-guard.py`) blocks every `Write`/`Edit` by the `scan-phase` agent outside
`<working directory>/Scan-*/` (and its writes to `state.json`). This check is the
backstop in case the hook is not active:

- **Baseline** (right before every `scan-phase` dispatch): run
  `python3 <skill base directory>/scripts/source-snapshot.py save <scan folder>/.source-baseline`.
  It records every path git reports outside `Scan-*/` with a hash of its content, so
  edits to files that were already modified before the phase are caught too.
- **After the dispatch returns:** run
  `python3 <skill base directory>/scripts/source-snapshot.py compare <scan folder>/.source-baseline`.
  Exit code 1 means the listed paths outside the scan folder changed during the phase:
  set the phase's status to `"failed"` with an `error` listing those paths, save
  `state.json`, tell the user to inspect them with `git diff` / `git status`, and stop
  the loop. Never revert files yourself.
- Exit code 2 (not inside a git work tree), or `python3` unavailable: skip this check
  and tell the user once that source integrity relies on the hook alone.

## Automated validation (migration mode)

Applies after every successful dispatch (initial or revision) of `16-functional-spec`,
`17-contracts`, `18-behavior-baseline`, and `21-work-packages`. Run
`python3 <skill base directory>/scripts/validate-migration.py <scan folder>`. It checks
every JSON companion present against `references/migration-traceability.md` (IDs,
links in both directions, coverage, index rules, summary counts, `source_refs` form,
secret-looking values).

Each reported line starts with the file it concerns. Only errors in the file this
phase writes count for this phase: `16-functional-spec.json` (16), `17-contracts.json`
(17), `18-behavior-baseline.json` (18), `migration-index.json` (21).

- No errors in this phase's file: continue. Show warnings, and errors in an earlier
  phase's file, to the user in the review prompt (an earlier phase may need reopening —
  see "Reopening a finished phase").
- Errors in this phase's file: do not present the output yet. Append `{ "text":
  "Automated validation: <those errors>", "requested_at": "<now>", "automated": true }`
  to the phase's `feedback` array, set its status to `"revising"`, save `state.json`,
  and re-dispatch as a revision (Phase Review Loop step 3). At most two automated
  rounds per phase; after that, present the output with the remaining errors listed so
  the user decides.
- If `python3` is not available, skip this step and tell the user the companions were
  not validated mechanically.

## Migration mode

Migration mode is opt-in, chosen in Phase 1, and recorded in the top-level `migration`
field of `state.json` (`{ "enabled": true, "target": "<one line>" }`). When enabled:

- the migration keys (Step 1) are part of `phases`, run after `15-roadmap` in the order
  listed, and use the same dispatch and Phase Review Loop as every other phase. They run
  last because Phase 20 needs `14-findings.md` and `15-upgrade-roadmap.md`, and each
  migration phase builds on the previous one:

  | Key | Instruction file | Output file(s) |
  |---|---|---|
  | `16-functional-spec` | `phases/16-functional-spec.md` | `16-functional-spec.md`, `16-functional-spec.json` |
  | `17-contracts` | `phases/17-contracts.md` | `17-contracts.md`, `17-contracts.json` |
  | `18-behavior-baseline` | `phases/18-behavior-baseline.md` | `18-behavior-baseline.md`, `18-behavior-baseline.json` |
  | `19-platform-inventory` | `phases/19-platform-inventory.md` | `19-platform-inventory.md` |
  | `20-migration-strategy` | `phases/20-migration-strategy.md` | `20-migration-strategy.md` |
  | `21-work-packages` | `phases/21-work-packages.md` | `21-work-packages.md`, `migration-index.json` |

- every dispatch from Phase 2 onward carries the migration-mode line (Step 2), which
  makes phases 2, 5, 6, 12, 13, and 15 add their clearly labeled migration-only
  sections; without it they produce exactly their normal output.
- a phase "succeeds" only if every output file listed above for it exists.

## Resuming after a context reset

Re-invoking this skill re-enters at Step 1. Since `state.json` is the single source of
truth for progress, no conversation history is required to continue correctly.

## Rules

- Maintain an up-to-date `state.json` to track progress and decisions.
- Respect the scope defined in `02-navigation-map.md` (its Exclusions and the Directory Map's `In Scope` column, as confirmed by the user) at all times — from Phase 3 onward, every phase honors it strictly (enforced by the `scan-phase` agent definition).
- Always order lists of findings based on their severity (from most severe to least severe).
- Use the information from former phases as much as possible (to save tokens). But if more detailed information is required in a certain phase, re-scan something (never outside the scope defined in `02-navigation-map.md`) or ask the user to clarify. Document why in the results.
- Never hard-wrap prose to a fixed line width. Write each paragraph/sentence as a
  single unbroken line and rely on the viewer's word-wrap; only break lines for actual
  markdown structure (headings, list items, table rows). This applies to every markdown
  file this scan produces, in every phase.

