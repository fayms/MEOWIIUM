# Plan of Actions (WBS: Phases 0–6)

- **Last Updated:** 2026-12-15
- **Active Phase:** Phase 6 — Production Release & Retrospective (v1.0.0 COMPLETE)

## Phase 0: Discovery
| Task ID | Task Description | Assigned Skill / Owner | Dependencies | Deliverable | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| P0-T1 | Finalize MeowIIUM vision, personas, scope boundaries, KPIs, and risk register | `masterplan-architect` | None | `docs/project-os/MASTERPLAN.md` | `[x]` |
| P0-T2 | Decompose Phases 0–6 into atomic, dependency-mapped tasks | `masterplan-architect` | P0-T1 | `docs/project-os/PLAN_OF_ACTIONS.md` | `[x]` |

## Phase 1: Architecture & Specs
| Task ID | Task Description | Assigned Skill / Owner | Dependencies | Deliverable | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| P1-T1 | Design C4 system diagrams, core data flows, Postgres ER schema, and API contracts | `system-architect` | P0-T1 | `docs/project-os/ARCHITECTURE.md` | `[x]` |
| P1-T2 | Record foundational architecture decisions (Stack, Supabase, Pixelator, Admin RBAC) | `system-architect` | P1-T1 | `docs/project-os/ADRs/ADR-001`..`ADR-004` | `[x]` |
| P1-T3 | Human Lead review and explicit `[APPROVED]` sign-off on Phase 1 Gate | Human Lead | P1-T1, P1-T2 | Updated `PROGRESS_DASHBOARD.md` Gate Log | `[x]` |

## Phase 2: Policies & CI/CD Setup
| Task ID | Task Description | Assigned Skill / Owner | Dependencies | Deliverable | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| P2-T1 | Establish OWASP/RLS security baselines, coding standards, privacy, licensing, and AI governance | `policy-governance` | P1-T1 | `docs/project-os/POLICIES.md` | `[x]` |
| P2-T2 | Define Git branching strategy, PR template, commit conventions, RACI matrix, and escalation rules | `collaboration-manager` | P2-T1 | `docs/project-os/COLLABORATION.md` | `[x]` |
| P2-T3 | Author CI/CD architecture, rollback runbook, and starter GitHub Actions workflow configs | `cicd-engineer` | P1-T1, P2-T1 | `docs/project-os/CICD_PIPELINE.md`, `.github/workflows/` | `[x]` |
| P2-T4 | Human Lead review and explicit `[APPROVED]` sign-off on Phase 2 Gate | Human Lead | P2-T1, P2-T2, P2-T3 | Updated `PROGRESS_DASHBOARD.md` Gate Log | `[x]` |

## Phase 3: Core Implementation
*Note: Existing brownfield v1 codebase (`src/`, `supabase/`, `public/models/`) was delivered prior to Project-OS adoption; further production code changes remain locked by Phase-Gate Lock until P1-T3 and P2-T4 are `[APPROVED]`.*

| Task ID | Task Description | Assigned Skill / Owner | Dependencies | Deliverable | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| P3-T1 | Deliver core Next.js + MapLibre + Three.js 3D campus atlas, pixel avatar studio, and Supabase layer | Implementation Agent | Baseline v1 / Gate Unlock | `src/`, `public/`, `supabase/` | `[x]` |
| P3-T2 | Add automated unit tests for `utils.ts`, `geo.ts`, `cat-sprites.ts`, `map-quality.ts`, `telegram-auth.ts`, and `repository.ts` fallback logic | Implementation Agent | P1-T3, P2-T4 (`[APPROVED]`) | Automated Vitest suite in CI (`npm test`) | `[x]` |
| P3-T3 | Apply Draco compression to `public/models/*.glb` and wire self-hosted `DRACOLoader` | Implementation Agent | P1-T3, P2-T4 (`[APPROVED]`) | Compressed `.glb` assets + loader (`1,422.8 KB` → `121.1 KB`) | `[x]` |

## Phase 4: Security & Performance Audit
| Task ID | Task Description | Assigned Skill / Owner | Dependencies | Deliverable | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| P4-T1 | Harden Supabase schema (`CHECK` constraints, column-level `UPDATE`, feeding trigger, SVG XSS block) | `policy-governance` | P3-T1 | `supabase/hardening-migration.sql` | `[x]` |
| P4-T2 | Code-split 3D map modules, enforce WebGL disposal, add CSP headers, OSM attribution & MIT license | `policy-governance` / `system-architect` | P3-T1 | `next.config.ts`, `LICENSE`, updated `src/components/map/` | `[x]` |
| P4-T3 | Execute `supabase/security-hardening-v2.sql`, verify live CSP/headers + `0` prod CVEs, and resolve Leaked Password Protection | `policy-governance` / `cicd-engineer` | P2-T3, P4-T1 | Clean live Supabase Advisors + Auth waiver (`WAIVED — Supabase Free Tier, admin-only auth`) | `[x]` |

## Phase 5: UAT & Sign-off
| Task ID | Task Description | Assigned Skill / Owner | Dependencies | Deliverable | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| P5-T1 | Author business UAT scenarios, edge-case matrix, defect SLAs, and sign-off checklist | `uat-coordinator` | P4-T3 *(pre-authored via `/prep_release`)* | `docs/project-os/UAT_PLAN.md` | `[x]` |
| P5-T2 | Execute UAT on public production/staging URL (mobile + desktop, admin + community flows) | Human Lead / `uat-coordinator` | P5-T1 | Signed `GO` in `UAT_PLAN.md` (`2026-12-15`) | `[x]` |

## Phase 6: Production Release & Retrospective
| Task ID | Task Description | Assigned Skill / Owner | Dependencies | Deliverable | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| P6-T1 | Disable Vercel Deployment Protection for public access, verify live headers, confirm rollback | `cicd-engineer` | P5-T2 (`[APPROVED]`) | Public `https://meowiium.vercel.app` release (`dd8bcd9`) | `[x]` |
| P6-T2 | Finalize Semantic Changelog (`v1.0.0`) and record v1.0 release readiness & lessons | `achievement-logger` | P6-T1 | `docs/project-os/ACHIEVEMENTS.md` & `PROGRESS_DASHBOARD.md` | `[x]` |
