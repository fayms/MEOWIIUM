# System Architecture Specification

- **Version:** 1.0.0
- **Status:** Approved
- **Last Updated:** 2026-12-08
- **Upstream Masterplan:** [MASTERPLAN.md](./MASTERPLAN.md)

## 1. Architectural Principles & Quality Attributes
- **Availability:** Target `99.9%` web availability via Vercel Edge CDN (`sin1`) + Supabase managed Postgres (`ap-southeast-1`), with automatic client-side `localStorage` Demo Mode fallback if Supabase credentials are absent or unreachable.
- **Latency & Bundle Budget:** Keep `/` initial First Load JS `<= 300 kB` (verified at `253 kB`) by dynamically code-splitting MapLibre GL JS (`next/dynamic`, `ssr: false`) and the Three.js 3D campus world layer (`import("./iium-3d-world-layer")`).
- **Security Posture:** Least-privilege database access via Postgres RLS + column-level `UPDATE` grants, server-controlled `app_metadata.role = 'admin'` RBAC for checkpoint mutations, raster-only avatar MIME allowlists (`image/png`, `image/webp`) preventing Stored SVG XSS, and strict HTTP security/CSP headers in `next.config.ts`.
- **Resource Discipline:** Deterministic WebGL disposal (`BufferGeometry`, `Material`, `Texture`, `InstancedMesh`, render lists, and async `GLTFLoader` cancellation guards) on layer removal and component unmount.

## 2. System Context & Container Diagram (C4)
```mermaid
flowchart LR
    Student["IIUM Student / Feeder"] --> Web["MeowIIUM Next.js App (Vercel sin1)"]
    Admin["IIUM Map Admin"] --> Web

    subgraph Browser["Client Browser Runtime"]
        Web --> Shell["App Shell & HUD (meow-iium-app.tsx)"]
        Shell -. "next/dynamic (ssr:false)" .-> Map["MapLibre GL JS Canvas (iium-cat-map.tsx)"]
        Map -. "dynamic import()" .-> World3D["Three.js 3D World Layer (iium-3d-world-layer.ts)"]
        Shell --> PixelEngine["HTML5 Canvas Pixelator (pixelate.ts)"]
        Shell --> Repo["Hybrid Repository (repository.ts)"]
    end

    Map --> OpenFreeMap["OpenFreeMap Vector Tiles"]
    Map --> Esri["Esri World Imagery (Satellite)"]
    Map --> Terrarium["AWS Terrarium DEM Tiles"]
    World3D --> Models["Static 3D GLB Models (/public/models/)"]

    Repo --> SupaAuth["Supabase Auth (Admin JWT)"]
    Repo --> SupaDB[("Supabase Postgres + RLS (ap-southeast-1)")]
    Repo --> SupaStorage[("Supabase Storage (cat-photos, cat-avatars)")]
    Repo -. "Fallback when unconfigured" .-> LocalStore[("Browser localStorage")]
```

## 3. Core Data Flow

### A. Community Cat Photo Upload & Pixelation Flow
```mermaid
sequenceDiagram
    actor User as IIUM Student
    participant UI as AddCatDialog
    participant Canvas as Pixelate Engine (Browser)
    participant Repo as repository.ts
    participant Storage as Supabase Storage
    participant DB as Supabase Postgres (RLS)

    User->>UI: Uploads cat photo + fills inquiry form
    UI->>Canvas: pixelateImageToDataUrl(photo, opts)
    Canvas-->>UI: 256x256 PNG pixel avatar + compressed JPEG photo
    User->>UI: Submits cat profile
    UI->>Repo: createCatRecord(input)
    Repo->>Storage: Upload PNG to cat-avatars & JPEG to cat-photos
    Storage-->>Repo: Public CDN URLs
    Repo->>DB: INSERT INTO public.cats (validated by CHECK + RLS)
    DB-->>Repo: Created Cat row
    Repo-->>UI: Renders new pixel marker on IIUM 3D map
```

### B. Automatic Feeding Station Check-In Flow
```mermaid
sequenceDiagram
    actor Feeder as IIUM Volunteer
    participant Drawer as CheckpointDrawer
    participant Repo as repository.ts
    participant DB as Supabase Postgres
    participant Trigger as trg_sync_checkpoint_on_feeding_log

    Feeder->>Drawer: Clicks "Mark Fed & Stocked"
    Drawer->>Repo: logCheckpointFeeding(id, fedBy, "stocked")
    Repo->>DB: INSERT INTO public.feeding_logs
    DB->>Trigger: AFTER INSERT (SECURITY DEFINER)
    Trigger->>DB: UPDATE public.checkpoints SET food_status='stocked', last_fed_at, last_fed_by
    DB-->>Repo: Created feeding log timestamp
    Repo-->>Drawer: Updates station status & map marker ring
```

## 4. Tech Stack Justification
| Layer | Technology | Rationale | Rejected Alternatives | ADR |
| :--- | :--- | :--- | :--- | :--- |
| Frontend Framework | Next.js 15 (App Router) + React 19 + TypeScript (strict) | Static prerendering, `next/dynamic` code-splitting, native security `headers()`, zero-config Vercel Edge hosting | Vite SPA (lacks built-in header/SSR primitives), Remix (heavier deployment footprint) | [ADR-001](./ADRs/ADR-001-nextjs-maplibre-threejs-stack.md) |
| Styling & UI | Tailwind CSS v4 + shadcn/ui (Radix UI) + Lucide | Accessible headless dialogs/selects/tabs with full design control over IIUM teal/terracotta/sandstone theme | MUI / Chakra UI (larger bundle, harder custom retro-pixel styling) | [ADR-001](./ADRs/ADR-001-nextjs-maplibre-threejs-stack.md) |
| Map & 3D Engine | MapLibre GL JS v5 + OpenFreeMap + Three.js (`GLTFLoader`, `InstancedMesh`) | Open-source WebGL vector map with 0 API-key cost, custom 3D `.glb` IIUM landmarks, and 3D DEM terrain | Mapbox GL JS / Google Maps JS (usage billing & proprietary API keys), Leaflet (no native 3D pitch/WebGL) | [ADR-001](./ADRs/ADR-001-nextjs-maplibre-threejs-stack.md) |
| Pixel Avatar Engine | Client-side HTML5 Canvas (`src/lib/pixelate.ts`) | Instant zero-latency preview, zero server compute cost, works offline/demo, outputs crisp 256×256 PNGs | Server-side Sharp / Python Pillow API (adds latency, serverless memory overhead, cold starts) | [ADR-003](./ADRs/ADR-003-client-side-pixel-avatar-engine.md) |
| Database, Auth & Storage | Supabase (Postgres 17 + RLS + Auth + Storage) in `ap-southeast-1` | Low latency to Malaysia, native Postgres RLS/triggers/CHECK constraints, integrated Storage buckets & Auth JWTs | Firebase Firestore (weaker relational joins/CHECK constraints), self-hosted Postgres + S3 (higher ops burden) | [ADR-002](./ADRs/ADR-002-supabase-postgres-rls-storage.md) |
| Hosting & Edge | Vercel (`acme-9ceb1/meowiium`, `sin1` edge) | Native Next.js optimization, global CDN caching for `.glb` assets, instant CLI & Git deployments | Self-managed VPS / Docker (manual TLS, scaling, and CDN ops) | [ADR-001](./ADRs/ADR-001-nextjs-maplibre-threejs-stack.md) |

## 5. Database Schema
```mermaid
erDiagram
    CHECKPOINTS ||--o{ CATS : hosts
    CHECKPOINTS ||--o{ FEEDING_LOGS : records
    CHECKPOINTS ||--o{ ANNOUNCEMENTS : references
    CATS ||--o{ ANNOUNCEMENTS : featured_in

    CHECKPOINTS {
        uuid id PK
        text name "1..120 chars"
        text zone
        text category "feeding_spot|shelter|nap_spot|care_point"
        text description "<= 2000 chars"
        double lat "-90..90"
        double lng "-180..180"
        text feeding_schedule
        text food_status "stocked|low|needs_refill"
        timestamptz last_fed_at
        text last_fed_by
        timestamptz created_at
    }

    CATS {
        uuid id PK
        uuid checkpoint_id FK
        text name "1..80 chars"
        text coat_color
        text gender "male|female|unknown"
        text age_group "kitten|young|adult|senior"
        text neutered_status "ear_tipped|neutered|not_neutered|unknown"
        smallint friendliness "1..5"
        text[] personality_tags
        text favorite_food
        text health_notes "<= 2000 chars"
        text original_image_url
        text pixel_avatar_url
        text pixel_style
        text status "campus_resident|missing|for_adoption|adopted"
        text spotter_name
        timestamptz last_seen_at
        timestamptz created_at
    }

    ANNOUNCEMENTS {
        uuid id PK
        text type "missing|new_cat|adoption|care_alert"
        text title "1..150 chars"
        text description "<= 3000 chars"
        uuid cat_id FK
        uuid checkpoint_id FK
        text image_url
        text pixel_avatar_url
        text contact_info
        text author_name
        text status "active|resolved"
        timestamptz created_at
    }

    FEEDING_LOGS {
        uuid id PK
        uuid checkpoint_id FK
        text fed_by
        text food_type
        text notes
        timestamptz created_at
    }
```

### Indexing & Retention Strategy
- **Foreign Key & Hot-Path Indexes:** `idx_cats_checkpoint`, `idx_cats_status`, `idx_announcements_cat`, `idx_announcements_checkpoint`, `idx_announcements_type_status (type, status)`, and `idx_feeding_logs_checkpoint`.
- **Cascades:** Deleting a checkpoint cascades to dependent `cats` and `feeding_logs`, and sets `announcements.checkpoint_id = null` to preserve community alert history. Deleting a cat sets `announcements.cat_id = null`.
- **Retention:** Active campus records persist indefinitely; resolved announcements remain queryable for historical reference (hidden by default in UI); feeding logs are append-only operational history (prunable >12 months if table growth requires).

## 6. API Contracts (Supabase Data API & Storage)
All client calls execute over HTTPS against `https://sxiyqurwaxliusegwkqm.supabase.co` authenticated with the publishable key (`apikey`) plus an optional Admin Bearer JWT.

| Method | Endpoint | Auth / Role | Request Payload | Success Response | Error Codes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/rest/v1/checkpoints?select=*&order=name.asc` | `anon` / `authenticated` | Query params | `200 OK` (`Checkpoint[]`) | `401`, `500` |
| `POST` | `/rest/v1/checkpoints` | Admin JWT (`app_metadata.role = 'admin'`) | `{ name, zone, category, description, lat, lng, feeding_schedule, food_status }` | `201 Created` (`Checkpoint`) | `400`, `401`, `403` (RLS) |
| `PATCH` | `/rest/v1/checkpoints?id=eq.:id` | `anon` (columns: `food_status, last_fed_at, last_fed_by`) or Admin JWT (full) | `{ food_status, last_fed_at, last_fed_by }` | `200 OK` / `204 No Content` | `400`, `403` (column grant / RLS) |
| `DELETE` | `/rest/v1/checkpoints?id=eq.:id` | Admin JWT (`app_metadata.role = 'admin'`) | Query param `id` | `200 OK` (`[{ id }]`) | `401`, `403` (RLS) |
| `POST` | `/rest/v1/feeding_logs` | `anon` / `authenticated` | `{ checkpoint_id, fed_by, food_type }` *(fires trigger updating `checkpoints`)* | `201 Created` (`{ created_at }`) | `400`, `403`, `409` (FK) |
| `GET` / `POST` / `PATCH` | `/rest/v1/cats` | `anon` / `authenticated` | Cat profile or `{ status, last_seen_at }` | `200 OK` / `201 Created` | `400` (CHECK), `403`, `409` |
| `GET` / `POST` / `PATCH` | `/rest/v1/announcements` | `anon` / `authenticated` | Notice payload or `{ status }` | `200 OK` / `201 Created` | `400` (CHECK), `403` |
| `POST` | `/storage/v1/object/cat-photos/:path` | `anon` / `authenticated` | Binary (`image/jpeg`, `image/png`, `image/webp`, <= 5 MB) | `200 OK` | `400`, `413`, `415` |
| `POST` | `/storage/v1/object/cat-avatars/:path` | `anon` / `authenticated` | Binary (`image/png`, `image/webp`, <= 1 MB; SVG blocked) | `200 OK` | `400`, `413`, `415` |
| `POST` | `/auth/v1/token?grant_type=password` | Admin credentials | `{ email, password }` | `200 OK` (Session + JWT) | `400`, `401`, `429` |

## 7. Architecture Decision Records Index
- [ADR-001: Next.js 15, MapLibre GL JS, OpenFreeMap & Code-Split Three.js 3D Stack](./ADRs/ADR-001-nextjs-maplibre-threejs-stack.md)
- [ADR-002: Supabase Postgres with RLS, Storage Buckets & Hybrid Demo Fallback](./ADRs/ADR-002-supabase-postgres-rls-storage.md)
- [ADR-003: Client-Side HTML5 Canvas Pixel-Art Cat Avatar Engine](./ADRs/ADR-003-client-side-pixel-avatar-engine.md)
- [ADR-004: Admin `app_metadata` RBAC & `SECURITY DEFINER` Feeding Log Trigger](./ADRs/ADR-004-admin-app-metadata-rbac-and-feeding-trigger.md)
