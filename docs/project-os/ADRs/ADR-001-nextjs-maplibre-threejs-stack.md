# ADR-001: Next.js 15, MapLibre GL JS, OpenFreeMap & Code-Split Three.js 3D Stack

- **Status:** Accepted (Pending Formal Phase 1 Gate Approval)
- **Date:** 2026-12-08
- **Decision Makers:** Lead Systems Architect / Human Lead

## Context
MeowIIUM needs to render an interactive, pitched 3D campus map of IIUM Gombak featuring custom architectural landmarks (SHAS Mosque, Iqra' Monument, Kulliyyahs, Mahallah quads), 3D valley terrain, and hundreds of instanced tropical trees while keeping initial mobile load fast and operating at zero map-tile API cost for a student community project.

## Decision
Use **Next.js 15 (App Router) + TypeScript + Tailwind CSS v4 + shadcn/ui** hosted on **Vercel**, paired with **MapLibre GL JS v5 + OpenFreeMap** for keyless vector tiles and a custom **Three.js** WebGL layer (`src/components/map/iium-3d-world-layer.ts`) loaded asynchronously via `next/dynamic(..., { ssr: false })` and dynamic `import()`.

## Consequences
### Positive
- Zero recurring API billing for map tiles or geocoding; OpenFreeMap vector tiles and AWS Terrarium DEM tiles work out of the box.
- Code-splitting MapLibre and Three.js cut `/` First Load JS from `522 kB` (before Three.js) down to `253 kB`, enabling instant HUD shell paint.
- Full control over custom 3D `.glb` IIUM landmarks and TopoExport-style `InstancedMesh` tropical trees with explicit WebGL disposal on unmount.

### Negative / Trade-offs
- Client devices require WebGL support for 3D landmarks; mitigated by offering `Lite 3D`, `2D/Minimal`, and `Satellite` modes plus strict geometry/material/texture cleanup in `onRemove()`.
- Uncompressed `.glb` landmarks (~1.4 MB combined across 19 files) add network transfer; mitigated by caching on Vercel CDN and planned Draco compression in `P3-T3`.

## Alternatives Considered
1. **Mapbox GL JS / Google Maps JavaScript API:** Rejected due to mandatory API keys, billing thresholds, and restrictive custom-model styling terms.
2. **Leaflet / OpenLayers:** Rejected because neither supports native pitched 3D vector extrusions, DEM terrain, and shared Three.js WebGL custom layers as cleanly as MapLibre GL JS.
