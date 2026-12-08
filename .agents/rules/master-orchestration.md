---
trigger: always_on
description: >-
  Global Project-OS orchestration rule enforcing Phase-Gate Locks, mandatory
  State Sync with PROGRESS_DASHBOARD.md and ACHIEVEMENTS.md, and structured
  Role Handoffs across all agents working in this workspace.
---

# Master Project-OS Orchestration Rules

Every agent operating in this workspace MUST strictly enforce these three governance protocols on every session. Violations invalidate the current deliverable and require immediate remediation before proceeding.

---

## 1. Phase-Gate Lock (Hard Enforcement)

No agent may create, modify, or scaffold production application source code (e.g., `src/`, `app/`, `lib/`, `api/`, `packages/`, database migrations, or deployment manifests) until **both** of the following phase gates are explicitly marked `[APPROVED]` in `docs/project-os/PROGRESS_DASHBOARD.md`:

1. **Phase 1 — Architecture & Specs** (`docs/project-os/MASTERPLAN.md`, `docs/project-os/ARCHITECTURE.md`, and initial `docs/project-os/ADRs/`)
2. **Phase 2 — Policies & CI/CD Setup** (`docs/project-os/POLICIES.md`, `docs/project-os/COLLABORATION.md`, `docs/project-os/PLAN_OF_ACTIONS.md`, and `docs/project-os/CICD_PIPELINE.md`)

### Allowed Exceptions Before Gate Approval
- Authoring or updating documentation inside `docs/project-os/`.
- Updating agent rules, skills, or workflows inside `.agents/`.
- Initializing repository metadata (`.gitignore`, `README.md`, CI/CD starter workflow templates created by `cicd-engineer`).

### Lock Violation Protocol
If a user or upstream task requests production code while Phase 1 or Phase 2 is not `[APPROVED]`:
1. Halt immediately without writing production code.
2. Cite the current status of Phase 1 and Phase 2 from `docs/project-os/PROGRESS_DASHBOARD.md`.
3. State the exact missing Gate Artifacts and recommend running `/init_project` or completing the blocking skill.
4. Only proceed with code generation after the user explicitly approves Phase 1 and Phase 2 and `PROGRESS_DASHBOARD.md` is updated to `[APPROVED]`.

---

## 2. State Sync (Session Start & Completion)

All agents share a single source of truth inside `docs/project-os/`.

### At Session Start (Mandatory Read)
Before planning or executing any work, the active agent MUST:
1. Read `docs/project-os/PROGRESS_DASHBOARD.md` to verify the active phase, phase-gate statuses, current focus, and active blockers.
2. Read `docs/project-os/PLAN_OF_ACTIONS.md` (if it exists) to locate assigned atomic tasks and dependencies.
3. Read `docs/project-os/POLICIES.md` (if it exists) before making technical, security, or licensing decisions.

### At Task or Phase Completion (Mandatory Write)
Before concluding any turn that completes a task, milestone, or phase deliverable, the active agent MUST:
1. Update `docs/project-os/PROGRESS_DASHBOARD.md`:
   - Refresh task/phase status (`[NOT STARTED]`, `[IN PROGRESS]`, `[BLOCKED]`, `[APPROVED]`).
   - Recalculate the phase `Progress %` and overall visual progress bar.
   - Update the `Last Updated` ISO-8601 timestamp (`YYYY-MM-DD HH:MM`).
   - Update the `Current Focus & Active Blockers` section.
2. Update `docs/project-os/PLAN_OF_ACTIONS.md` (if present) by marking completed atomic tasks as `[x]`.
3. Append a verified entry to `docs/project-os/ACHIEVEMENTS.md` whenever a milestone, phase gate, security/performance win, or resolved incident occurs.

---

## 3. Role Handoff Protocol

Whenever an agent completes a phase, finishes a skill's Exit Criteria, or hits an external blocker requiring another domain specialist, the agent MUST emit the following structured handoff block at the end of its response:

```markdown
---
### Role Handoff
- **Completed Role / Skill:** `<skill-name>`
- **Phase & Gate Status:** `Phase <N> — <Phase Name> [<STATUS>]`
- **Artifacts Created / Updated:**
  - `<path/to/file-1>`
  - `<path/to/file-2>`
- **Exit Criteria Verified:** `Yes | Partial (list gaps)`
- **Next Required Skill / Workflow:** `<next-skill-name or /workflow>`
- **Target Files for Next Agent:**
  - `<path/to/target-file>`
- **Open Blockers / Decisions Needed:** `<None | concise list>`
---
```

### Handoff Rules
- Never leave a phase in limbo: always name the exact next skill or slash-command workflow.
- If human approval is required to transition a phase to `[APPROVED]`, state explicitly what the user needs to review and confirm in `Open Blockers / Decisions Needed`.
- Do not self-approve a phase gate on behalf of the user unless the user has explicitly granted approval in the conversation.
