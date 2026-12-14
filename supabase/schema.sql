-- ============================================================
-- IIUM Cat Map (MeowIIUM) — Supabase Database & Storage Schema
-- ============================================================

-- 1. Campus Checkpoints (Feeding Spots, Shelters, Nap Spots, Care Points)
create table if not exists public.checkpoints (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  zone text not null,
  category text not null check (category in ('feeding_spot', 'shelter', 'nap_spot', 'care_point')),
  description text not null default '',
  lat double precision not null,
  lng double precision not null,
  feeding_schedule text not null default 'Morning & Evening',
  food_status text not null default 'stocked' check (food_status in ('stocked', 'low', 'needs_refill')),
  last_fed_at timestamptz not null default now(),
  last_fed_by text not null default 'IIUM Cat Club',
  created_at timestamptz not null default now(),
  constraint chk_checkpoints_lat check (lat between -90 and 90),
  constraint chk_checkpoints_lng check (lng between -180 and 180),
  constraint chk_checkpoints_name_len check (char_length(trim(name)) between 1 and 120),
  constraint chk_checkpoints_desc_len check (char_length(description) <= 2000)
);

-- 2. Campus Cats linked to Checkpoints
create table if not exists public.cats (
  id uuid primary key default gen_random_uuid(),
  checkpoint_id uuid not null references public.checkpoints(id) on delete cascade,
  name text not null,
  coat_color text not null,
  gender text not null default 'unknown' check (gender in ('male', 'female', 'unknown')),
  age_group text not null default 'adult' check (age_group in ('kitten', 'young', 'adult', 'senior')),
  neutered_status text not null default 'unknown' check (neutered_status in ('ear_tipped', 'neutered', 'not_neutered', 'unknown')),
  friendliness smallint not null default 4 check (friendliness between 1 and 5),
  personality_tags text[] not null default '{}',
  favorite_food text not null default 'Kibble & wet food',
  health_notes text not null default '',
  original_image_url text,
  pixel_avatar_url text not null,
  pixel_style text not null default '24px · auto',
  status text not null default 'campus_resident' check (status in ('campus_resident', 'missing', 'for_adoption', 'adopted')),
  spotter_name text not null default 'IIUM Student',
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint chk_cats_name_len check (char_length(trim(name)) between 1 and 80),
  constraint chk_cats_health_notes_len check (char_length(health_notes) <= 2000)
);

-- 3. Community Announcements (Missing, New Cat, Adoption, Care Alert)
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('missing', 'new_cat', 'adoption', 'care_alert')),
  title text not null,
  description text not null,
  cat_id uuid references public.cats(id) on delete set null,
  checkpoint_id uuid references public.checkpoints(id) on delete set null,
  image_url text,
  pixel_avatar_url text,
  contact_info text not null default '',
  author_name text not null default 'IIUM Student',
  status text not null default 'active' check (status in ('active', 'resolved')),
  created_at timestamptz not null default now(),
  constraint chk_announcements_title_len check (char_length(trim(title)) between 1 and 150),
  constraint chk_announcements_desc_len check (char_length(description) <= 3000)
);

-- 4. Cat Photo Gallery (community uploads per cat)
create table if not exists public.cat_photos (
  id uuid primary key default gen_random_uuid(),
  cat_id uuid not null references public.cats(id) on delete cascade,
  image_url text not null,
  caption text not null default '',
  uploaded_by text not null default 'IIUM Student' check (char_length(trim(uploaded_by)) between 1 and 80),
  created_at timestamptz not null default now(),
  constraint chk_cat_photos_caption_len check (char_length(caption) <= 300)
);

-- 5. Feeding Logs (tracks recent checkpoint refills)
create table if not exists public.feeding_logs (
  id uuid primary key default gen_random_uuid(),
  checkpoint_id uuid not null references public.checkpoints(id) on delete cascade,
  fed_by text not null default 'IIUM Volunteer',
  food_type text not null default 'Dry kibble & fresh water',
  notes text not null default '',
  created_at timestamptz not null default now()
);

-- 6. Beta Explorer User Profiles (Google / Telegram / Email preferences)
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'IIUM Explorer',
  auth_provider text not null default 'google',
  avatar_gender text not null default 'male' check (avatar_gender in ('male', 'female')),
  is_beta_tester boolean not null default true,
  updated_at timestamptz not null default now()
);

-- Indexes (cover all FK columns and common filter predicates)
create index if not exists idx_cats_checkpoint on public.cats(checkpoint_id);
create index if not exists idx_cats_status on public.cats(status);
create index if not exists idx_announcements_cat on public.announcements(cat_id);
create index if not exists idx_announcements_checkpoint on public.announcements(checkpoint_id);
create index if not exists idx_announcements_type_status on public.announcements(type, status);
create index if not exists idx_cat_photos_cat on public.cat_photos(cat_id, created_at desc);
create index if not exists idx_feeding_logs_checkpoint on public.feeding_logs(checkpoint_id);

-- Explicit Data API grants (column-level UPDATE lockdown for anon on checkpoints)
grant select on public.checkpoints to anon;
grant update (food_status, last_fed_at, last_fed_by) on public.checkpoints to anon;
grant select, insert, update, delete on public.checkpoints to authenticated;
grant select, insert on public.cats to anon;
grant select, insert, update, delete on public.cats to authenticated;
grant select, insert on public.cat_photos to anon, authenticated;
grant delete on public.cat_photos to authenticated;
grant select, insert on public.announcements to anon;
grant select, insert, update, delete on public.announcements to authenticated;
grant select, insert on public.feeding_logs to anon, authenticated;
grant select, insert, update on public.user_profiles to authenticated;

alter table public.checkpoints enable row level security;
alter table public.cats enable row level security;
alter table public.cat_photos enable row level security;
alter table public.announcements enable row level security;
alter table public.feeding_logs enable row level security;
alter table public.user_profiles enable row level security;

create policy "Public read checkpoints"
  on public.checkpoints for select
  to anon, authenticated
  using (true);

create policy "Admin insert checkpoints"
  on public.checkpoints for insert
  to authenticated
  with check (
    (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
    and char_length(trim(name)) between 1 and 120
    and lat between -90 and 90
    and lng between -180 and 180
  );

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

create policy "Admin delete checkpoints"
  on public.checkpoints for delete
  to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Public read cats"
  on public.cats for select
  to anon, authenticated
  using (true);

create policy "Community insert cats"
  on public.cats for insert
  to anon, authenticated
  with check (char_length(trim(name)) between 1 and 80 and friendliness between 1 and 5);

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

create policy "Public read cat_photos"
  on public.cat_photos for select
  to anon, authenticated
  using (true);

create policy "Community insert cat_photos"
  on public.cat_photos for insert
  to anon, authenticated
  with check (char_length(trim(image_url)) > 0);

create policy "Admin delete cat_photos"
  on public.cat_photos for delete
  to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create policy "Public read announcements"
  on public.announcements for select
  to anon, authenticated
  using (true);

create policy "Community insert announcements"
  on public.announcements for insert
  to anon, authenticated
  with check (char_length(trim(title)) between 1 and 150 and char_length(trim(description)) > 0);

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

create policy "Public read feeding_logs"
  on public.feeding_logs for select
  to anon, authenticated
  using (true);

create policy "Community insert feeding_logs"
  on public.feeding_logs for insert
  to anon, authenticated
  with check (char_length(trim(fed_by)) > 0);

create policy "Users read own profile"
  on public.user_profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Users insert own profile"
  on public.user_profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "Users update own profile"
  on public.user_profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Automatic Feeding Log Trigger (keeps checkpoint feeding status in sync server-side)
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

-- Storage Buckets for Original Cat Photos & Pixel Avatars
-- SVG uploads are disallowed in cat-avatars to prevent Stored SVG XSS;
-- local preset sprites are served statically from /public/sprites/*.svg.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('cat-photos', 'cat-photos', true, 1572864, array['image/jpeg', 'image/png', 'image/webp']),
  ('cat-avatars', 'cat-avatars', true, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set allowed_mime_types = excluded.allowed_mime_types,
      file_size_limit = excluded.file_size_limit;

create policy "Public read cat-photos"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'cat-photos');

create policy "Community upload cat-photos"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'cat-photos');

create policy "Admin delete cat-photos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'cat-photos'
    and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

create policy "Public read cat-avatars"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'cat-avatars');

create policy "Community upload cat-avatars"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'cat-avatars');
