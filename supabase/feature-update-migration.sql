-- ============================================================
-- IIUM Cat Map (MeowIIUM) — Feature Update & Admin RBAC Migration
-- Adds public.cat_photos gallery table, enforces admin-only
-- cat edit/delete & checkpoint coordinate updates, and grants
-- admin DELETE privileges on the cat-photos Storage bucket.
-- ============================================================

-- 1. Create public.cat_photos table for public gallery uploads
create table if not exists public.cat_photos (
  id uuid primary key default gen_random_uuid(),
  cat_id uuid not null references public.cats(id) on delete cascade,
  image_url text not null,
  caption text not null default '' check (char_length(caption) <= 300),
  uploaded_by text not null default 'IIUM Student' check (char_length(trim(uploaded_by)) between 1 and 80),
  created_at timestamptz not null default now()
);

create index if not exists idx_cat_photos_cat on public.cat_photos(cat_id, created_at desc);

grant select, insert on public.cat_photos to anon, authenticated;
grant delete on public.cat_photos to authenticated;

alter table public.cat_photos enable row level security;

drop policy if exists "Public read cat_photos" on public.cat_photos;
create policy "Public read cat_photos"
  on public.cat_photos for select
  to anon, authenticated
  using (true);

drop policy if exists "Community insert cat_photos" on public.cat_photos;
create policy "Community insert cat_photos"
  on public.cat_photos for insert
  to anon, authenticated
  with check (char_length(trim(image_url)) > 0);

drop policy if exists "Admin delete cat_photos" on public.cat_photos;
create policy "Admin delete cat_photos"
  on public.cat_photos for delete
  to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- 2. Enforce admin-only coordinate & metadata updates on public.checkpoints
revoke update on public.checkpoints from anon;
grant select on public.checkpoints to anon;
grant update (food_status, last_fed_at, last_fed_by) on public.checkpoints to anon;
grant select, insert, update, delete on public.checkpoints to authenticated;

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

-- 3. Enforce admin-only update and delete on public.cats
revoke update on public.cats from anon;
grant select, insert on public.cats to anon;
grant select, insert, update, delete on public.cats to authenticated;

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

-- 4. Allow admin deletion of objects in cat-photos Storage bucket
drop policy if exists "Admin delete cat-photos" on storage.objects;
create policy "Admin delete cat-photos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'cat-photos'
    and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );
