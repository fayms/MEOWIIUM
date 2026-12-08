# ADR-003: Client-Side HTML5 Canvas Pixel-Art Cat Avatar Engine

- **Status:** Accepted (Pending Formal Phase 1 Gate Approval)
- **Date:** 2026-12-08
- **Decision Makers:** Lead Systems Architect / Human Lead

## Context
Users upload arbitrary cat photos from phones or desktops and expect immediate, interactive feedback when tuning pixel resolution (`16×16`, `24×24`, `32×32`), color palettes (`Auto Fur`, `Cozy`, `Pastel`, `GameBoy`, `Crisp`), portrait frames, and face zoom/pan crop before publishing a cat profile.

## Decision
Implement the entire pixel-art quantization and framing pipeline client-side using HTML5 Canvas in `src/lib/pixelate.ts` (k-means adaptive 12–16 color palette quantization, nearest-neighbor upscaling to crisp `256×256` PNG, plus JPEG compression of original photos to `<= 900px` before upload).

## Consequences
### Positive
- Sub-10ms live interactive previews with zero server round-trips and zero Vercel Function compute/memory cost.
- Client-side resizing shrinks multi-megabyte smartphone photos to lightweight uploads before hitting Supabase Storage.
- Outputs deterministic raster PNGs, allowing the `cat-avatars` Storage bucket to reject SVG uploads completely.

### Negative / Trade-offs
- Processing runs on the user's device CPU; mitigated because k-means operates only on the downsampled `16×16`–`32×32` grid (at most 1,024 pixels, completing in <5ms even on budget phones).

## Alternatives Considered
1. **Serverless Next.js Route Handler with Sharp:** Rejected due to network round-trip lag during live slider adjustments and extra serverless cold-start/bandwidth cost.
2. **Generative AI Image-to-Pixel API:** Rejected due to per-image API costs, latency (5–15s), and risk of hallucinating inaccurate coat markings for missing-cat identification.
