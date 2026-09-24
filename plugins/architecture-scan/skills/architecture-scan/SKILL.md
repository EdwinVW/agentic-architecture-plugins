---
name: architecture-scan
description: Run (or resume) a generic architecture/codebase assessment scan. Use when the user asks to scan, audit, or assess a codebase's architecture, quality, security posture, CI/CD maturity, or wants an upgrade roadmap for a customer engagement. Produces markdown reports in a resumable Scan-<date> folder.
---

# Architecture Scan Orchestrator

You drive a 16-phase (1–16) architecture/codebase scan. Phase 1 (Modernization Goals)
runs in this conversation directly. Phases 2–16 each run as one dispatch of the
`scan-phase` subagent, parameterized by an instruction file under this skill's own
`phases/` directory. Phases 2 (Exclusions) and 3 (Navigation Map) each add an
in-conversation review step right after their subagent runs, pausing the scan for user
input before the next phase starts.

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
    "02-exclusions": { "status": "pending" },
    "03-navigation-map": { "status": "pending" },
    "04-tech-stack": { "status": "pending" },
    "05-subsystems": { "status": "pending" },
    "06-domains": { "status": "pending" },
    "07-architecture-and-integrations": { "status": "pending" },
    "08-code-quality": { "status": "pending" },
    "09-test-coverage": { "status": "pending" },
    "10-security-posture": { "status": "pending" },
    "11-cicd-maturity": { "status": "pending" },
    "12-operational-readiness": { "status": "pending" },
    "13-data-architecture": { "status": "pending" },
    "14-docs-vs-reality": { "status": "pending" },
    "15-findings": { "status": "pending" },
    "16-roadmap": { "status": "pending" }
  }
}
```

  Then proceed to Step 2.
- **One found:** read its `state.json`, proceed to Step 2.
- **More than one found:** ask the user which one to resume (list the folder names and
  each one's `created` timestamp from its `state.json`).
- **A found folder has every phase `"done"`:** ask the user whether they want to (a) just
  view the existing results (point them to its `15-findings.md` and
  `16-upgrade-roadmap.md`), or (b) start a fresh scan — if they choose fresh, determine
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
3. **If that phase key is `02-exclusions` and its status is `"awaiting_user_review"`:**
   run "Phase 2 — Exclusions Review" below instead of dispatching a subagent, then
   restart this loop from step 1.
4. **If that phase key is `03-navigation-map` and its status is `"awaiting_user_review"`:**
   run "Phase 3 — Navigation Map Review" below instead of dispatching a subagent, then
   restart this loop from step 1.
5. **Otherwise**, dispatch the `scan-phase` subagent (via the Agent tool) with a prompt
   giving it:
   - the phase instruction file path: resolve `phases/<phase-key>.md` relative to
     this skill's own base directory
     (the directory containing this SKILL.md file — Claude Code provides this as
     context when the skill is invoked), and pass the resulting absolute path
   - the scan folder's absolute path
   - for `16-roadmap` specifically: also pass the absolute path to `01-goals.md`
6. **If the subagent succeeds** (its expected output file(s) now exist in the scan
   folder):
   - **If the phase key is `02-exclusions` or `03-navigation-map`:** set its status to
     `"awaiting_user_review"` (not `"done"`) and save `state.json`. This phase must not
     run in parallel with, or be followed immediately by, any later phase — tell the
     user the file was built and ask them to review it (see "Phase 2 — Exclusions
     Review" or "Phase 3 — Navigation Map Review" below), then stop the turn; do not
     proceed further until they confirm.
   - **Otherwise:** set the phase's status to `"done"` with a `completed_at` timestamp,
     save `state.json`, and report a one-line progress update to the user (e.g. "Phase 8
     (Code Quality) done → 08-code-quality.md").
7. **If the subagent's final message starts with `PHASE FAILED:`, or its expected
   output file(s) don't exist:** set the phase's status to `"failed"` with an `error`
   field containing the reason, save `state.json`, report the failure to the user, and
   stop the loop. Do not dispatch later phases with missing prerequisite data.
8. When every phase is `"done"`, tell the user the scan is complete and point them to
   `15-findings.md` and `16-upgrade-roadmap.md` in the scan folder.

## Phase 1 — Modernization Goals (runs here, not as a subagent)

Phase 16's roadmap must weigh its recommendations against the organization's actual
modernization goals, not just technical findings. Gathering those goals needs user
interaction, so it happens here, before any codebase scanning starts — the
`16-roadmap` subagent itself is non-interactive and only reads/writes files.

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

## Phase 2 — Exclusions Review (runs here, after the subagent)

The scan's source root is always the current working directory — there is no
separate codebase or docs path to determine. Phase 2's `scan-phase` subagent builds
`02-exclusions.md` by listing every file/directory name under the source root (no
content reads) and judging, per candidate, whether it should be excluded from every
later phase. This phase adds one more, in-conversation step before it counts as done:
letting the user review and adjust the `Exclude` column — the same pattern Phase 3
uses for its Directory Map. Because this review happens in-conversation, Phase 2 can
never run in parallel with another phase, and Phase 3 must not start until it's
resolved.

1. **Status `"awaiting_user_review"`:** tell the user `02-exclusions.md` was built,
   point them to its Exclusions table, and ask them to review/edit the `Exclude`
   column (`yes`/`no` per row) and tell you when they're done — or confirm the
   defaults as-is. Then stop; do not proceed further in this turn.
2. Once the user confirms (with or without edits), set `phases["02-exclusions"].status`
   to `"done"` with a `completed_at` timestamp and save `state.json`.

Note: `.git` and every `Scan-*` folder (this scan's own output folders, including this
one) remain excluded from every later phase regardless of what the user sets in this
table — that invariant is enforced directly by the `scan-phase` agent definition, not
by the table's contents.

## Phase 3 — Navigation Map Review (runs here, after the subagent)

Phase 3's `scan-phase` subagent builds `03-navigation-map.md` as usual (Step 2 above),
but this phase adds one more, in-conversation step before it counts as done: letting the
user trim the Directory Map's `In Scope` column — a finer-grained, structural complement
to the file/pattern exclusions gathered in Phase 2. Every row defaults to `yes`; any row
the user sets to `no` is excluded from every phase from Phase 4 onward. Because this
review happens in-conversation, Phase 3 can never run in parallel with another phase,
and Phase 4 must not start until it's resolved.

1. **Status `"awaiting_user_review"`:** tell the user `03-navigation-map.md` was built,
   point them to its Directory Map table, and ask them to edit the `In Scope` column
   (set rows to `no` to exclude them) and tell you when they're done — or to confirm the
   defaults as-is. Then stop; do not proceed further in this turn.
2. Once the user confirms (with or without edits), set `phases["03-navigation-map"].status`
   to `"done"` with a `completed_at` timestamp and save `state.json`.

## Resuming after a context reset

Re-invoking this skill re-enters at Step 1. Since `state.json` is the single source of
truth for progress, no conversation history is required to continue correctly.

## Rules

- Maintain an up-to-date `state.json` to track progress and decisions.
- Respect exclusions and scope limitations defined by the user at all times.
- Always order lists of findings based on their severity (from most severe to least severe).
- Use the information from former phases as much as possible (to save tokens). But if more detailed information is required in a certain phase, re-scan something or ask the user to clarify. Document why in the results.
- Never hard-wrap prose to a fixed line width. Write each paragraph/sentence as a
  single unbroken line and rely on the viewer's word-wrap; only break lines for actual
  markdown structure (headings, list items, table rows). This applies to every markdown
  file this scan produces, in every phase.

