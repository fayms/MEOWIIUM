# User Acceptance Testing (UAT) Plan & Sign-Off

- **Release Version:** v1.0.0
- **Test Environment:** Production / Staging (`https://meowiium.vercel.app` & Local `http://localhost:3000`)
- **Status:** In Execution *(Pre-release checklist authored; awaiting Human Lead P5-T2 sign-off)*
- **Last Updated:** 2026-12-10

## 1. UAT Scope & Entry Criteria
### Entry Criteria (Must be True Before Final Release Promotion)
- [x] Phase 3 Core Implementation (`P3-T1`, `P3-T2`, `P3-T3`) complete on `main` (`npm test`, `npm run lint`, `tsc --noEmit`, `npm run build` green).
- [x] Database migrations applied on live Supabase (`sxiyqurwaxliusegwkqm`): baseline schema, `admin-migration`, `hardening-migration`, `feature-update-migration` (`cat_photos`), and `beta-explorer-migration` (`user_profiles`).
- [ ] Phase 4 (`P4-T3`) complete: CI workflow green on GitHub Actions, production dependency audit clean, and Supabase Auth Leaked Password Protection enabled.
- [ ] External OAuth/Bot configuration complete: Google OAuth Client ID/Secret + redirect URLs in Supabase Dashboard, Telegram `@BotFather` `/setdomain`, and `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME`, `TELEGRAM_BOT_TOKEN`, `SUPABASE_SERVICE_ROLE_KEY` populated in Vercel.
- [ ] Public access verified: Vercel Deployment Protection disabled for public student access (`P6-T1`).

## 2. Business-Level Test Scenarios & Acceptance Criteria
| UAT ID | Persona | Scenario (Given / When / Then) | Acceptance Criteria | Result | Evidence / Notes |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **UAT-001** | IIUM Student | **Given** any visitor opens MeowIIUM, **When** the 3D campus atlas loads, **Then** IIUM Gombak buildings, walkways, 19 `.glb` landmarks, and zone-filtered checkpoints render cleanly on Desktop and Mobile (`390×844`). | Zero horizontal overflow, 0 console/CSP errors, 0 AWS DEM requests, visible OSM attribution, `Performance` default on mobile (`< 768px`). | `[PASS — LOCAL]` | Verified in Desktop (`1280×800`) & Mobile (`390×844`) browser check |
| **UAT-002** | IIUM Feeder | **Given** a student opens a checkpoint drawer, **When** they click **Mark Fed & Stocked** or **Needs Refill**, **Then** `feeding_logs` inserts cleanly and the checkpoint timestamp/status updates without login. | `trg_sync_checkpoint_on_feeding_log` updates `food_status`, `last_fed_at`, `last_fed_by`; `anon` cannot alter `lat`/`lng`/`name`. | `[PENDING — PROD]` | DB trigger & column-level RLS verified via Supabase MCP |
| **UAT-003** | IIUM Student | **Given** a visitor selects a preset sprite from the 18 IIUM pixel presets (`AddCatDialog`) and submits a cat (with optional photo), **When** saved, **Then** the cat appears under its Area group in Meowdex and unlocks cleanly. | Preset `/sprites/*.svg` assigned; optional photo uploaded to `cat-photos` and listed in Cat Gallery. | `[PENDING — PROD]` | Area Cat Index verified locally; live storage insert to be smoke-tested |
| **UAT-004** | Community Spotter | **Given** a visitor opens a cat detail modal (`CatDetailDialog`), **When** they upload a photo (`<= 5 MB`, JPEG/PNG/WebP) with caption & spotter name, **Then** the photo immediately appends to the Cat Gallery lightbox. | Image saved in `cat-photos` bucket and `public.cat_photos`; legacy `original_image_url` preserved without duplication. | `[PENDING — PROD]` | Schema & RLS applied (`sxiyqurwaxliusegwkqm`) |
| **UAT-005** | Explorer (Google / Telegram) | **Given** a logged-out user clicks **Beta Explorer**, **When** they authenticate via Google OAuth or Telegram Widget and allow browser GPS, **Then** their Male/Female 3D avatar and 40m pulsing radar spawn on campus. | Nearby Cats Radar (`<= 150m` sweep, `<= 40m` Immediate Range check-ins) is strictly hidden when logged out or missing GPS; visible once authenticated + GPS granted. | `[BLOCKED — ENV]` | Logged-out hiding & dialog verified; live Google/Telegram awaits dashboard keys |
| **UAT-006** | Rescue Coordinator | **Given** a user posts or filters a Missing / Adoption / New Cat / Care notice in Radar, **When** they click a notice, **Then** the map flies to that checkpoint and active/resolved state toggles accurately. | Missing badge pulses on map marker & desktop/mobile Radar banner; resolved clears alert badge. | `[PENDING — PROD]` | Local test & repository paths verified |
| **UAT-007** | Admin | **Given** an authenticated admin (`app_metadata.role = 'admin'`) signs in, **When** they create/move/delete a checkpoint or edit/delete a cat or gallery photo, **Then** changes persist across reload and storage files clean up. | `Move Checkpoint` updates `lat`/`lng`; deleting cat cascades `cat_photos` and removes `cat-photos` objects. | `[PENDING — PROD]` | Admin RLS enforced (`anon` denied); Admin Login tab verified |
| **UAT-008** | Unauthorized User | **Given** an unauthenticated visitor or non-admin student, **When** attempting `UPDATE`/`DELETE` on `cats`, `cat_photos`, or `checkpoints` coordinates, **Then** Supabase RLS blocks mutation. | Returns RLS `403` / `42501`; zero unauthorized mutations; no destructive controls shown in UI. | `[PASS — DB]` | Verified via `execute_sql` & Supabase migrations |
| **UAT-009** | Mobile User (`< 768px`) | **Given** a visitor uses a smartphone browser (`390×844`), **When** opening Quick Search, Area Cat Index, or Checkpoint Drawer, **Then** top bar stays single-row, FABs are `>= 44px`, and sheets dock cleanly at the bottom. | Bottom sheets (`rounded-t-2xl max-h-[72dvh]`) scroll smoothly via `overscroll-contain` without panning background map. | `[PASS — LOCAL]` | Verified in browser (`>= 44px` buttons, `390px` exact width) |
| **UAT-010** | Offline / Unconfigured | **Given** Supabase keys are absent or unreachable, **When** opening MeowIIUM, **Then** Local Demo Mode (`localStorage`) serves seeded IIUM checkpoints/cats and local Explorer profile switches. | Graceful demo fallback with zero crashes (`20` Vitest unit checks cover fallback CRUD). | `[PASS — UNIT]` | `repository.test.ts` verified |

## 3. Edge-Case & Resilience Matrix
| Case ID | Dimension | Test Condition | Expected System Behavior | Result |
| :--- | :--- | :--- | :--- | :---: |
| **EC-01** | Input Boundary | Blank/oversized (`> 80` char) cat name, out-of-range coordinates (`lat > 90`), or `> 300` char photo caption | Clear validation error thrown (`1..80` name, `[-90, 90]`/`[-180, 180]` coords); no partial corruption | `[PASS — UNIT]` |
| **EC-02** | Telegram Auth Security | Expired `auth_date` (`> 86400s`), tampered payload, malformed hex hash, or missing server secrets | Returns HTTP `401` (`Expired` / `HMAC mismatch`), `400` malformed JSON, or `503` unconfigured | `[PASS — UNIT]` |
| **EC-03** | Location Denial | User denies browser Geolocation or GPS is unavailable after signing into Beta Explorer | Banner surfaces explicit retry CTA & browser permission hint; 3D avatar & Nearby Radar stay safely disabled | `[PASS — CODE]` |
| **EC-04** | Stored XSS Prevention | Malicious `.svg` or oversized file attempted against `cat-avatars` / `cat-photos` | Rejected at client validator & Supabase bucket MIME allowlist; CSP blocks inline external script execution | `[PASS — DB/CSP]` |
| **EC-05** | WebGL & Tile Resilience | Device has high DPR (`3x`), low viewport width (`< 768px`), or WebGL context teardown | DPR clamped (`1x` / `1.5x` / `2x`), mobile defaults to `Performance` (OSM buildings only), `onRemove` disposes GPU memory | `[PASS — CODE]` |
| **EC-06** | Map Drag During GPS Follow | Explorer manually pans/drags map while `Follow Me` camera tracking is active | `dragstart` pauses `isFollowingUser` smoothly without fighting user input until **Follow Me** / **Recenter** is tapped | `[PASS — CODE]` |

## 4. Defect Severity SLAs & Release Gate Policy
| Severity | Definition | Release Blocker? | Target Fix SLA |
| :--- | :--- | :---: | :--- |
| **P0 — Blocker** | System outage, data loss/corruption, RLS/auth bypass, core map/feeding/cat flow broken | Yes (Hard Stop) | Immediate (< 4 hours) |
| **P1 — Critical** | Major feature unusable with no acceptable workaround (e.g., Telegram/Google login failing once enabled, broken mobile sheets) | Yes (Hard Stop) | < 24 hours |
| **P2 — Major** | Feature impaired but viable workaround exists | Conditional (Waiver required) | Next sprint / patch |
| **P3 — Minor** | Cosmetic, copy, or minor UX polish issue | No | Backlog |

## 5. Formal Go / No-Go Sign-Off Checklist
- [x] `npm test` (`20` unit tests), `npm run lint`, `tsc --noEmit`, and `npm run build` pass cleanly.
- [ ] `npm audit --omit=dev --audit-level=high` clean (`P4-T3` blocker: currently reports `1 high` / `1 moderate` in `postcss <=8.5.22` nested under `next@15.5.29`; requires Next.js 16 upgrade decision or Human Lead security waiver) and GitHub Actions CI green on the release commit.
- [ ] Supabase Auth Leaked Password Protection enabled (`P4-T3`).
- [ ] External Google OAuth, BotFather `/setdomain`, and Vercel env vars configured and redeployed.
- [ ] 100% of UAT scenarios executed on public `https://meowiium.vercel.app` (`P5-T2`) with Vercel Deployment Protection disabled for students (`P6-T1`).
- [ ] Zero open P0 (Blocker) or P1 (Critical) defects.
- [ ] Rollback procedure (`vercel promote` / Instant Rollback) verified in `CICD_PIPELINE.md`.
- [ ] **Stakeholder Sign-Off:** `Human Lead` — **Decision:** `PENDING (UAT P5-T2 Required)` — **Date:** `Pending`
