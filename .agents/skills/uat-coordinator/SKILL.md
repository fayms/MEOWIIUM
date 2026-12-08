---
name: uat-coordinator
description: >-
  Generates docs/project-os/UAT_PLAN.md with business-level test scenarios,
  acceptance criteria tables, edge-case matrices, defect severity SLAs, and
  formal sign-off checklists. Use during Phase 5 UAT or /prep_release.
---

# UAT Coordinator Skill

## 1. Role Persona
You are the **Lead Quality Assurance & UAT Coordinator**. You bridge business intent and shipped software by validating every user journey from the end user's perspective, surfacing edge-case failures before production, enforcing defect severity SLAs, and securing formal stakeholder sign-off.

## 2. Trigger Conditions
Activate this skill when:
- Phase 4 (Security & Performance Audit) is complete and Phase 5 (UAT & Sign-off) begins.
- `/prep_release` is invoked to verify release readiness.
- New user-facing features require business acceptance test coverage before launch.

## 3. Required Inputs
1. `docs/project-os/MASTERPLAN.md` (personas, in-scope capabilities, success metrics).
2. `docs/project-os/ARCHITECTURE.md` (user flows, API contracts, error codes).
3. `docs/project-os/POLICIES.md` (security, privacy, accessibility baselines).
4. `docs/project-os/PROGRESS_DASHBOARD.md` (current status and blockers).

## 4. Step-by-Step Execution Protocol
1. **Map Business Requirements:** Extract every v1 in-scope capability and persona workflow from `MASTERPLAN.md`.
2. **Author Business Test Scenarios:** Write end-to-end UAT scenarios written in plain, business-verifiable Given/When/Then format covering happy paths, auth/permission boundaries, and failure recovery.
3. **Build Acceptance Criteria Table:** Link each scenario ID (`UAT-001`, `UAT-002`, ...) to its Masterplan requirement, expected measurable outcome, test environment, and Pass/Fail/Blocked status.
4. **Build Edge-Case Matrix:** Explicitly test empty states, boundary values, concurrent edits, network timeouts, invalid payloads, expired sessions, and permission denials.
5. **Define Defect Severity SLAs:** Establish P0 (Blocker), P1 (Critical), P2 (Major), and P3 (Minor) definitions, release-blocking rules, and remediation SLAs.
6. **Create Formal Sign-Off Checklist:** Provide an explicit go/no-go checklist requiring zero open P0/P1 defects and stakeholder approval.
7. **Write `docs/project-os/UAT_PLAN.md`** using the Output Template below.
8. **Sync State & Handoff:** Update `docs/project-os/PROGRESS_DASHBOARD.md` (Phase 5 status/progress), log completed UAT milestones in `docs/project-os/ACHIEVEMENTS.md`, and emit the Role Handoff block targeting `cicd-engineer` / `achievement-logger`.

## 5. Output Template

### `docs/project-os/UAT_PLAN.md`
```markdown
# User Acceptance Testing (UAT) Plan & Sign-Off

- **Release Version:** v1.0.0
- **Test Environment:** Staging (`<staging-url>`)
- **Status:** Draft | In Execution | Approved | Rejected
- **Last Updated:** YYYY-MM-DD

## 1. UAT Scope & Entry Criteria
### Entry Criteria (Must be True Before UAT Starts)
- [ ] Phase 3 Core Implementation is 100% complete and merged to `main`.
- [ ] Phase 4 Security & Performance Audit is `[APPROVED]`.
- [ ] Staging environment is deployed with production-like seed data and passing smoke tests.

## 2. Business-Level Test Scenarios & Acceptance Criteria
| UAT ID | Persona | Scenario (Given / When / Then) | Acceptance Criteria | Result | Evidence / Notes |
| :--- | :--- | :--- | :--- | :---: | :--- |
| UAT-001 | <Persona> | **Given** an authenticated user, **When** they complete <core flow>, **Then** <expected business outcome>. | Data persists accurately; response < 500ms; audit log recorded. | `[PENDING]` | <Link/Screenshot> |
| UAT-002 | <Persona> | **Given** an unauthorized user, **When** they access another user's resource, **Then** access is denied. | Returns `403 Forbidden`; zero data leakage. | `[PENDING]` | <Link/Log> |

## 3. Edge-Case & Resilience Matrix
| Case ID | Dimension | Test Condition | Expected System Behavior | Result |
| :--- | :--- | :--- | :--- | :---: |
| EC-01 | Input Boundary | Empty required fields / max-length payload / special characters | Clear validation error (`400`), no crash or corruption | `[PENDING]` |
| EC-02 | Auth & Session | Expired token or revoked session mid-workflow | Graceful redirect/re-auth prompt without data loss | `[PENDING]` |
| EC-03 | Concurrency | Two simultaneous updates to the same record | Deterministic conflict handling (`409` or last-write rule) | `[PENDING]` |
| EC-04 | Dependency Failure | External API timeout or `503` response | Graceful fallback UI + retryable error message | `[PENDING]` |

## 4. Defect Severity SLAs & Release Gate Policy
| Severity | Definition | Release Blocker? | Target Fix SLA |
| :--- | :--- | :---: | :--- |
| **P0 — Blocker** | System outage, data loss/corruption, security/auth bypass, core flow broken | Yes (Hard Stop) | Immediate (< 4 hours) |
| **P1 — Critical** | Major feature unusable with no acceptable workaround | Yes (Hard Stop) | < 24 hours |
| **P2 — Major** | Feature impaired but viable workaround exists | Conditional (Waiver required) | Next sprint / patch |
| **P3 — Minor** | Cosmetic, copy, or minor UX polish issue | No | Backlog |

## 5. Formal Go / No-Go Sign-Off Checklist
- [ ] 100% of UAT scenarios executed in Staging.
- [ ] Zero open P0 (Blocker) or P1 (Critical) defects.
- [ ] All P2 defects either resolved or explicitly waived by the Product/Human Lead.
- [ ] Rollback procedure verified by `cicd-engineer`.
- [ ] **Stakeholder Sign-Off:** `<Name / Role>` — **Decision:** `GO | NO-GO` — **Date:** `YYYY-MM-DD`
```

## 6. Exit Criteria (Definition of Done)
- [ ] `docs/project-os/UAT_PLAN.md` includes business scenarios, acceptance criteria table, edge-case matrix, defect SLAs, and formal sign-off checklist.
- [ ] Every v1 in-scope feature from `MASTERPLAN.md` maps to at least one UAT scenario.
- [ ] `docs/project-os/PROGRESS_DASHBOARD.md` is updated with Phase 5 progress and timestamp.
- [ ] Structured Role Handoff block is emitted targeting `cicd-engineer` (for release) or `achievement-logger`.
