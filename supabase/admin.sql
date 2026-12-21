-- Hisab-Kitab admin setup. Run this once in the Supabase SQL Editor, after schema.sql.
-- Safe to run again.
--
-- Who is an admin lives in public.admins. Users can see only whether THEY are an
-- admin (so the app knows to show the Admin link). All admin actions go through
-- the server-side Cloudflare Pages Function, which uses the service-role key and checks
-- this table on every request. Browsers never get extra database access.

create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

drop policy if exists "see own admin row" on public.admins;
create policy "see own admin row" on public.admins
  for select to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.admins from anon, authenticated;
grant select on public.admins to authenticated;

-- Every admin action is recorded here. No browser access at all: only the
-- server-side function (service role) reads and writes it.
create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  admin_id uuid,
  admin_email text,
  action text not null,
  target_user_id uuid,
  target_email text,
  details jsonb
);

create index if not exists audit_log_at_idx on public.audit_log (at desc);

alter table public.audit_log enable row level security;
revoke all on public.audit_log from anon, authenticated;

-- Make yourself the first admin. Replace the email with the one you signed up with,
-- then run just this statement:
--
--   insert into public.admins (user_id)
--   select id from auth.users where email = 'you@example.com'
--   on conflict do nothing;
