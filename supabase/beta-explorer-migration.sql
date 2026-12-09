-- ============================================================
-- IIUM Cat Map (MeowIIUM) — Beta Explorer User Profiles Migration
-- Stores Google / Telegram / Email user avatar gender & beta profile
-- ============================================================

create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'IIUM Explorer',
  auth_provider text not null default 'google',
  avatar_gender text not null default 'male' check (avatar_gender in ('male', 'female')),
  is_beta_tester boolean not null default true,
  updated_at timestamptz not null default now()
);

grant select, insert, update on public.user_profiles to authenticated;
alter table public.user_profiles enable row level security;

drop policy if exists "Users read own profile" on public.user_profiles;
create policy "Users read own profile"
  on public.user_profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users insert own profile" on public.user_profiles;
create policy "Users insert own profile"
  on public.user_profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Users update own profile" on public.user_profiles;
create policy "Users update own profile"
  on public.user_profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);
