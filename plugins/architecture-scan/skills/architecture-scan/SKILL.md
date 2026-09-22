---
name: architecture-scan
description: Run (or resume) a generic architecture/codebase assessment scan. Use when the user asks to scan, audit, or assess a codebase's architecture, quality, security posture, CI/CD maturity, or wants an upgrade roadmap for a customer engagement. Produces markdown reports in a resumable Scan-<date> folder.
---

# Architecture Scan Orchestrator

You drive a 15-phase (0–14) architecture/codebase scan. Phase 0 runs in this
conversation directly. Phases 1–14 each run as one dispatch of the `scan-phase`
subagent, parameterized by an instruction file under this skill's own `phases/`
directory.

## Step 1 — Find or create the scan folder

Look in the current working directory for folders matching `Scan-*`.

- **None found:** run Phase 0 (Scoping) below, then proceed to Step 2.
- **One found:** read its `state.json`, proceed to Step 2.
- **More than one found:** ask the user which one to resume (list the folder names and
  each one's `created` timestamp from its `state.json`).
- **A found folder has every phase `"done"`:** ask the user whether they want to (a) just
  view the existing results (point them to its `13-findings.md` and
  `14-upgrade-roadmap.md`), or (b) start a fresh scan — if they choose fresh, determine
  the folder name to use in Phase 0 as follows: start from `Scan-<YYYY-MM-DD>` (today's
  date); if a folder with that name already exists, append `-2`, `-3`, etc. until you
  find a name that doesn't collide; carry that folder name into Phase 0 step 5 below
  instead of the default.

## Phase 0 — Scoping (runs here, not as a subagent)

1. Determine a candidate codebase path: use the path the user gave as a skill argument
   or in their message; otherwise propose the current working directory.
2. Determine a candidate docs path: look for a `docs/`, `documentation/`, or similar
   directory near the candidate codebase path; if none is obvious, ask the user.
3. Propose exclusions: `.git`, dependency directories (`node_modules`, `vendor`,
   `bin`, `obj`, `target`, `venv`, `.venv`), build output directories (`dist`, `build`),
   and any generated-code patterns you can see (e.g. `*.generated.*`, `*_pb2.py`).
4. Present the candidate codebase path, docs path, and exclusions to the user and ask
   them to confirm or adjust. Do not proceed past this step without an explicit
   confirmation.
5. Once confirmed, create the scan folder in the current working directory: use
   `Scan-<YYYY-MM-DD>` (today's date) by default, or the folder name already determined
   above if Step 1 sent you here to start a fresh scan alongside a same-day completed
   one (e.g. `Scan-<YYYY-MM-DD>-2`). Write `00-scoping.md` describing the confirmed
   scope and rationale. Write `state.json`:

```json
{
  "scan_folder": "Scan-<YYYY-MM-DD>",
  "created": "<ISO 8601 timestamp>",
  "codebase_path": "<confirmed absolute path>",
  "docs_path": "<confirmed absolute path>",
  "scope_exclusions": ["<confirmed exclusions>"],
  "phases": {
    "00-scoping": { "status": "done", "completed_at": "<ISO 8601 timestamp>" },
    "01-tech-stack": { "status": "pending" },
    "02-navigation-map": { "status": "pending" },
    "03-subsystems": { "status": "pending" },
    "04-domains": { "status": "pending" },
    "05-architecture-style": { "status": "pending" },
    "06-code-quality": { "status": "pending" },
    "07-test-coverage": { "status": "pending" },
    "08-security-posture": { "status": "pending" },
    "09-cicd-maturity": { "status": "pending" },
    "10-operational-readiness": { "status": "pending" },
    "11-data-architecture": { "status": "pending" },
    "12-docs-vs-reality": { "status": "pending" },
    "13-findings": { "status": "pending" },
    "14-roadmap": { "status": "pending" }
  },
  "goals": { "status": "pending" }
}
```

The top-level `goals` key tracks the modernization-goals hand-off described in
"Special case: modernization goals before Phase 14" below. Its `status` moves through
`pending` → `awaiting_user_fill` → `awaiting_clarity_review` → `done`.

## Step 2 — Run remaining phases

Repeat until every key in `phases` is `"done"`, or a phase fails:

1. Find the first phase key (in the fixed order shown above) whose status is not
   `"done"`.
2. **If that phase key is `14-roadmap` and `goals.status` in `state.json` is not
   `"done"`:** do not dispatch the subagent yet — run "Special case: modernization
   goals before Phase 14" below first, then re-check `goals.status` before continuing.
3. Set that phase's status to `"in_progress"` in `state.json` and save it.
4. Dispatch the `scan-phase` subagent (via the Agent tool) with a prompt giving it:
   - the phase instruction file path: resolve `phases/<phase-key>.md` relative to
     this skill's own base directory
     (the directory containing this SKILL.md file — Claude Code provides this as
     context when the skill is invoked), and pass the resulting absolute path
   - the scan folder's absolute path
   - `codebase_path`, `docs_path`, `scope_exclusions` from `state.json`
   - for `14-roadmap` specifically: also pass the absolute path to `goals.md`
5. **If the subagent succeeds** (its expected output file(s) now exist in the scan
   folder): set the phase's status to `"done"` with a `completed_at` timestamp, save
   `state.json`, and report a one-line progress update to the user (e.g. "Phase 6
   (Code Quality) done → 06-code-quality.md").
6. **If the subagent's final message starts with `PHASE FAILED:`, or its expected
   output file(s) don't exist:** set the phase's status to `"failed"` with an `error`
   field containing the reason, save `state.json`, report the failure to the user, and
   stop the loop. Do not dispatch later phases with missing prerequisite data.
7. When every phase is `"done"`, tell the user the scan is complete and point them to
   `13-findings.md` and `14-upgrade-roadmap.md` in the scan folder.

## Special case: modernization goals before Phase 14

Phase 14's roadmap must weigh its recommendations against the organization's actual
modernization goals, not just technical findings. Gathering those goals requires
interacting with the user, so it happens here in the orchestrator conversation — the
`14-roadmap` subagent itself is non-interactive and only reads/writes files.

Run this whenever Step 2 reaches `14-roadmap` and `goals.status` is not `"done"`. If
`state.json` has no top-level `goals` key at all (a scan created before this feature
existed), add `"goals": { "status": "pending" }` and treat it as step 1 below.

1. **`goals.status` is `"pending"`:** create `goals.md` in the scan folder (template
   below), set `goals.status` to `"awaiting_user_fill"` in `state.json` and save it.
   Tell the user the file was created, ask them to fill in — or edit/remove — the
   example goals with the organization's actual modernization goals, and to tell you
   when they're done. Then stop; do not proceed further in this turn.
2. **`goals.status` is `"awaiting_user_fill"`:** this only continues once the user
   signals they've filled in `goals.md`. Read the file and review each stated goal for
   clarity — is it specific enough to guide a roadmap trade-off (e.g. "lower cloud
   spend by consolidating redundant services" is clear; "be more modern" is not)? If
   every goal is already clear, or the user says to proceed as-is, set `goals.status`
   to `"done"` and continue the Step 2 loop (re-dispatch `14-roadmap`). Otherwise, set
   `goals.status` to `"awaiting_clarity_review"`, ask the user targeted clarifying
   questions about only the unclear goals, and stop; do not proceed further in this
   turn.
3. **`goals.status` is `"awaiting_clarity_review"`:** once the user answers, update
   `goals.md` with the clarified wording. If new ambiguity remains, repeat step 2's
   review (stay in `"awaiting_clarity_review"`). Once all goals are clear or the user
   says to proceed as-is, set `goals.status` to `"done"` and continue the Step 2 loop.

`goals.md` template (pre-fill with these examples, adapted/trimmed if obviously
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

## Resuming after a context reset

Re-invoking this skill re-enters at Step 1. Since `state.json` is the single source of
truth for progress, no conversation history is required to continue correctly.
