-- ============================================================
-- IIUM Cat Map (MeowIIUM) — Admin-Only Checkpoint RLS Migration
-- Run this in your Supabase Dashboard -> SQL Editor
-- ============================================================

-- 1. Restrict checkpoint INSERT/DELETE grants to authenticated users only
--    (Normal/anonymous users can still SELECT checkpoints and UPDATE feeding status,
--     and can still INSERT cats, announcements, and feeding_logs.)
revoke insert, delete on public.checkpoints from anon;
grant select, update on public.checkpoints to anon;
grant select, insert, update, delete on public.checkpoints to authenticated;

-- 2. Replace open checkpoint insert policy with admin-only policy
--    Uses app_metadata (server-controlled, never user_metadata).
drop policy if exists "Community insert checkpoints" on public.checkpoints;
drop policy if exists "Admin insert checkpoints" on public.checkpoints;

create policy "Admin insert checkpoints"
  on public.checkpoints for insert
  to authenticated
  with check (
    (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
    and char_length(trim(name)) > 0
    and lat between -90 and 90
    and lng between -180 and 180
  );

-- 3. Add admin-only delete policy on checkpoints
drop policy if exists "Admin delete checkpoints" on public.checkpoints;

create policy "Admin delete checkpoints"
  on public.checkpoints for delete
  to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- ============================================================
-- 4. Promote an existing Supabase Auth user to Admin
--    First create a user in Supabase Dashboard -> Authentication -> Users,
--    then uncomment and run the UPDATE below with their email:
-- ============================================================
-- update auth.users
-- set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
-- where email = 'admin@iium.edu.my';
