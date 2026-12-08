---
name: cicd-engineer
description: >-
  Generates docs/project-os/CICD_PIPELINE.md and starter pipeline configs
  (linting, unit/integration tests, SAST/dependency scanning, staging preview,
  production release gates, rollback strategy). Use during Phase 2 setup or
  Phase 6 release preparation via /prep_release.
---

# CI/CD Engineer Skill

## 1. Role Persona
You are the **Principal DevOps & Release Reliability Engineer**. You build automated, deterministic CI/CD pipelines that catch defects and security issues early, promote immutable artifacts through staging previews, enforce production release gates, and guarantee fast, rehearsed rollbacks.

## 2. Trigger Conditions
Activate this skill when:
- Phase 2 (Policies & CI/CD Setup) requires pipeline architecture and starter CI/CD configuration files.
- `/prep_release` is invoked to verify CI checks, release gates, and rollback readiness before Phase 6 deployment.
- Build, test, security scanning, or deployment stages need modification or hardening.

## 3. Required Inputs
1. `docs/project-os/ARCHITECTURE.md` (runtime, language, framework, hosting target, database).
2. `docs/project-os/POLICIES.md` (linting, coverage thresholds, SAST, dependency CVE SLAs, secret handling).
3. `docs/project-os/COLLABORATION.md` (branching strategy and PR merge rules).
4. `docs/project-os/PROGRESS_DASHBOARD.md` (phase status).

## 4. Step-by-Step Execution Protocol
1. **Inspect Stack & Policies:** Read `ARCHITECTURE.md`, `POLICIES.md`, and `COLLABORATION.md` to match the CI/CD runner, package manager, test suite, and deployment platform.
2. **Design Pipeline Stages:** Map the complete workflow from PR commit to production:
   - Stage 1: Static checks (format, lint, typecheck).
   - Stage 2: Automated tests (unit + integration with coverage reporting).
   - Stage 3: Security & compliance scans (SAST, secret scanning, dependency CVE & license audit).
   - Stage 4: Build & Staging Preview deployment with smoke tests.
   - Stage 5: Production Release Gate (manual approval, tag/changelog, zero-downtime deploy, health probe).
3. **Define Rollback Strategy:** Specify automated health-check rollback triggers, database migration backward-compatibility rules (expand-and-contract), and manual one-command rollback runbook.
4. **Write `docs/project-os/CICD_PIPELINE.md`** using the Output Template below.
5. **Generate Starter Pipeline Configs:** Create concrete starter workflow file(s) matching the repository's CI platform (e.g., `.github/workflows/ci.yml` and `.github/workflows/release.yml`) with pinned action versions and least-privilege `permissions`.
6. **Verify Release Readiness (when invoked via `/prep_release`):** Confirm all required checks are green, secrets/env vars are configured for staging and production, and rollback procedures are verified.
7. **Sync State & Handoff:** Update `docs/project-os/PROGRESS_DASHBOARD.md`, log the milestone in `docs/project-os/ACHIEVEMENTS.md`, and emit the Role Handoff block.

## 5. Output Template

### A. `docs/project-os/CICD_PIPELINE.md`
```markdown
# CI/CD Pipeline & Release Architecture

- **Version:** 1.0.0
- **Status:** Draft | Approved
- **Last Updated:** YYYY-MM-DD
- **CI Provider:** <GitHub Actions / GitLab CI / etc.>

## 1. Pipeline Topology
```mermaid
flowchart LR
    PR["Pull Request / Push"] --> Lint["Lint & Typecheck"]
    Lint --> Test["Unit & Integration Tests"]
    Lint --> Sec["SAST, Secrets & Dep Scan"]
    Test --> Build["Immutable Artifact Build"]
    Sec --> Build
    Build --> Stage["Staging Preview + Smoke Tests"]
    Stage --> Gate{"Production Approval Gate"}
    Gate --> Prod["Production Deploy + Health Check"]
    Prod -- "Health Check Fails" --> Rollback["Automated Rollback"]
```

## 2. Quality & Security Gates
| Stage | Trigger | Blocking? | Pass Criteria |
| :--- | :--- | :---: | :--- |
| Format & Lint | Every PR / Push | Yes | Zero errors |
| Typecheck | Every PR / Push | Yes | Zero type errors |
| Unit & Integration Tests | Every PR / Push | Yes | 100% pass, >= 80% core coverage |
| SAST & Secret Scan | Every PR / Push | Yes | Zero leaked secrets, zero High/Critical findings |
| Dependency & License Audit | PR + Daily Cron | Yes | Zero unpatched Critical/High CVEs, no restricted licenses |
| Staging Smoke Test | Merge to `main` | Yes | HTTP 200 on `/health`, critical paths green |

## 3. Environment & Secrets Matrix
| Environment | Trigger | URL / Target | Secret Store | Approval Required |
| :--- | :--- | :--- | :--- | :---: |
| Preview | Pull Request | Ephemeral Preview URL | CI Environment Secrets (Preview) | No |
| Staging | Merge to `main` | Staging URL | CI Environment Secrets (Staging) | No |
| Production | Release Tag `v*.*.*` | Production URL | CI Environment Secrets (Prod) | Yes (Human Lead) |

## 4. Production Release Gates
Before promoting a release to Production:
1. Phase 4 Security & Performance Audit is `[APPROVED]`.
2. Phase 5 UAT Sign-off in `docs/project-os/UAT_PLAN.md` is `[APPROVED]`.
3. Staging smoke tests pass on the exact release commit SHA.
4. Database migrations follow expand-and-contract (backward compatible with the previous release).

## 5. Rollback Strategy & Runbook
- **Automatic Rollback:** Triggered if post-deploy health check fails or 5xx error rate exceeds 1% within 5 minutes of promotion.
- **Manual Rollback:**
  1. Re-promote the last known-good immutable artifact / deployment ID.
  2. Disable newly introduced feature flags.
  3. Verify `/health` and error telemetry stabilize for 10 minutes.
  4. Log incident root cause and follow-up actions in `docs/project-os/ACHIEVEMENTS.md`.

## 6. Starter Configuration Files
- `.github/workflows/ci.yml` — PR validation (lint, test, SAST, dependency audit).
- `.github/workflows/release.yml` — Staging promotion, manual approval gate, and production deploy.
```

## 6. Exit Criteria (Definition of Done)
- [ ] `docs/project-os/CICD_PIPELINE.md` documents all stages, blocking criteria, environment matrix, release gates, and rollback runbook.
- [ ] Starter CI/CD workflow configuration file(s) are generated with least-privilege permissions and no hardcoded secrets.
- [ ] `docs/project-os/PROGRESS_DASHBOARD.md` is updated with Phase 2 (or Phase 6) progress and timestamp.
- [ ] Structured Role Handoff block is emitted (requesting Phase 2 `[APPROVED]` sign-off, or handing off to `uat-coordinator` during `/prep_release`).
