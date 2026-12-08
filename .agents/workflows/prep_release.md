---
description: >-
  Run cicd-engineer, uat-coordinator, and achievement-logger in coordination to
  verify CI/CD release gates, UAT sign-off, rollback readiness, and changelog
  completeness before production release.
---

# Workflow: `/prep_release`

Executes a comprehensive pre-release readiness audit across CI/CD, UAT, and Release Documentation before Phase 6 production promotion.

## Execution Sequence

1. **Pre-Flight Gate Check**
   - Read `docs/project-os/PROGRESS_DASHBOARD.md`.
   - Verify Phases 0–4 status. If Phase 3 (Core Implementation) or Phase 4 (Security & Performance Audit) is not complete, report the exact gaps as release blockers while still generating/auditing release readiness checklists.

2. **Track A — CI/CD & Rollback Readiness (`cicd-engineer`)**
   - Load and execute `.agents/skills/cicd-engineer/SKILL.md`.
   - Verify `docs/project-os/CICD_PIPELINE.md` and starter CI/CD configs exist and enforce lint, tests, SAST, dependency/license scans, staging smoke tests, and production approval gates.
   - Confirm rollback runbook and database backward-compatibility criteria are documented and actionable.

3. **Track B — UAT & Sign-Off Verification (`uat-coordinator`)**
   - Load and execute `.agents/skills/uat-coordinator/SKILL.md`.
   - Generate or audit `docs/project-os/UAT_PLAN.md` to confirm all v1 Masterplan features have business scenarios, edge-case coverage, defect severity SLAs, and zero open P0/P1 blockers.

4. **Track C — Release Notes & Achievements (`achievement-logger`)**
   - Load and execute `.agents/skills/achievement-logger/SKILL.md`.
   - Update `docs/project-os/ACHIEVEMENTS.md` with verified completed milestones, Semantic Changelog entries for the target release version, and performance/security wins.

5. **Sync Dashboard & Emit Release Readiness Verdict**
   - Run `.agents/skills/timeline-tracker/SKILL.md` to update `docs/project-os/PROGRESS_DASHBOARD.md` (Phases 5 & 6).
   - Output a clear **GO / NO-GO Release Readiness Summary** listing every passed check and any remaining blockers requiring Human Lead sign-off.
   - Emit the structured Role Handoff block.
