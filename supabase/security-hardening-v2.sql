-- ============================================================
-- IIUM Cat Map (MeowIIUM) — Pre-Launch Security Hardening v2
-- Idempotent migration locking down announcements, checkpoints,
-- cats, cat_photos, table CHECK constraints, and Storage buckets.
-- Run in Supabase Dashboard -> SQL Editor.
-- ============================================================

-- 1. Data Integrity CHECK Constraints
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

alter table public.cat_photos
  drop constraint if exists chk_cat_photos_caption_len;

alter table public.cat_photos
  add constraint chk_cat_photos_caption_len check (char_length(caption) <= 300);

-- 2. Announcements Lockdown (Admin-only UPDATE & DELETE)
revoke update, delete on public.announcements from anon;
grant select, insert on public.announcements to anon;
grant select, insert, update, delete on public.announcements to authenticated;

drop policy if exists "Community update announcements" on public.announcements;
drop policy if exists "Admin update announcements" on public.announcements;
drop policy if exists "Admin delete announcements" on public.announcements;

create policy "Admin update announcements"
  on public.announcements for update
  to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check (
    (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
    and char_length(trim(title)) between 1 and 150
    and char_length(description) <= 3000
  );

create policy "Admin delete announcements"
  on public.announcements for delete
  to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- 3. Checkpoints Column Lockdown (anon can only update feeding status columns)
revoke insert, update, delete on public.checkpoints from anon;
grant select on public.checkpoints to anon;
grant update (food_status, last_fed_at, last_fed_by) on public.checkpoints to anon;
grant select, insert, update, delete on public.checkpoints to authenticated;

drop policy if exists "Community update checkpoints" on public.checkpoints;
drop policy if exists "Admin full update checkpoints" on public.checkpoints;
drop policy if exists "Community update checkpoint feeding status" on public.checkpoints;

create policy "Admin full update checkpoints"
  on public.checkpoints for update
  to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check (
    (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
    and char_length(trim(name)) between 1 and 120
    and lat between -90 and 90
    and lng between -180 and 180
  );

create policy "Community update checkpoint feeding status"
  on public.checkpoints for update
  to anon
  using (true)
  with check (food_status in ('stocked', 'low', 'needs_refill'));

-- 4. Cats & Gallery Lockdown (no anon UPDATE or DELETE)
revoke update, delete on public.cats from anon;
grant select, insert on public.cats to anon;
grant select, insert, update, delete on public.cats to authenticated;

revoke update, delete on public.cat_photos from anon;
grant select, insert on public.cat_photos to anon;
grant select, insert, delete on public.cat_photos to authenticated;

drop policy if exists "Community update cats" on public.cats;
drop policy if exists "Admin update cats" on public.cats;
drop policy if exists "Admin delete cats" on public.cats;

create policy "Admin update cats"
  on public.cats for update
  to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check (
    (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
    and char_length(trim(name)) between 1 and 80
  );

create policy "Admin delete cats"
  on public.cats for delete
  to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admin delete cat_photos" on public.cat_photos;

create policy "Admin delete cat_photos"
  on public.cat_photos for delete
  to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- 5. Storage Bucket Hardening (no SVG MIME, 1.5 MB cap on cat-photos)
update storage.buckets
set
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'],
  file_size_limit = 1572864
where id = 'cat-photos';

update storage.buckets
set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id = 'cat-avatars';

drop policy if exists "Admin delete cat-photos" on storage.objects;

create policy "Admin delete cat-photos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'cat-photos'
    and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

-- 6. SECURITY DEFINER Function Hardening (locked search_path)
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

revoke all on function public.sync_checkpoint_on_feeding_log() from public, anon, authenticated;

drop trigger if exists trg_sync_checkpoint_on_feeding_log on public.feeding_logs;

create trigger trg_sync_checkpoint_on_feeding_log
  after insert on public.feeding_logs
  for each row
  execute function public.sync_checkpoint_on_feeding_log();
