-- Hisab-Kitab database schema for Supabase.
-- Run this once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- Safe to run again.
--
-- The app stores each user's data as a few JSON documents:
--   settings      categories, budgets, payment methods
--   goals         financial goals, debts, net worth, zakat
--   todo          tasks, subscriptions, reminders, reviews
--   khums         Khums & Zakat: answers, assets, payments, saved calculations
--   m-YYYY-MM     one per month: income and expenses
--   profile       profile picture
-- Row Level Security makes sure a signed-in user can only read and change
-- their own documents. Signed-out visitors get no access at all.

create table if not exists public.documents (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  key text not null check (key ~ '^(settings|goals|todo|khums|profile|m-[0-9]{4}-[0-9]{2})$'),
  data jsonb not null check (pg_column_size(data) < 2000000),
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

-- Allowed document names (re-applied so running this file again updates older setups).
alter table public.documents drop constraint if exists documents_key_check;
alter table public.documents add constraint documents_key_check
  check (key ~ '^(settings|goals|todo|khums|profile|m-[0-9]{4}-[0-9]{2})$');

alter table public.documents enable row level security;

drop policy if exists "own documents" on public.documents;
create policy "own documents" on public.documents
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.documents from anon;
grant select, insert, update, delete on public.documents to authenticated;
