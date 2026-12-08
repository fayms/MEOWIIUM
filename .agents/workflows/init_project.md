---
description: >-
  Initialize a new spec-driven project by running masterplan-architect,
  system-architect, and policy-governance in sequence, then syncing
  PROGRESS_DASHBOARD.md via timeline-tracker.
---

# Workflow: `/init_project`

Bootstraps all foundational Project-OS specifications for a new project while strictly respecting the Phase-Gate Lock in `.agents/rules/master-orchestration.md`.

## Execution Sequence

1. **Read Current State**
   - Read `docs/project-os/PROGRESS_DASHBOARD.md` to confirm baseline status.
   - If the user has not yet provided a project brief (problem statement, target users, core goals, and constraints), ask up to 5 concise discovery questions before proceeding.

2. **Stage 1 — Masterplan & WBS (`masterplan-architect`)**
   - Load and execute `.agents/skills/masterplan-architect/SKILL.md`.
   - Generate `docs/project-os/MASTERPLAN.md` and `docs/project-os/PLAN_OF_ACTIONS.md`.
   - Verify Exit Criteria before moving to Stage 2.

3. **Stage 2 — Architecture & ADRs (`system-architect`)**
   - Load and execute `.agents/skills/system-architect/SKILL.md` using `MASTERPLAN.md` as input.
   - Generate `docs/project-os/ARCHITECTURE.md` and foundational ADRs under `docs/project-os/ADRs/`.
   - Verify Exit Criteria before moving to Stage 3.

4. **Stage 3 — Governance & Security Policies (`policy-governance`)**
   - Load and execute `.agents/skills/policy-governance/SKILL.md` using `MASTERPLAN.md` and `ARCHITECTURE.md` as inputs.
   - Generate `docs/project-os/POLICIES.md`.
   - Verify Exit Criteria before moving to Stage 4.

5. **Stage 4 — Dashboard & Milestone Sync (`timeline-tracker` + `achievement-logger`)**
   - Load and execute `.agents/skills/timeline-tracker/SKILL.md` to update `docs/project-os/PROGRESS_DASHBOARD.md` (Phase 0–2 progress percentages, Gantt timeline, timestamps, and active next actions).
   - Append initialization milestones to `docs/project-os/ACHIEVEMENTS.md`.

6. **Gate Review & Handoff**
   - Present the generated artifacts and ask the user to review and explicitly approve Phase 1 and complete remaining Phase 2 items (`collaboration-manager` and `cicd-engineer`) before unlocking Phase 3 production coding.
   - Emit the structured Role Handoff block from `.agents/rules/master-orchestration.md`.
