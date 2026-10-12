---
name: architecture-scan
description: Run (or resume) a generic architecture/codebase assessment scan. Use when the user asks to scan, audit, or assess a codebase's architecture, quality, security posture, CI/CD maturity, or wants an upgrade roadmap for a customer engagement. Produces markdown reports in a resumable Scan-<date> folder.
---

# Architecture Scan Orchestrator

You drive a 15-phase (1–15) architecture/codebase scan. Phase 1 (Modernization Goals)
runs in this conversation directly. Phases 2–15 each run as one dispatch of the
`scan-phase` subagent, parameterized by an instruction file under this skill's own
`phases/` directory. Every one of those phases (2–15) then goes through the same
in-conversation, iterative review loop before it counts as done: the user reviews the
phase's output, and any issues they raise are fed back into a re-dispatch of the
subagent to update the output — repeating as many rounds as the user needs — until
they confirm the phase is done. See "Phase Review Loop (applies to Phases 2–15)" below.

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

  Then proceed to Step 2.
- **One found:** read its `state.json`, proceed to Step 2.
- **More than one found:** ask the user which one to resume (list the folder names and
  each one's `created` timestamp from its `state.json`).
- **A found folder's `phases` keys don't match the list above** (e.g. it still has a
  `02-exclusions` key): it was created by an older version of this plugin with a
  different phase numbering, and can't be resumed safely. Tell the user so, and offer
  to start a fresh scan instead (using the same folder-naming rule as below).
- **A found folder has every phase `"done"`:** ask the user whether they want to (a) just
  view the existing results (point them to its `14-findings.md` and
  `15-upgrade-roadmap.md`), or (b) start a fresh scan — if they choose fresh, determine
  the folder name to use as follows: start from `Scan-<YYYY-MM-DD>` (today's date); if a
  folder with that name already exists, append `-2`, `-3`, etc. until you find a name
  that doesn't collide; use that name instead of the default when creating the new
  folder above.

## Step 2 — Run remaining phases

Repeat until every key in `phases` is `"done"`, or a phase fails:

1. Find the first phase key (in the fixed order shown above) whose status is not
   `"done"`.
2. **If that phase key is `01-goals`:** run "Phase 1 — Modernization Goals" below
   instead of dispatching a subagent, then restart this loop from step 1.
3. **If that phase key's status is `"awaiting_user_review"` or `"revising"`:** run
   "Phase Review Loop (applies to Phases 2–15)" below instead of dispatching a fresh
   initial run, then restart this loop from step 1.
4. **Otherwise** (status `"pending"`), dispatch the `scan-phase` subagent (via the
   Agent tool) with a prompt giving it:
   - the phase instruction file path: resolve `phases/<phase-key>.md` relative to
     this skill's own base directory
     (the directory containing this SKILL.md file — Claude Code provides this as
     context when the skill is invoked), and pass the resulting absolute path
   - the scan folder's absolute path
   - for `15-roadmap` specifically: also pass the absolute path to `01-goals.md`
   Then:
   - **If the subagent succeeds** (its expected output file(s) now exist in the scan
     folder): set the phase's status to `"awaiting_user_review"`, initialize its
     `feedback` field to `[]`, save `state.json`, then run "Phase Review Loop" below to
     present the output and ask for review — do not mark the phase `"done"` yet.
   - **If the subagent's final message starts with `PHASE FAILED:`, or its expected
     output file(s) don't exist:** set the phase's status to `"failed"` with an `error`
     field containing the reason, save `state.json`, report the failure to the user, and
     stop the loop. Do not dispatch later phases with missing prerequisite data.
5. When every phase is `"done"`, tell the user the scan is complete and point them to
   `14-findings.md` and `15-upgrade-roadmap.md` in the scan folder.

## Phase 1 — Modernization Goals (runs here, not as a subagent)

Phase 15's roadmap must weigh its recommendations against the organization's actual
modernization goals, not just technical findings. Gathering those goals needs user
interaction, so it happens here, before any codebase scanning starts — the
`15-roadmap` subagent itself is non-interactive and only reads/writes files.

This phase's status moves through `pending` → `awaiting_user_fill` →
`awaiting_clarity_review` → `done`, rather than the simple pending/done other phases
use, to reflect the multi-turn interaction it requires.

1. **Status `"pending"`:** create `01-goals.md` in the scan folder (template below), set
   `phases["01-goals"].status` to `"awaiting_user_fill"` in `state.json` and save it.
   Tell the user the file was created, ask them to fill in — or edit/remove — the
   example goals with the organization's actual modernization goals, and to tell you
   when they're done. Then stop; do not proceed further in this turn.
2. **Status `"awaiting_user_fill"`:** this only continues once the user signals they've
   filled in `01-goals.md`. Read the file and review each stated goal for clarity — is it
   specific enough to guide a roadmap trade-off (e.g. "lower cloud spend by consolidating
   redundant services" is clear; "be more modern" is not)? If every goal is already
   clear, or the user says to proceed as-is, set `phases["01-goals"].status` to `"done"`
   with a `completed_at` timestamp, save `state.json`, and continue. Otherwise, set it to
   `"awaiting_clarity_review"`, ask the user targeted clarifying questions about only the
   unclear goals, and stop; do not proceed further in this turn.
3. **Status `"awaiting_clarity_review"`:** once the user answers, update `01-goals.md`
   with the clarified wording. If new ambiguity remains, repeat step 2's review (stay in
   `"awaiting_clarity_review"`). Once all goals are clear or the user says to proceed
   as-is, set `phases["01-goals"].status` to `"done"` with a `completed_at` timestamp and
   save `state.json`.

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
```

## Phase Review Loop (applies to Phases 2–15)

Every phase from `02-navigation-map` through `15-roadmap` goes through the same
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
   (re)built (point to the filename(s)), and ask them to review the content and either:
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
   (step 3) with feedback asking to map the re-included folder(s). Otherwise (and for
   every other phase), set the phase's status to `"done"` with a `completed_at`
   timestamp, save `state.json`, and continue the Step 2 loop (report a one-line
   progress update, e.g. "Phase 7 (Code Quality) done → 07-code-quality.md").
3. **If the user raises issues:** append `{ "text": "<their feedback, verbatim or
   faithfully summarized>", "requested_at": "<now, ISO 8601>" }` to the phase's
   `feedback` array, set its status to `"revising"`, and save `state.json`. Then
   dispatch the `scan-phase` subagent again (same phase instruction file, scan folder,
   and any extra inputs as the initial dispatch — see Step 2), additionally passing it:
   - the absolute path(s) to the phase's existing output file(s)
   - the full `feedback` array collected so far for this phase
   telling it this is a revision: it must rewrite the output file(s) from scratch,
   still fully conforming to the instruction file's Output section, incorporating
   everything already observed plus whatever's needed to address every piece of
   feedback. On success, set the phase's status back to `"awaiting_user_review"`, save
   `state.json`, and repeat from step 1 (present the updated output for another review
   round). On failure (`PHASE FAILED:` or missing output), set the phase's status to
   `"failed"` with an `error` field, save `state.json`, report the failure, and stop
   the loop.

Note: for `02-navigation-map`, `.git` and every `Scan-*` folder (this scan's own output
folders, including this one) remain excluded from every later phase regardless of what
the Exclusions table says or what feedback the user gives — that invariant is enforced
directly by the `scan-phase` agent definition, not by the table's contents.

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

