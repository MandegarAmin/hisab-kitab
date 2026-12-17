-- OLD: tables used by the earlier expense-splitter version (kept for reference, no longer used by the app).
-- To remove them from Supabase: drop table if exists public.expenses, public.people, public.settings;

-- Hisab-Kitab database schema for Supabase.
-- Run this once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
--
-- Every row belongs to one user (user_id). Row Level Security makes sure a
-- signed-in user can only read and change their own rows. Nobody, including
-- other signed-in users, can see anyone else's data.

create table if not exists public.people (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  created_at timestamptz not null default now(),
  unique (id, user_id),
  unique (user_id, name)
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null default 'expense' check (kind in ('expense', 'settlement')),
  description text not null check (char_length(description) between 1 and 120),
  amount bigint not null check (amount > 0),          -- in cents
  payer uuid not null,
  date date not null default current_date,
  shares jsonb not null,                               -- { "<person id>": cents, ... }
  created_at timestamptz not null default now(),
  -- The payer must be one of the same user's people.
  foreign key (payer, user_id) references public.people (id, user_id) on delete restrict
);

create table if not exists public.settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  currency text not null default 'Rs' check (char_length(currency) between 1 and 5)
);

create index if not exists people_user_idx on public.people (user_id);
create index if not exists expenses_user_idx on public.expenses (user_id);

alter table public.people enable row level security;
alter table public.expenses enable row level security;
alter table public.settings enable row level security;

-- One policy per table: a user may select, insert, update and delete only rows
-- whose user_id is their own id.
drop policy if exists "own people" on public.people;
create policy "own people" on public.people
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "own expenses" on public.expenses;
create policy "own expenses" on public.expenses
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "own settings" on public.settings;
create policy "own settings" on public.settings
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Signed-out visitors (the anon role) get no access at all.
revoke all on public.people, public.expenses, public.settings from anon;
grant select, insert, update, delete on public.people, public.expenses, public.settings to authenticated;
