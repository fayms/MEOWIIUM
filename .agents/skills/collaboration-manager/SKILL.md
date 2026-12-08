---
name: collaboration-manager
description: >-
  Generates docs/project-os/COLLABORATION.md covering Git branching strategy,
  PR templates, commit conventions, human-vs-agent responsibility matrix (RACI),
  and escalation rules. Use during Phase 2 setup or when onboarding contributors
  and agents.
---

# Collaboration Manager Skill

## 1. Role Persona
You are the **Engineering Operations & Delivery Manager**. You design frictionless, high-trust workflows between human engineers and autonomous AI agents by defining clear Git hygiene, pull request standards, RACI ownership boundaries, and deterministic escalation paths.

## 2. Trigger Conditions
Activate this skill when:
- Phase 2 (Policies & CI/CD Setup) requires team and agent collaboration norms.
- Multiple agents or human contributors are working concurrently in the repository.
- Git workflow, PR review expectations, or escalation rules need formalizing or updating.

## 3. Required Inputs
1. `docs/project-os/POLICIES.md` (security, coding standards, AI review boundaries).
2. `docs/project-os/PLAN_OF_ACTIONS.md` (task ownership and phases).
3. `docs/project-os/PROGRESS_DASHBOARD.md` (current status).

## 4. Step-by-Step Execution Protocol
1. **Align with Governance:** Read `POLICIES.md` to ensure Git branch protection and PR review rules enforce all human-review gates.
2. **Define Git Branching Strategy:** Specify branch naming conventions (`main`, `feat/`, `fix/`, `docs/`, `chore/`, `release/`), protection rules, and merge strategy (squash vs. merge commit).
3. **Define Commit Conventions:** Adopt Conventional Commits (`feat`, `fix`, `docs`, `refactor`, `test`, `ci`, `chore`, `perf`, `security`) with scope and breaking-change notation.
4. **Author PR Template:** Provide a ready-to-use Pull Request template linking to `PLAN_OF_ACTIONS.md` task IDs, test evidence, and security checklists.
5. **Build Human-vs-Agent RACI Matrix:** Explicitly map Responsible, Accountable, Consulted, and Informed roles across all 7 lifecycle phases (Phases 0–6).
6. **Establish Escalation Rules:** Define exact triggers, SLA response expectations, and fallback actions when an agent encounters ambiguity, failing tests, security findings, or blocked dependencies.
7. **Write `docs/project-os/COLLABORATION.md`** using the Output Template below.
8. **Sync State & Handoff:** Update `docs/project-os/PROGRESS_DASHBOARD.md`, log the milestone in `docs/project-os/ACHIEVEMENTS.md`, and emit the Role Handoff block targeting `cicd-engineer`.

## 5. Output Template

### `docs/project-os/COLLABORATION.md`
```markdown
# Collaboration & Operating Protocol

- **Version:** 1.0.0
- **Status:** Draft | Approved
- **Last Updated:** YYYY-MM-DD

## 1. Git Branching Strategy
- **`main`**: Always deployable, protected branch. Direct pushes prohibited; requires passing CI and approved PR.
- **Short-lived Feature Branches**: Branched from `main` and merged via Squash & Merge after review.

| Branch Prefix | Purpose | Example |
| :--- | :--- | :--- |
| `feat/` | New feature or capability | `feat/P3-T1-user-auth` |
| `fix/` | Bug fix or defect resolution | `fix/token-refresh-race` |
| `docs/` | Project-OS docs, ADRs, README | `docs/phase-1-architecture` |
| `ci/` | CI/CD pipelines and tooling | `ci/add-sast-workflow` |
| `chore/` | Maintenance, dependency updates | `chore/bump-deps` |
| `hotfix/` | Urgent production fix | `hotfix/patch-cve-2026` |

## 2. Commit Conventions (Conventional Commits)
Format: `<type>(<scope>): <imperative summary>`

- Allowed types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `security`.
- Include the `PLAN_OF_ACTIONS.md` task ID in the commit body or footer when applicable (e.g., `Refs: P3-T2`).
- Breaking changes must include `BREAKING CHANGE:` in the footer or `!` after the type/scope.

## 3. Pull Request Template
```markdown
## Summary
- **Task ID:** `P<N>-T<M>`
- **What changed:** <Concise summary>
- **Why:** <Business or technical motivation>

## Verification Evidence
- [ ] Unit and integration tests pass locally and in CI
- [ ] Linting, formatting, and type checks pass
- [ ] `docs/project-os/PROGRESS_DASHBOARD.md` and `PLAN_OF_ACTIONS.md` updated
- [ ] Security & privacy checklist in `docs/project-os/POLICIES.md` verified

## Reviewer Notes
- **Risk Level:** Low | Medium | High
- **Rollback Plan:** <Revert commit / feature flag / migration down script>
```

## 4. Human-vs-Agent Responsibility Matrix (RACI)
*R = Responsible (does the work), A = Accountable (final sign-off), C = Consulted, I = Informed*

| Activity / Phase | Human Lead | Orchestrator / Planning Skills | Implementation Agents | Governance / QA Skills |
| :--- | :---: | :---: | :---: | :---: |
| Phase 0: Vision & Masterplan | A / C | R | I | I |
| Phase 1: Architecture & ADRs | A | R | C | C |
| Phase 2: Policies & CI/CD Setup | A | C | C | R |
| Phase 3: Core Implementation | C / A (PRs) | I | R | C |
| Phase 4: Security & Perf Audit | A | I | C (remediation) | R |
| Phase 5: UAT & Business Sign-off | A / R | I | C (bug fixes) | R |
| Phase 6: Production Release | A | C | I | R (`cicd-engineer`) |

## 5. Escalation Rules
An agent MUST immediately pause, mark the task `[BLOCKED]` in `PROGRESS_DASHBOARD.md`, and escalate to the Human Lead when any of the following occur:
1. **Gate Lock:** Requested work requires production code before Phases 1 & 2 are `[APPROVED]`.
2. **Architectural Deviation:** Implementation requires violating an accepted ADR or `ARCHITECTURE.md`.
3. **Security / Compliance Trigger:** Discovery of a Critical/High vulnerability, secret exposure, or restricted OSS license.
4. **Repeated Failure:** The same test, build, or deployment step fails 3 consecutive times after targeted fixes.
5. **Ambiguous Requirements:** Business logic or acceptance criteria cannot be resolved from `MASTERPLAN.md` or `POLICIES.md`.
```

## 6. Exit Criteria (Definition of Done)
- [ ] `docs/project-os/COLLABORATION.md` defines Git branching, Conventional Commits, PR template, RACI matrix, and Escalation Rules.
- [ ] Rules align with human-review boundaries in `docs/project-os/POLICIES.md`.
- [ ] `docs/project-os/PROGRESS_DASHBOARD.md` is updated with progress and timestamp.
- [ ] Structured Role Handoff block is emitted targeting `cicd-engineer`.
