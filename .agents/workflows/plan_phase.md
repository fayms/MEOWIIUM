---
description: >-
  Break the current active phase into atomic, dependency-mapped tasks in
  docs/project-os/PLAN_OF_ACTIONS.md and assign each task to a specialized
  agent or skill.
---

# Workflow: `/plan_phase`

Decomposes the active (or user-specified) project phase into atomic, executable work items inside `docs/project-os/PLAN_OF_ACTIONS.md`.

## Execution Sequence

1. **Read Current State & Gate Status**
   - Read `docs/project-os/PROGRESS_DASHBOARD.md`, `docs/project-os/MASTERPLAN.md`, and `docs/project-os/PLAN_OF_ACTIONS.md` (if present).
   - Identify the target phase (default: the current active phase in `PROGRESS_DASHBOARD.md`).
   - If the target phase is Phase 3 or later, verify that Phase 1 and Phase 2 are `[APPROVED]` in `PROGRESS_DASHBOARD.md`. If not, flag the Phase-Gate Lock in `Current Focus & Active Blockers` while still allowing planning of tasks.

2. **Decompose Phase into Atomic Tasks (`masterplan-architect`)**
   - Load `.agents/skills/masterplan-architect/SKILL.md` (WBS decomposition protocol).
   - Break the target phase into atomic tasks (`P<N>-T1`, `P<N>-T2`, ...) where every task:
     - Has a single concrete deliverable and binary acceptance criterion.
     - Lists explicit upstream dependency task IDs.
     - Is assigned to a specific skill (`system-architect`, `policy-governance`, `collaboration-manager`, `cicd-engineer`, `uat-coordinator`, `timeline-tracker`, `achievement-logger`) or a clearly defined implementation role.
   - Update `docs/project-os/PLAN_OF_ACTIONS.md` without erasing completed `[x]` history from prior phases.

3. **Sync Dashboard (`timeline-tracker`)**
   - Load `.agents/skills/timeline-tracker/SKILL.md` to recalculate the phase `Progress %`, update `Current Focus & Active Blockers`, and refresh the `Last Updated` timestamp in `docs/project-os/PROGRESS_DASHBOARD.md`.

4. **Output & Handoff**
   - Display the newly planned task table for the phase with execution order and parallelizable tracks highlighted.
   - Emit the structured Role Handoff block specifying the first ready task's skill and target files.
