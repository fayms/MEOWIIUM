---
description: >-
  Run timeline-tracker to audit workspace artifacts, synchronize
  docs/project-os/PROGRESS_DASHBOARD.md, and render an executive status summary
  with progress %, blockers, and next immediate action.
---

# Workflow: `/status`

Produces an accurate, real-time executive status report and synchronizes `docs/project-os/PROGRESS_DASHBOARD.md`.

## Execution Sequence

1. **Invoke `timeline-tracker`**
   - Load and follow `.agents/skills/timeline-tracker/SKILL.md`.

2. **Audit Ground Truth**
   - Read `docs/project-os/PROGRESS_DASHBOARD.md`, `docs/project-os/PLAN_OF_ACTIONS.md` (if present), and `docs/project-os/ACHIEVEMENTS.md`.
   - Verify actual presence of all Gate Artifacts under `docs/project-os/`.
   - Check whether the Phase-Gate Lock is currently `LOCKED` or `UNLOCKED` (Phases 1 & 2 both `[APPROVED]`).

3. **Synchronize Dashboard**
   - Recalculate per-phase `Progress %`, overall completion %, visual progress bar, Mermaid Gantt statuses, and `Last Updated` timestamp in `docs/project-os/PROGRESS_DASHBOARD.md`.

4. **Render Executive Summary**
   - Output the concise executive summary covering:
     - Overall visual progress bar and percentage.
     - Phase-Gate Lock state (`LOCKED` / `UNLOCKED`).
     - Phase 0–6 status table.
     - Active blockers and owners.
     - The single highest-priority next immediate action (exact skill or slash command to run next).
