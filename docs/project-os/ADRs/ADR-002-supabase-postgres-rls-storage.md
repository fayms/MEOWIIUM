# ADR-002: Supabase Postgres with RLS, Storage Buckets & Hybrid Demo Fallback

- **Status:** Accepted (Pending Formal Phase 1 Gate Approval)
- **Date:** 2026-12-08
- **Decision Makers:** Lead Systems Architect / Human Lead

## Context
MeowIIUM requires relational persistence across checkpoints, campus cats, community announcements, and feeding logs, plus public image storage for uploaded cat photos and pixelated avatars, with low latency for Malaysian campus users and zero friction for local development/testing.

## Decision
Provision **Supabase** in **Singapore (`ap-southeast-1`)** using PostgreSQL 17 with Row Level Security (RLS), table-level `CHECK` constraints, and two public Storage buckets (`cat-photos` for JPEG/PNG/WebP up to 5 MB; `cat-avatars` restricted to PNG/WebP up to 1 MB to block Stored SVG XSS). Wrap all data operations in `src/lib/repository.ts` with an automatic `localStorage` Demo Mode fallback whenever Supabase env vars are absent.

## Consequences
### Positive
- Relational integrity via foreign keys (`ON DELETE CASCADE` / `ON DELETE SET NULL`), database-enforced `CHECK` constraints, and indexed queries close to IIUM Gombak (`ap-southeast-1`).
- Static preset cat sprites (`/public/sprites/*.svg`) remain fast and cacheable without risking user-uploaded SVG XSS in Supabase Storage.
- Contributors can run and demo the entire app locally without provisioning cloud credentials.

### Negative / Trade-offs
- Direct browser-to-Supabase PostgREST calls require careful RLS and column-level grant hygiene; mitigated via `supabase/hardening-migration.sql` and Supabase Security Advisors (`0` DB/RLS lints).

## Alternatives Considered
1. **Firebase Firestore + Cloud Storage:** Rejected due to weaker relational foreign-key cascades, lack of SQL `CHECK` constraints, and absence of Postgres triggers.
2. **Custom Node/Express + Self-Hosted Postgres:** Rejected due to unnecessary infrastructure maintenance overhead for a student-run campus app.
