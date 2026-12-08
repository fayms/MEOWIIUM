# Collaboration & Operating Protocol

- **Version:** 1.0.0
- **Status:** Approved
- **Last Updated:** 2026-12-08
- **Repository:** `https://github.com/hazlamwoo/MEOWIIUM`
- **Aligned Policies:** [POLICIES.md](./POLICIES.md)

## 1. Git Branching Strategy
- **`main`**: Always deployable, protected production branch. Direct pushes to `main` are discouraged once CI is active; merge via Pull Request after passing `.github/workflows/ci.yml` and Human Lead review.
- **Pre-Work Upstream Sync (Mandatory):** Before creating a branch, committing, or pushing, contributors and agents MUST run `git fetch origin` and inspect `git log origin/main -n 5 --oneline` to avoid overwriting concurrent upstream work (e.g., 3D landmark or geometry updates like `053a1c3`).
- **Short-Lived Feature Branches**: Branched from `origin/main` and merged via **Squash & Merge** to preserve a clean, revertible history.

| Branch Prefix | Purpose | Example |
| :--- | :--- | :--- |
| `feat/` | New feature, UI capability, or 3D landmark | `feat/P3-T3-draco-glb-compression` |
| `fix/` | Bug fix or runtime defect resolution | `fix/marker-pill-contrast` |
| `docs/` | Project-OS specs, ADRs, README, attribution | `docs/phase-2-governance` |
| `ci/` | GitHub Actions pipelines and Vercel deploy configs | `ci/add-pr-validation-workflow` |
| `chore/` | Dependency updates, linting, repository hygiene | `chore/bump-maplibre-gl` |
| `hotfix/` | Urgent production security or outage fix | `hotfix/patch-rls-policy` |

## 2. Commit Conventions (Conventional Commits)
Format: `<type>(<scope>): <imperative summary>`

- **Allowed types:** `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `security`.
- **Common scopes:** `map`, `3d`, `pixelate`, `supabase`, `rls`, `announcements`, `auth`, `ci`, `project-os`.
- **Task Linking:** Include the `PLAN_OF_ACTIONS.md` task ID in the commit body or footer when applicable (e.g., `Refs: P2-T2`).
- **Breaking Changes:** Must include `BREAKING CHANGE:` in the footer or `!` after the type/scope (e.g., `feat(supabase)!: drop legacy column`).

## 3. Pull Request Template
```markdown
## Summary
- **Task ID:** `P<N>-T<M>`
- **What changed:** <Concise summary of files and behavior>
- **Why:** <User or technical motivation referencing MASTERPLAN.md / ARCHITECTURE.md>

## Verification Evidence
- [ ] `npm run lint` passes with 0 errors and 0 warnings
- [ ] `npx tsc --noEmit` and `npm run build` succeed cleanly (`/` First Load JS <= 300 kB)
- [ ] Live browser check confirms 0 console errors, 0 CSP violations, and 0 failed network requests
- [ ] `docs/project-os/PROGRESS_DASHBOARD.md` and `PLAN_OF_ACTIONS.md` updated
- [ ] Security, RLS, licensing, and privacy checklist in `docs/project-os/POLICIES.md` verified

## Reviewer Notes
- **Risk Level:** Low | Medium | High
- **Human Sign-Off Required?** Yes (if touching Auth, RLS, SQL migrations, CSP, CI/CD, or Prod) | No
- **Rollback Plan:** <Revert PR commit / `vercel rollback` / backward-compatible SQL note>
```

## 4. Human-vs-Agent Responsibility Matrix (RACI)
*R = Responsible (does the work), A = Accountable (final sign-off), C = Consulted, I = Informed*

| Activity / Phase | Human Lead (`hazlamwoo` / `fayms`) | Orchestrator / Planning Skills | Implementation Agents | Governance / QA Skills |
| :--- | :---: | :---: | :---: | :---: |
| Phase 0: Vision & Masterplan | A / C | R (`masterplan-architect`) | I | I |
| Phase 1: Architecture & ADRs | A | R (`system-architect`) | C | C |
| Phase 2: Policies, Collab & CI/CD | A | C | C | R (`policy-governance`, `collaboration-manager`, `cicd-engineer`) |
| Phase 3: Core Implementation | C / A (PRs) | I | R | C |
| Phase 4: Security & Perf Audit | A | I | C (remediation) | R (`policy-governance`, `cicd-engineer`) |
| Phase 5: UAT & Business Sign-off | A / R | I | C (bug fixes) | R (`uat-coordinator`) |
| Phase 6: Production Release | A | C (`achievement-logger`) | I | R (`cicd-engineer`) |

## 5. Escalation Rules
An agent MUST immediately pause, mark the task `[BLOCKED]` in `docs/project-os/PROGRESS_DASHBOARD.md`, and escalate to the Human Lead when any of the following occur:
1. **Phase-Gate Lock:** Requested work requires creating or modifying production code (`src/`, `supabase/`, deployment manifests) before Phases 1 & 2 are explicitly marked `[APPROVED]` in `docs/project-os/PROGRESS_DASHBOARD.md`.
2. **Architectural Deviation:** Implementation requires violating an accepted ADR (`docs/project-os/ADRs/`) or `ARCHITECTURE.md` (e.g., switching map providers, adding paid APIs, or exposing `service_role` keys).
3. **Security / Compliance Trigger:** Discovery of a Critical/High CVE, leaked secret, failing Supabase Security Advisor lint, CSP violation, or restricted OSS license (`GPL`/`AGPL`/`SSPL`).
4. **Repeated Failure:** The same lint, typecheck, build, test, or deployment step fails 3 consecutive times after targeted fixes.
5. **Ambiguous Requirements:** Business logic, moderation rules, or acceptance criteria cannot be resolved from `MASTERPLAN.md` or `POLICIES.md`.
6. **External Auth / Destructive Cloud Action:** Any action requiring interactive browser OAuth (`gh auth login`, `vercel login`), destructive Postgres `DROP`/`TRUNCATE`, or disabling Vercel Deployment Protection for public launch.
