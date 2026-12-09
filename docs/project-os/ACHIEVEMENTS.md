# Project Achievements, Changelog & Lessons Learned

- **Last Updated:** `2026-12-10 00:47`

## 1. Completed Milestones

| Date | Phase | Milestone | Owner / Skill | Verified Artifact |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-08 | Bootstrap | Installed Project-OS rules, 8 modular skills, 4 slash-command workflows, and tracking dashboard | Lead Systems Architect | `docs/project-os/PROGRESS_DASHBOARD.md` |
| 2026-12-07 | Phase 3 (v1 Baseline) | Built MeowIIUM interactive 3D IIUM Gombak cat map, pixel-art avatar studio, announcements board, and live Supabase backend (`ap-southeast-1`) | Implementation Agent | `src/`, `supabase/schema.sql`, `public/models/` |
| 2026-12-07 | Phase 4 (Hardening) | Applied Supabase CHECK constraints, column-level UPDATE lockdown, feeding-log trigger, SVG XSS bucket restriction, dynamic 3D splitting, WebGL disposal, CSP headers, OSM attribution, and MIT license; pushed commit `cfd0442` to `main` | `policy-governance` / Implementation Agent | `supabase/hardening-migration.sql`, `next.config.ts`, `LICENSE` |
| 2026-12-08 | Deployment Preview | Deployed `meowiium` to Vercel (`https://meowiium.vercel.app`, `sin1` edge) with Supabase env vars verified `HTTP 200` | DevOps / Vercel CLI | `https://meowiium.vercel.app` |
| 2026-12-08 | Phase 0 | Finalized MeowIIUM Masterplan (vision, personas, scope/non-goals, KPIs, 6 scored risks) and Phases 0–6 atomic WBS | `masterplan-architect` | `docs/project-os/MASTERPLAN.md`, `docs/project-os/PLAN_OF_ACTIONS.md` |
| 2026-12-08 | Phase 1 | Authored System Architecture specification (C4, Sequence, ER diagrams, API contracts) and 4 foundational ADRs | `system-architect` | `docs/project-os/ARCHITECTURE.md`, `docs/project-os/ADRs/ADR-001`..`004` |
| 2026-12-08 | Phase 2 | Authored Engineering, Security, Privacy, Licensing & AI Governance Policies | `policy-governance` | `docs/project-os/POLICIES.md` |
| 2026-12-08 | Phase 2 | Defined Git branching strategy, Conventional Commits, PR template, RACI matrix, and escalation rules (`P2-T2`) | `collaboration-manager` | `docs/project-os/COLLABORATION.md` |
| 2026-12-08 | Phase 2 | Authored CI/CD pipeline architecture, rollback runbook, and GitHub Actions workflows (`P2-T3`) | `cicd-engineer` | `docs/project-os/CICD_PIPELINE.md`, `.github/workflows/ci.yml`, `.github/workflows/release.yml` |
| 2026-12-08 | Phases 0–2 | Human Lead explicitly approved Phases 0, 1, and 2 (`P1-T3`, `P2-T4`), unlocking Phase-Gate Lock for Phase 3 | Human Lead | `docs/project-os/PROGRESS_DASHBOARD.md` |
| 2026-12-09 | Phase 3 | Delivered full mobile browser responsiveness (viewport `dvh`, safe-area insets, non-colliding top HUD, swipeable filters, mobile 3D layers popover, bottom-sheet checkpoint drawer, and mobile modal framing) verified at `390×844` | Implementation Agent | `src/app/layout.tsx`, `src/app/globals.css`, `src/components/meow-iium-app.tsx`, `src/components/map/iium-cat-map.tsx`, `src/components/checkpoints/checkpoint-drawer.tsx`, `src/components/ui/dialog.tsx` |
| 2026-12-09 | Deployment | Pushed commit `f0d1f59` to `hazlamwoo/MEOWIIUM` (`main`) and deployed production build `dpl_6cWuCZZsp6E5DkN1oxYjB57Pmpr3` to `https://meowiium.vercel.app` (`READY`, `HTTP 200 OK` + CSP headers) | `deploy-github-vercel` | `https://meowiium.vercel.app`, GitHub `f0d1f59` |
| 2026-12-09 | Phase 2 (CI/CD Sync) | Refreshed `gh` CLI token with `workflow` scope and pushed `.github/workflows/ci.yml` and `.github/workflows/release.yml` to `hazlamwoo/MEOWIIUM` (`main`) | `deploy-github-vercel` | GitHub `3041394` |
| 2026-12-09 | Phase 3 (Feature Update) | Implemented `cat_photos` migration & admin RBAC RLS, 18 IIUM pixel sprite presets (8 new SVGs), public cat gallery + lightbox, collapsible area-grouped Cat Index, and Admin Move Checkpoint + Edit/Delete Cat controls | Implementation Agent | `supabase/feature-update-migration.sql`, `public/sprites/`, `src/lib/cat-sprites.ts`, `src/components/cats/`, `src/components/map/iium-cat-map.tsx` |
| 2026-12-09 | Migration & Deployment | Applied `feature_update_cat_photos_and_admin_rbac` to live Supabase (`sxiyqurwaxliusegwkqm`), pushed `5a4a9cc` to `hazlamwoo/MEOWIIUM` (`main`), and deployed production `dpl_F1fvSkZDuMLAtW6uNd6F9u2VGhfm` to `https://meowiium.vercel.app` (`READY`, `HTTP 200 OK`) | `deploy-github-vercel` | Supabase `cat_photos`, GitHub `5a4a9cc`, `https://meowiium.vercel.app` |
| 2026-12-09 | Phase 3 / Phase 4 (Perf) | Removed 3D DEM terrain & idle render loop; added flat-plane anchoring, DPR clamping, batched OSM plinths/water, instanced traffic/walkers, priority Draco `.glb` loading + frustum culling, `Performance`/`Balanced`/`Ultra` quality switcher, and `React.memo` list cards | `performance-optimizer` / Implementation Agent | `src/components/map/iium-3d-world-layer.ts`, `src/components/map/iium-cat-map.tsx`, `src/lib/map-quality.ts`, `src/components/cats/cat-index-card.tsx`, `scripts/optimize-models.mjs` |
| 2026-12-10 | Phase 3 (Beta Explorer & Mobile Overhaul) | Added Google + Telegram (`/api/auth/telegram` `HMAC-SHA256`) explorer auth (`user_profiles` RLS), Male/Female Three.js explorer avatars, `zoom: 20.5` chase camera (`pitch: 60`), 40m pulsing ground radar ring, 150m `NearbyCatsRadar`, removed Hungry/logged-out Nearby panels, and overhauled `< 768px` mobile top bar & `72dvh` thumb-zone bottom sheets | Implementation Agent | `supabase/beta-explorer-migration.sql`, `src/app/api/auth/telegram/route.ts`, `src/components/auth/user-auth-dialog.tsx`, `src/lib/user-avatar-3d.ts`, `src/components/radar/nearby-cats-radar.tsx`, `src/components/meow-iium-app.tsx` |
| 2026-12-10 | Live Migration | Applied `beta_explorer_user_profiles` to live Supabase (`sxiyqurwaxliusegwkqm`) and verified `public.user_profiles` RLS policies & CHECK constraint | DevOps / Supabase MCP | Live `sxiyqurwaxliusegwkqm.public.user_profiles` |
| 2026-12-10 | Deployment | Pushed commit `90ab4ec` (`3D perf + Beta Explorer + mobile overhaul`) to `hazlamwoo/MEOWIIUM` (`main`) and deployed production `dpl_C9AUbua9WPAE2coU5ZiKFwJGidqp` to `https://meowiium.vercel.app` (`READY`, `HTTP 200 OK`) | `deploy-github-vercel` | GitHub `90ab4ec`, `https://meowiium.vercel.app` |
| 2026-12-10 | Phase 3 (`P3-T2`) | Added Vitest unit test suite (5 suites, 20 tests covering `utils`, `geo`, `cat-sprites`, `map-quality`, `telegram-auth` + `/api/auth/telegram`, and `repository` local demo fallback CRUD) wired into GitHub Actions `ci.yml` | Implementation Agent | `vitest.config.mts`, `src/lib/__tests__/`, `.github/workflows/ci.yml`, `package.json` |
| 2026-12-10 | Phase 3 (`P3-T3`) | Fixed Windows path/shell handling in `scripts/optimize-models.mjs` and Draco-compressed all 19 `.glb` campus landmarks (`1,422.8 KB` → `121.1 KB`, `-91.5%`); verified live `/draco/` browser decoding at `1280×800` with `0` console/WebGL errors | Implementation Agent | `scripts/optimize-models.mjs`, `public/models/*.glb`, `public/draco/` |
| 2026-12-10 | Phase 5 (`P5-T1` / `/prep_release`) | Executed `/prep_release` Tracks A–C: added `npm test` to `release.yml`, updated `CICD_PIPELINE.md`, authored `docs/project-os/UAT_PLAN.md`, audited prod dependencies (`npm audit`), and emitted NO-GO Release Readiness verdict | `cicd-engineer`, `uat-coordinator`, `achievement-logger`, `timeline-tracker` | `.github/workflows/release.yml`, `docs/project-os/CICD_PIPELINE.md`, `docs/project-os/UAT_PLAN.md`, `docs/project-os/PROGRESS_DASHBOARD.md` |
| 2026-12-10 | Deployment | Pushed commit `98c82e8` (`P3-T2` unit tests + `P3-T3` Draco `.glb` models + `/prep_release` docs) to `hazlamwoo/MEOWIIUM` (`main`) and deployed production `dpl_GusDsupX1AETvkGGesGH5SsqgmnK` to `https://meowiium.vercel.app` (`READY`) | `deploy-github-vercel` | GitHub `98c82e8`, `https://meowiium.vercel.app` |

## 2. Semantic Changelog

### [Unreleased]
#### Added
- Global orchestration governance rule (`.agents/rules/master-orchestration.md`) enforcing Phase-Gate Locks, State Sync, and Role Handoffs.
- Eight modular Project-OS skills under `.agents/skills/`: `masterplan-architect`, `system-architect`, `policy-governance`, `collaboration-manager`, `cicd-engineer`, `uat-coordinator`, `timeline-tracker`, and `achievement-logger`.
- Four slash-command workflows under `.agents/workflows/`: `/init_project`, `/plan_phase`, `/status`, and `/prep_release`.
- Foundational Project-OS specifications: `MASTERPLAN.md`, `PLAN_OF_ACTIONS.md`, `ARCHITECTURE.md`, `ADRs/ADR-001`..`ADR-004`, and `POLICIES.md`.
- Collaboration & Operating Protocol (`docs/project-os/COLLABORATION.md`) covering protected `main`, pre-work `git fetch` sync, Conventional Commits, PR template, Phases 0–6 RACI matrix, and escalation rules.
- CI/CD Pipeline & Release Architecture (`docs/project-os/CICD_PIPELINE.md`) plus least-privilege GitHub Actions workflows (`.github/workflows/ci.yml` and `.github/workflows/release.yml`).
- Interactive 3D IIUM Gombak campus cat atlas (`MapLibre GL JS` + `OpenFreeMap` + `Three.js` 19 `.glb` landmarks + TopoExport instanced tropical trees), client-side HTML5 Canvas pixel-art avatar studio, community Radar noticeboard, and Admin-only checkpoint RBAC (`supabase/admin-migration.sql`).
- Root MIT `LICENSE`, OpenStreetMap ODbL attribution badge, and photo upload rights consent notices.
- Mobile-responsive layout across phones (`360px`–`430px`): `viewportFit: "cover"`, `100dvh` layout, non-colliding top HUD, single-row swipeable zone filters, mobile Missing Cat banner, compact mobile 3D/Terrain/Style popover, bottom-sheet Checkpoint Drawer with mobile `flyTo` centering, and safe-area-aware action dock & dialogs.
- Role-based Admin Controls (`supabase/feature-update-migration.sql` + `cat_photos`), public Cat Photo Gallery with Lightbox & image uploader, collapsible Campus Area–grouped Meowdex Cat Index, and 8 new IIUM-themed pixel sprite SVGs (18 total presets in `src/lib/cat-sprites.ts`) replacing runtime canvas pixelation.
- **Beta Explorer Mode & Mobile Overhaul:** Google OAuth + Telegram (`POST /api/auth/telegram` `HMAC-SHA256`) authentication (`supabase/beta-explorer-migration.sql` `public.user_profiles`), procedural Three.js Male/Female campus avatars, `zoom: 20.5` chase camera (`pitch: 60`), 40m pulsing ground radar ring, 150m `NearbyCatsRadar`, removal of Hungry / logged-out Nearby panels, and `< 768px` compact single-row HUD + `72dvh` thumb-zone bottom sheets.
- **Automated Testing & Release Governance:** Vitest unit test suite (`5` suites, `20` passing tests) wired into `.github/workflows/ci.yml` & `release.yml`, plus UAT Plan (`docs/project-os/UAT_PLAN.md`).

#### Performance
- Code-split `IiumCatMap` via `next/dynamic(..., { ssr: false })` and `iium-3d-world-layer.ts` via dynamic `import()`, reducing `/` First Load JS to `258 kB`.
- Removed `raster-dem` / `setTerrain` / `queryTerrainElevation` and continuous `triggerRepaint()` idle loops; switched to flat-plane (`z = 0`) anchoring, DPR capping (`1x` / `1.5x` / `2x`), batched OSM water & courtyard geometry, 5-draw-call instanced vehicles/walkers, zoom-gated frustum-culled `.glb` landmarks with `DRACOLoader`, and `React.memo` list/map components.
- Added deterministic Three.js WebGL resource disposal (`BufferGeometry`, `Material`, `Texture`, `InstancedMesh`, render lists) and async `GLTFLoader` cancellation guards on layer removal.

#### Security
- Applied `supabase/hardening-migration.sql`: table-level `CHECK` constraints, column-level `UPDATE (food_status, last_fed_at, last_fed_by)` lockdown for `anon`, `SECURITY DEFINER` feeding-log sync trigger (`trg_sync_checkpoint_on_feeding_log`), and raster-only MIME restriction (`image/png`, `image/webp`) on `cat-avatars` preventing Stored SVG XSS.
- Configured `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: strict-origin-when-cross-origin` in `next.config.ts`.

## 3. Performance & Security Wins

| Date | Category | Win Description | Before | After | Verification |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 2026-12-08 | Governance | Enforced pre-code Phase-Gate Lock across all agents | Unstructured ad-hoc coding | Hard lock until Phases 1 & 2 `[APPROVED]` | `.agents/rules/master-orchestration.md` |
| 2026-12-07 | Performance | Code-split MapLibre + Three.js 3D campus layer out of initial `/` bundle | `522 kB` First Load JS (even prior to Three.js) | `253 kB` First Load JS (`150 kB` route) | `npm run build` (`next build` output) |
| 2026-12-07 | Security | Eliminated Stored SVG XSS vector & broad anonymous checkpoint updates | `image/svg+xml` allowed in `cat-avatars`; full table `UPDATE` for `anon` | Raster-only (`png`/`webp`), column-level `UPDATE` + `SECURITY DEFINER` trigger | Supabase `get_advisors(security)`: 0 DB/RLS lints |
| 2026-12-08 | Security | Deployed production HTTP security headers + scoped CSP | No custom security headers | CSP + `nosniff` + `DENY` + `strict-origin-when-cross-origin` + HSTS | `vercel curl https://meowiium.vercel.app -- -I` (`200 OK`) |
| 2026-12-09 | Performance | Removed 3D DEM terrain, idle RAF repaint loop, per-object traffic/walker draw calls (~110), and added DPR cap + quality modes | Unconditional `triggerRepaint()` idle loop + ~110 dynamic prop meshes + unthrottled DPR + AWS DEM tiles | 0 idle repaints in Performance/Balanced; batched water (2) & campus plinths (1); 5 instanced prop draw calls; DPR capped (`1`/`1.5`/`2`) | `npm run build` (`258 kB` First Load JS) & `localhost:3000` check (`0` AWS requests, `0` errors) |
| 2026-12-10 | Performance | Draco mesh compression + dedup/prune/weld across all 19 `.glb` campus landmarks (`npm run optimize:models`) | `1,456,928` bytes (`1,422.8 KB`; `shas-mosque.glb` `481.8 KB`) | `124,032` bytes (`121.1 KB`, `-91.5%`; `shas-mosque.glb` `19.5 KB`, `-96.0%`) | `npm run optimize:models` + live browser `/draco/` decode test (`0` console/WebGL errors, `200 OK`) |

## 4. Post-Mortem Lessons Learned

| Date | Issue / Blocker | Root Cause | Resolution | Preventive Guardrail |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-07 | Active map marker pill rendered white text on white background in Tailwind v4 | Static `bg-white/95` remained alongside conditional `bg-[#0f766e]` in the same class string and won CSS cascade specificity | Made background/border/text classes mutually exclusive in the ternary branch | Always inspect active/selected UI states visually in browser before sign-off |
| 2026-12-08 | Local working tree nearly diverged from upstream commit `053a1c3` (TopoExport 3D trees) before first Git push | Local workspace was initialized after downloading an earlier ZIP snapshot before `hazlamwoo` pushed `053a1c3` | Fetched `origin/main`, ran `git reset --mixed origin/main`, restored upstream tree files, and cleanly re-applied WebGL disposal on top before pushing `cfd0442` | Always fetch `origin/main` and inspect `git show --stat` before staging/pushing; formalize Git protocol in `COLLABORATION.md` (`P2-T2`) |
