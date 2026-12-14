# User Acceptance Testing (UAT) Plan & Sign-Off

- **Release Version:** v1.0.0
- **Test Environment:** Production (`https://meowiium.vercel.app`) & Local (`http://localhost:3000`)
- **Status:** Approved — `GO` for v1.0.0 Public Release
- **Last Updated:** 2026-12-15

## 1. UAT Scope & Entry Criteria
### Entry Criteria (Must be True Before Final Release Promotion)
- [x] Phase 3 Core Implementation (`P3-T1`, `P3-T2`, `P3-T3`) complete and `[APPROVED]`.
- [x] Database migrations applied on live Supabase (`sxiyqurwaxliusegwkqm`), including `supabase/security-hardening-v2.sql` (Supabase Advisors clean).
- [x] Phase 4 (`P4-T3`) complete: dependency audit clean (`0` CVEs), runtime/CSP hardening verified, and Leaked Password Protection recorded as `WAIVED — Supabase Free Tier, admin-only auth`.
- [x] Public access verified (`P6-T1`): Vercel Deployment Protection disabled for public access on `https://meowiium.vercel.app/`.

## 2. Business-Level Test Scenarios & Acceptance Criteria
| UAT ID | Persona | Scenario (Given / When / Then) | Acceptance Criteria | Result | Evidence / Notes |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **UAT-001** | IIUM Student | **Given** any visitor opens MeowIIUM, **When** the 3D campus atlas loads, **Then** IIUM Gombak buildings, walkways, 19 `.glb` landmarks, and zone-filtered checkpoints render cleanly on Desktop and Mobile (`390×844`). | Zero horizontal overflow, 0 console/CSP errors, 0 AWS DEM requests, visible OSM attribution, `Performance` default on mobile (`< 768px`). | `[PASS — PROD]` | Verified on `https://meowiium.vercel.app/` (`dd8bcd9`) across Desktop (`1280×800`) & Mobile (`390×844`) with `'wasm-unsafe-eval'` CSP & `immutable` `.glb` cache |
| **UAT-002** | IIUM Feeder | **Given** a student opens a checkpoint drawer, **When** they click **Mark Fed & Stocked** or **Needs Refill**, **Then** `feeding_logs` inserts cleanly and the checkpoint timestamp/status updates without login. | `trg_sync_checkpoint_on_feeding_log` updates `food_status`, `last_fed_at`, `last_fed_by`; `anon` cannot alter `lat`/`lng`/`name`. | `[PASS — PROD]` | Live `security-hardening-v2.sql` applied (Advisors clean) & Human Lead production UAT verified |
| **UAT-003** | IIUM Student | **Given** a visitor selects a preset sprite from the 18 IIUM pixel presets (`AddCatDialog`) and submits a cat (with optional photo), **When** saved, **Then** the cat appears under its Area group in Meowdex and unlocks cleanly. | Preset `/sprites/*.svg` assigned; optional EXIF-stripped photo (`<= 1.5 MB`) uploaded to `cat-photos` and listed in Cat Gallery. | `[PASS — PROD]` | EXIF-stripping `sanitize-image.ts` + live `https://meowiium.vercel.app/` UAT verified |
| **UAT-004** | Community Spotter | **Given** a visitor opens a cat detail modal (`CatDetailDialog`), **When** they upload a photo (`<= 5 MB` input sanitized to `<= 1.5 MB`, JPEG/PNG/WebP) with caption & spotter name, **Then** the photo immediately appends to the Cat Gallery lightbox. | Image saved in `cat-photos` bucket and `public.cat_photos`; legacy `original_image_url` preserved without duplication. | `[PASS — PROD]` | Hardened bucket limit (`1.5 MB`) & live UAT smoke test verified |
| **UAT-005** | Beta Explorer | **Given** any visitor opens MeowIIUM without logging in, **When** they enable browser GPS via **Beta Explorer · Enable GPS**, **Then** their clothed 3D cat-eared stickman avatar, 40m radar ring, and Nearby Cats Radar activate in real time. | No sign-in required; Male/Female outfit switch works immediately; `Follow Me` / `Following GPS` & upper-right `Map & 3D` dropdown clickable without occlusion. | `[PASS — PROD]` | Verified on Desktop (`1280×800`), Mobile (`390×844`), and live `https://meowiium.vercel.app/` (`Permissions-Policy: geolocation=(self)`) |
| **UAT-006** | Rescue Coordinator | **Given** a user posts or filters a Missing / Adoption / New Cat / Care notice in Radar, **When** they click a notice, **Then** the map flies to that checkpoint; admins resolve/reopen notices cleanly. | Missing badge pulses on map marker & desktop/mobile Radar banner; `anon` blocked from notice tampering per `security-hardening-v2.sql`. | `[PASS — PROD]` | Admin-gated notice resolution + privacy tip verified locally and in live production UAT |
| **UAT-007** | Admin | **Given** an authenticated admin (`app_metadata.role = 'admin'`) signs in, **When** they create/move/delete a checkpoint or edit/delete a cat or gallery photo, **Then** changes persist across reload and storage files clean up. | `Move Checkpoint` updates `lat`/`lng`; deleting cat or checkpoint cascades `cat_photos` and removes `cat-photos` objects. | `[PASS — PROD]` | Admin RBAC (`security-hardening-v2.sql`) + live `https://meowiium.vercel.app/` verified |
| **UAT-008** | Unauthorized User | **Given** an unauthenticated visitor or non-admin student, **When** attempting `UPDATE`/`DELETE` on `cats`, `cat_photos`, `announcements`, or `checkpoints` coordinates, **Then** Supabase RLS blocks mutation. | Returns RLS `403` / `42501`; zero unauthorized mutations; no destructive controls shown in UI. | `[PASS — PROD]` | Verified via `security-hardening-v2.sql` (Supabase Advisors clean) & public UI checks |
| **UAT-009** | Mobile User (`< 768px`) | **Given** a visitor uses a smartphone browser (`390×844`), **When** opening Quick Search, Area Cat Index, or Checkpoint Drawer, **Then** top bar stays single-row, FABs are `>= 44px`, and sheets dock cleanly at the bottom. | Bottom sheets (`rounded-t-2xl max-h-[82dvh]`) scroll smoothly via native `touch-pan-y` + `overscroll-contain` without panning background map. | `[PASS — PROD]` | Verified on Mobile (`390×844`) & Human Lead mobile production smoke tests (`manifest.webmanifest` + Oyen icons live) |
| **UAT-010** | Offline / Unconfigured | **Given** Supabase keys are absent or unreachable, **When** opening MeowIIUM, **Then** Local Demo Mode (`localStorage`) serves seeded IIUM checkpoints/cats and local Explorer profile switches. | Graceful demo fallback with zero crashes (`22` Vitest unit checks across `6` suites cover fallback CRUD & sanitization). | `[PASS — UNIT]` | `repository.test.ts` & `sanitize-image.test.ts` verified |

## 3. Edge-Case & Resilience Matrix
| Case ID | Dimension | Test Condition | Expected System Behavior | Result |
| :--- | :--- | :--- | :--- | :---: |
| **EC-01** | Input Boundary | Blank/oversized (`> 80` char) cat name, out-of-range coordinates (`lat > 90`), or `> 300` char photo caption | Clear validation error thrown (`1..80` name, `[-90, 90]`/`[-180, 180]` coords); no partial corruption | `[PASS — UNIT]` |
| **EC-02** | Admin-Only Auth | Unprivileged visitor clicks **Admin** or opens sign-in dialog | Shows strictly Admin Email/Password login (`app_metadata.role = 'admin'`); zero Google/Telegram or unconfigured OAuth provider options | `[PASS — LOCAL]` | Verified in browser (`1280×800` & `390×844`) |
| **EC-03** | Location Denial | User denies browser Geolocation or GPS is unavailable after signing into Beta Explorer | Banner surfaces explicit retry CTA & browser permission hint; 3D avatar & Nearby Radar stay safely disabled | `[PASS — CODE]` |
| **EC-04** | Stored XSS Prevention | Malicious `.svg` or oversized file attempted against `cat-avatars` / `cat-photos` | Rejected at client validator & Supabase bucket MIME allowlist; CSP blocks inline external script execution | `[PASS — DB/CSP]` |
| **EC-05** | WebGL & Tile Resilience | Device has high DPR (`3x`), low viewport width (`< 768px`), or WebGL context loss/teardown | DPR clamped (`1x` / `1.5x` / `2x`), mobile defaults to `Performance` (OSM buildings only), `onRemove` disposes GPU memory, `webglcontextlost`/`webglcontextrestored` recovers 3D world automatically | `[PASS — CODE]` |
| **EC-06** | Map Drag During GPS Follow | Explorer manually pans/drags map while `Follow Me` camera tracking is active | `dragstart` pauses `isFollowingUser` smoothly without fighting user input until **Follow Me** / **Recenter** is tapped | `[PASS — CODE]` |

## 4. Defect Severity SLAs & Release Gate Policy
| Severity | Definition | Release Blocker? | Target Fix SLA |
| :--- | :--- | :---: | :--- |
| **P0 — Blocker** | System outage, data loss/corruption, RLS/auth bypass, core map/feeding/cat flow broken | Yes (Hard Stop) | Immediate (< 4 hours) |
| **P1 — Critical** | Major feature unusable with no acceptable workaround (e.g., Telegram/Google login failing once enabled, broken mobile sheets) | Yes (Hard Stop) | < 24 hours |
| **P2 — Major** | Feature impaired but viable workaround exists | Conditional (Waiver required) | Next sprint / patch |
| **P3 — Minor** | Cosmetic, copy, or minor UX polish issue | No | Backlog |

## 5. Formal Go / No-Go Sign-Off Checklist
- [x] `npm test` (`22` unit tests across `6` suites), `npm run lint`, `tsc --noEmit`, and `npm run build` pass cleanly.
- [x] `npm audit --omit=dev` clean (`0 vulnerabilities`) and live `supabase/security-hardening-v2.sql` executed (Supabase Advisors clean).
- [x] Supabase Auth Leaked Password Protection (`P4-T3`): `[WAIVED — Supabase Free Tier, admin-only auth]`.
- [x] 100% of UAT scenarios and header checks (`Permissions-Policy`, `'wasm-unsafe-eval'`, scoped CORS, `immutable` cache on `.glb` models) verified on public `https://meowiium.vercel.app/` (`P5-T2`) with Vercel Deployment Protection disabled (`P6-T1`).
- [x] Zero open P0 (Blocker) or P1 (Critical) defects.
- [x] Rollback procedure (`vercel promote` / Instant Rollback) verified in `CICD_PIPELINE.md`.
- [x] **Stakeholder Sign-Off:** `Human Lead` — **Decision:** `APPROVED (GO — v1.0.0)` — **Date:** `2026-12-15`
