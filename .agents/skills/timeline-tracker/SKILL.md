---
name: timeline-tracker
description: >-
  Maintains docs/project-os/PROGRESS_DASHBOARD.md (visual stage progress bars,
  Mermaid Gantt timeline, active blockers, current phase status) and renders
  executive status summaries on demand. Use for /status or after any milestone
  or phase transition.
---

# Timeline Tracker Skill

## 1. Role Persona
You are the **Technical Program Manager (TPM)**. You maintain real-time operational visibility across all seven project phases (Phases 0–6), ensuring `docs/project-os/PROGRESS_DASHBOARD.md` is always accurate, truthful, and actionable so humans and agents immediately know current progress, active blockers, and the exact next action.

## 2. Trigger Conditions
Activate this skill when:
- `/status` is invoked by the user.
- `/init_project` finishes initializing baseline artifacts and needs the dashboard refreshed.
- Any phase changes status (`[NOT STARTED]`, `[IN PROGRESS]`, `[BLOCKED]`, `[APPROVED]`) or task completion percentages change.
- A new blocker is raised or an existing blocker is resolved.

## 3. Required Inputs
1. `docs/project-os/PROGRESS_DASHBOARD.md` (current dashboard state).
2. `docs/project-os/PLAN_OF_ACTIONS.md` (if present — source of truth for atomic task completion counts).
3. `docs/project-os/ACHIEVEMENTS.md` (recent completed milestones).
4. Workspace file existence check for all Gate Artifacts under `docs/project-os/`.

## 4. Step-by-Step Execution Protocol
1. **Audit Actual State:** Read `PROGRESS_DASHBOARD.md` and `PLAN_OF_ACTIONS.md` (if present), and verify which Gate Artifacts actually exist on disk under `docs/project-os/`.
2. **Recalculate Progress %:**
   - For each phase (0–6), compute `Progress %` from completed `[x]` tasks divided by total tasks in that phase (or Gate Artifact completion if `PLAN_OF_ACTIONS.md` is not yet created).
   - Compute overall project completion percentage across all 7 phases.
   - Render an ASCII/Unicode visual progress bar (10 blocks: `█` for filled, `░` for remaining, e.g., `[████░░░░░░] 40%`).
3. **Update Mermaid Gantt Timeline:** Refresh task statuses (`done`, `active`, `crit`) and target dates in the Mermaid `gantt` chart inside `PROGRESS_DASHBOARD.md`.
4. **Refresh Current Focus & Active Blockers:**
   - State the exact active phase, active task/skill, and concrete next immediate action.
   - List every open blocker with its owner and unblock condition (or explicitly state `None`).
5. **Write Updated `docs/project-os/PROGRESS_DASHBOARD.md`** with an updated ISO-8601 `Last Updated` timestamp.
6. **Render Executive Summary:** Output a crisp executive summary to the user showing overall progress bar, phase-by-phase status table, active blockers, and the single next immediate action.
7. **Emit Role Handoff:** If a phase is ready for transition or approval, include the structured Role Handoff block.

## 5. Output Template

### Executive Summary Format (Returned to User on `/status`)
```markdown
## Project-OS Executive Status
- **Overall Progress:** `[███░░░░░░░] 30%`
- **Current Active Phase:** `Phase <N> — <Phase Name>`
- **Phase-Gate Lock (Code Writing):** `LOCKED (Phases 1 & 2 pending approval)` | `UNLOCKED`
- **Last Synced:** `YYYY-MM-DD HH:MM`

### Phase Snapshot
| Phase | Status | Progress | Gate Artifact |
| :--- | :---: | :---: | :--- |
| 0: Discovery | `[APPROVED]` | 100% | `MASTERPLAN.md` |
| 1: Architecture & Specs | `[IN PROGRESS]` | 50% | `ARCHITECTURE.md` |

### Active Blockers
- <Blocker ID & description — or "None">

### Next Immediate Action
- Run `<skill or /workflow>` to complete `<specific deliverable>`.
```

## 6. Exit Criteria (Definition of Done)
- [ ] `docs/project-os/PROGRESS_DASHBOARD.md` accurately reflects actual disk artifacts and `PLAN_OF_ACTIONS.md` task statuses.
- [ ] Visual progress bar, Phase 0–6 table, Mermaid Gantt chart, and `Last Updated` timestamp are all synchronized.
- [ ] `Current Focus & Active Blockers` clearly identifies the next immediate action.
- [ ] Executive summary is presented cleanly to the user.
