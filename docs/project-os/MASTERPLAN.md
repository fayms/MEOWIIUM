# Project Masterplan

- **Project Name:** MeowIIUM — Interactive 3D IIUM Campus Cat Map
- **Version:** 1.0.0
- **Status:** Approved
- **Last Updated:** 2026-12-08

## 1. Executive Vision
Campus cats across the 700-acre International Islamic University Malaysia (IIUM) Gombak campus rely on decentralized student volunteers for daily feeding, TNR tracking, shelter care, and missing-cat recovery, yet coordination currently lives in fragmented Telegram/WhatsApp chats. **MeowIIUM** unifies campus feline welfare into an interactive 3D OpenFreeMap/MapLibre atlas of IIUM Gombak where students, staff, and IIUM Cat Club volunteers inspect feeding checkpoints, upload cat photos that auto-generate collectible pixel-art avatars, log cat health/TNR profiles, and broadcast urgent Missing, Adoption, New Cat, and Care notices in real time.

## 2. Target Users & Personas
| Persona | Primary Goal | Key Pain Point |
| :--- | :--- | :--- |
| **IIUM Student / Campus Cat Lover** | Discover friendly cats near their Kulliyyah or Mahallah, log sightings, and upload cat photos as pixel avatars | No central map of feeding spots or cat identities; hard to tell which cats are already TNR ear-tipped or fed |
| **IIUM Cat Club Feeder / Volunteer** | Track which feeding stations are stocked vs. needing refill and coordinate daily feeding runs | Duplicate feeding at popular spots while quieter checkpoints (e.g., KENMS, Mahallah Faruq) run dry |
| **Cat Adopter / Rescue Coordinator** | Broadcast urgent missing-cat alerts and adoptable kittens with exact campus locations and contact details | Alerts get buried quickly in general student chat groups without geographic context |
| **Campus Map Administrator** | Curate authoritative feeding checkpoints on campus without vandalism or duplicate pins | Open map write access risks spam pins or accidental deletion of established feeding stations |

## 3. Scope Boundaries
### In-Scope (v1 Release)
- **Interactive 3D IIUM Gombak Campus Atlas:** MapLibre GL JS + OpenFreeMap vector basemap (`Immersive 3D`, `Liberty 3D`, `Minimal`, `Satellite`), AWS Terrarium 3D terrain elevation, Daylight/Golden Hour/Night atmosphere modes, and 19 custom sculpted `.glb` 3D IIUM landmarks rendered via a code-split Three.js WebGL layer.
- **Feeding Checkpoints & Live Check-Ins:** Pre-seeded IIUM Gombak checkpoints (Kulliyyahs, SHAS Mosque, Dar al-Hikmah Library, Mahallahs) with feeding schedules, bowl status (`stocked`, `low`, `needs_refill`), one-click community feeding check-ins backed by an automatic Postgres trigger, and Street View links.
- **Cat Photo Upload & Client-Side Pixel-Art Avatar Studio:** Browser-based HTML5 Canvas pixelation (`16×16`, `24×24`, `32×32`, 5 palettes, 4 portrait frames, face zoom/pan crop) plus 10 handcrafted static pixel sprites and structured cat inquiry profiles (coat, gender, age, TNR status, friendliness, traits, favorite food, health notes).
- **Community Radar / Noticeboard:** Filterable Missing Cat, New Cat, Adoption, and Care Alert notices linked to cats and checkpoints with one-click map jump and active/resolved toggling.
- **Admin Checkpoint RBAC & Security Hardening:** Supabase Auth admin login (`app_metadata.role = 'admin'`) for adding/deleting checkpoints, table-level CHECK constraints, column-level `UPDATE` lockdowns on `checkpoints`, SVG XSS prevention on Storage uploads, HTTP CSP security headers, and OpenStreetMap ODbL / photo upload consent compliance.
- **Hybrid Persistence:** Live Supabase Postgres + Storage (`ap-southeast-1`) with automatic `localStorage` Demo Mode fallback when unconfigured, deployed to Vercel (`https://meowiium.vercel.app`).

### Explicit Non-Goals (Out of Scope for v1)
- **Public Student Account Registration / Social Profiles:** Community feeding logs, cat sightings, and notices remain frictionless without requiring every student to create an account (only admins authenticate in v1) to maximize campus participation.
- **In-App Payments or Donation Processing:** Financial donations to IIUM Cat Club are out of scope to avoid payment compliance (PCI-DSS) and accounting liability in v1.
- **Multi-Campus Support (Kuantan / Pagoh / Gambang):** v1 focuses exclusively on IIUM Gombak (3D landmarks, OSM geometries, and checkpoints) before generalizing to other IIUM campuses in v2.
- **Native iOS / Android Mobile Apps:** Delivered as a responsive web application first; native mobile wrappers are deferred post-v1.
- **AI/ML Cat Facial Recognition:** Cat identification relies on human-entered profiles and pixel-art avatars rather than biometric cat matching models.

## 4. Success Metrics & KPIs
| Metric | Baseline | Target | Measurement Source |
| :--- | :--- | :--- | :--- |
| Initial Route First Load JS (`/`) | 522 kB (pre-split, without Three.js) | <= 300 kB (currently 253 kB) | `next build` bundle output |
| Static Quality & Type Safety | N/A | 0 TypeScript errors, 0 ESLint errors | `tsc --noEmit` & `npm run lint` |
| Database Security Posture | Open anon `UPDATE`/`INSERT` | 0 DB/RLS Supabase Security Advisor lints | Supabase MCP `get_advisors(security)` |
| Runtime WebGL & CSP Stability | Unverified | 0 CSP violations, 0 console errors, 0 WebGL leaks on unmount | Chrome DevTools / Browser verification |
| Campus Checkpoint Coverage | 0 mapped spots | >= 12 core IIUM Gombak checkpoints live (14 active) | Supabase `public.checkpoints` count |
| Community Cat Registry Adoption | 0 logged cats | >= 50 IIUM campus cats cataloged within first semester | Supabase `public.cats` count |
| Feeding Check-In Freshness | Uncoordinated | >= 80% of active feeding spots updated within 24h | Supabase `public.feeding_logs` query |

## 5. Assumptions & Constraints
- **Technical Constraints:** Built on Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, shadcn/ui, MapLibre GL JS v5, Three.js, Supabase Free/Hobby tier (`ap-southeast-1`), and Vercel Hobby plan (`sin1` edge). No paid map API keys (uses keyless OpenFreeMap & AWS Terrarium DEM tiles).
- **Timeline / Resource Constraints:** Maintained by student developers and AI engineering agents collaborating via GitHub (`hazlamwoo/MEOWIIUM`) under Project-OS governance.
- **Compliance Constraints:** Must comply with OpenStreetMap ODbL attribution (`© OpenStreetMap contributors`) for vector tiles and `src/lib/iium-osm-geometries.ts`, Malaysian PDPA principles (minimal PII — optional display handles/contact only), user photo licensing consent on uploads, and MIT open-source licensing.

## 6. Risk Register
| Risk ID | Description | Likelihood (1-5) | Impact (1-5) | Score | Mitigation Plan | Owner |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- |
| R-01 | Anonymous spam or vandalism of campus checkpoints / notices | 3 | 4 | 12 | Lock checkpoint `INSERT`/`DELETE` to `app_metadata.role = 'admin'`, enforce column-level `UPDATE` + `CHECK` length limits, and add rate-limiting/CAPTCHA in v1.1 if abuse occurs | `policy-governance` |
| R-02 | Stored XSS via malicious SVG/file uploads to Supabase Storage | 2 | 5 | 10 | Restrict `cat-avatars` bucket to `image/png` and `image/webp`, enforce 1 MB / 5 MB size caps, and ship strict CSP headers in `next.config.ts` | `policy-governance` |
| R-03 | High mobile bandwidth & GPU/WebGL memory pressure from 3D `.glb` landmarks | 4 | 3 | 12 | Code-split map & Three.js layers via `next/dynamic`, dispose all WebGL geometries/materials/textures on unmount, provide `Lite 3D` + `2D/Minimal` fallback, and apply Draco `.glb` compression | `system-architect` |
| R-04 | Upstream OpenFreeMap or AWS Terrarium tile outage / rate throttling | 2 | 4 | 8 | Provide 4 switchable map styles (`Immersive 3D`, `Liberty 3D`, `Minimal`, `Satellite`) and graceful try/catch around DEM terrain loading | `system-architect` |
| R-05 | Vercel Deployment Protection blocks public IIUM student access on launch | 4 | 3 | 12 | Document and verify disabling Vercel Authentication for production in Project Settings (or binding a custom domain) during Phase 5/6 release checklist | `cicd-engineer` |
| R-06 | Missing OpenStreetMap ODbL attribution or unclear user photo upload rights | 2 | 4 | 8 | Render permanent non-obscured `© OpenStreetMap contributors` badge on map viewport, embed upload consent copy in both upload modals, and maintain MIT `LICENSE` + `README.md` credits | `policy-governance` |
