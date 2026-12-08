# ADR-004: Admin `app_metadata` RBAC & `SECURITY DEFINER` Feeding Log Trigger

- **Status:** Accepted (Pending Formal Phase 1 Gate Approval)
- **Date:** 2026-12-08
- **Decision Makers:** Principal Security Officer / Lead Systems Architect

## Context
IIUM students need frictionless anonymous access to log feeding check-ins (`Mark Fed & Stocked` / `Needs Refill`), register cats, and post announcements, while authoritative campus checkpoints (`name`, `lat`, `lng`, `zone`, deletion) must be protected against unauthorized modification or vandalism.

## Decision
1. Enforce **Admin-Only Checkpoint Creation, Deletion & Full Updates** via Supabase Auth JWT claims reading **server-controlled** `(select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'` (never user-editable `user_metadata`).
2. Revoke broad `UPDATE` on `public.checkpoints` from `anon` and grant column-level `UPDATE (food_status, last_fed_at, last_fed_by)` only, guarded by RLS `food_status in ('stocked', 'low', 'needs_refill')`.
3. Create a locked `SECURITY DEFINER` trigger `public.sync_checkpoint_on_feeding_log()` (`set search_path = public`, `REVOKE ALL` from `public, anon, authenticated`) firing `AFTER INSERT ON public.feeding_logs` so routine feeding check-ins atomically sync `checkpoints` server-side without issuing a separate unauthenticated checkpoint update.

## Consequences
### Positive
- Eliminates privilege escalation via `user_metadata` and prevents anonymous users from renaming, relocating, or deleting campus checkpoints.
- Creates an auditable `feeding_logs` history row atomically synced with `checkpoints.last_fed_at` / `food_status`.
- Passes Supabase Security Advisors with zero database/RLS/function lints.

### Negative / Trade-offs
- Promoting a new admin requires a privileged SQL update to `auth.users.raw_app_meta_data` (documented in `supabase/admin-migration.sql`), and the admin must sign out and back in to refresh their JWT claims.

## Alternatives Considered
1. **Requiring Login for Every Student Action:** Rejected for v1 because login friction sharply reduces spontaneous cat sightings and feeding check-ins on campus.
2. **Checking `user_metadata.role` in RLS:** Rejected because `raw_user_meta_data` is user-modifiable in Supabase Auth and creates a critical privilege escalation vulnerability.
