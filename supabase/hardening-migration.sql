-- ============================================================
-- IIUM Cat Map (MeowIIUM) — Security Hardening Migration
-- Applies table-level constraints, column-level UPDATE lockdown,
-- automatic feeding log trigger, and SVG XSS storage prevention.
-- ============================================================

-- 1. Table-Level Constraints
alter table public.checkpoints
  drop constraint if exists chk_checkpoints_lat,
  drop constraint if exists chk_checkpoints_lng,
  drop constraint if exists chk_checkpoints_name_len,
  drop constraint if exists chk_checkpoints_desc_len;

alter table public.checkpoints
  add constraint chk_checkpoints_lat check (lat between -90 and 90),
  add constraint chk_checkpoints_lng check (lng between -180 and 180),
  add constraint chk_checkpoints_name_len check (char_length(trim(name)) between 1 and 120),
  add constraint chk_checkpoints_desc_len check (char_length(description) <= 2000);

alter table public.cats
  drop constraint if exists chk_cats_name_len,
  drop constraint if exists chk_cats_health_notes_len;

alter table public.cats
  add constraint chk_cats_name_len check (char_length(trim(name)) between 1 and 80),
  add constraint chk_cats_health_notes_len check (char_length(health_notes) <= 2000);

alter table public.announcements
  drop constraint if exists chk_announcements_title_len,
  drop constraint if exists chk_announcements_desc_len;

alter table public.announcements
  add constraint chk_announcements_title_len check (char_length(trim(title)) between 1 and 150),
  add constraint chk_announcements_desc_len check (char_length(description) <= 3000);

-- 2. Column-Level & RLS Lockdowns on public.checkpoints
revoke update on public.checkpoints from anon;
grant update (food_status, last_fed_at, last_fed_by) on public.checkpoints to anon;

drop policy if exists "Community update checkpoints" on public.checkpoints;
drop policy if exists "Admin full update checkpoints" on public.checkpoints;
drop policy if exists "Community update checkpoint feeding status" on public.checkpoints;

create policy "Admin full update checkpoints"
  on public.checkpoints for update
  to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Community update checkpoint feeding status"
  on public.checkpoints for update
  to anon, authenticated
  using (true)
  with check (food_status in ('stocked', 'low', 'needs_refill'));

-- 3. Automatic Feeding Log Trigger (SECURITY DEFINER, locked search_path)
create or replace function public.sync_checkpoint_on_feeding_log()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.checkpoints
  set
    food_status = 'stocked',
    last_fed_at = new.created_at,
    last_fed_by = new.fed_by
  where id = new.checkpoint_id;

  return new;
end;
$$;

-- Trigger functions do not need direct RPC execute privileges for API roles
revoke all on function public.sync_checkpoint_on_feeding_log() from public, anon, authenticated;

drop trigger if exists trg_sync_checkpoint_on_feeding_log on public.feeding_logs;

create trigger trg_sync_checkpoint_on_feeding_log
  after insert on public.feeding_logs
  for each row
  execute function public.sync_checkpoint_on_feeding_log();

-- 4. Prevent Stored SVG XSS in cat-avatars Storage Bucket
--    (Local preset sprites remain safely served from /public/sprites/*.svg)
update storage.buckets
set allowed_mime_types = array['image/png', 'image/webp']
where id = 'cat-avatars';
