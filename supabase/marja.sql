-- Hisab-Kitab: the directory of Maraji and their rulings. Run this once in the Supabase SQL Editor, after admin.sql.
-- Safe to run again, and needed again if you ran it before 2 January 2027: a ruling then needed a reviewer before it could be
-- published. Now it needs a source that can be checked, and a review is optional. No user data is touched.
--
-- The app works without these tables. It then uses only the rulings built into it.
--
-- Whom a person follows is NOT stored here. That stays inside their own private "khums" document (public.documents).
--
-- To undo everything in this file:
--   drop function if exists public.request_marja(text), public.publish_ruling(bigint), public.disable_ruling(bigint);
--   drop table if exists public.marja_requests, public.marja_roles, public.marja_rulings, public.maraji;
--   drop function if exists public.marja_rulings_guard();

-- ---------- who can be chosen ----------
-- A row here adds a Marja, or replaces the built-in details of the one with the same id.
create table if not exists public.maraji (
  id text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  status text not null default 'unverified' check (status in ('living', 'deceased', 'unverified')),
  name_en text not null check (length(name_en) between 2 and 200),
  name_fa text not null default '',
  name_ar text not null default '',
  short_en text not null default '',
  short_fa text not null default '',
  alt_names text[] not null default '{}',
  bio_en text not null default '',
  bio_fa text not null default '',
  site text not null default '' check (site = '' or site ~ '^https://'),
  office text not null default '',
  died_on date,
  source_title text not null default '',
  source_url text not null default '' check (source_url = '' or source_url ~ '^https://'),
  verified_on date,
  available boolean not null default true,
  updated_at timestamptz not null default now(),
  -- Someone can only be offered once his details have a source and a date.
  check (status = 'unverified' or (source_url <> '' and verified_on is not null))
);

-- ---------- rulings: one row for each version ----------
-- draft -> (review -> approved, optional) -> published -> superseded (a newer version took over) or disabled.
create table if not exists public.marja_rulings (
  id bigint generated always as identity primary key,
  marja text not null check (marja ~ '^[a-z0-9-]{2,40}$'),
  rule text not null check (rule ~ '^[A-Z]{2}-[A-Z-]{2,30}$'),
  version int not null check (version > 0),
  state text not null default 'draft' check (state in ('draft', 'review', 'approved', 'published', 'superseded', 'disabled')),
  cls text not null check (cls in ('fatwa', 'wajib', 'rec', 'mustahabb', 'mixed')),
  ruling_no text not null default '',
  source_title text not null default '',
  source_title_fa text not null default '',
  url text not null default '' check (url = '' or url ~ '^https://'),
  lang text not null default 'fa',
  original_text text not null default '',
  summary_en text not null default '',
  summary_fa text not null default '',
  summary_ar text not null default '',
  conditions text[] not null default '{}',
  exceptions text[] not null default '{}',
  precaution text not null default '',
  conditions_fa text[] not null default '{}',
  exceptions_fa text[] not null default '{}',
  precaution_fa text not null default '',
  params jsonb not null default '{}',
  method text not null default '' check (method in ('', 'std', 'deduct')),
  open_question text not null default '',
  change_note text not null default '',
  verified_on date,
  created_by uuid,
  created_at timestamptz not null default now(),
  edited_by uuid,
  reviewed_by uuid,
  reviewer_name text not null default '',
  review_note text not null default '',
  reviewed_at timestamptz,
  published_by uuid,
  published_at timestamptz,
  unique (marja, rule, version)
);
-- Nothing reaches people without a source: the page, the ruling number or place in it, and the day it was read.
-- A review is optional. If there is one, it can't be by the person who wrote or last edited the version.
alter table public.marja_rulings drop constraint if exists marja_rulings_check; -- the earlier rule, which required a reviewer
alter table public.marja_rulings drop constraint if exists marja_rulings_sourced;
alter table public.marja_rulings add constraint marja_rulings_sourced check (state in ('draft', 'review')
  or (url <> '' and ruling_no <> '' and summary_en <> '' and verified_on is not null)) not valid;
alter table public.marja_rulings drop constraint if exists marja_rulings_reviewer;
alter table public.marja_rulings add constraint marja_rulings_reviewer check (reviewed_at is null
  or (reviewed_by is not null and reviewer_name <> '' and reviewed_by is distinct from created_by and reviewed_by is distinct from edited_by)) not valid;
create unique index if not exists marja_rulings_live on public.marja_rulings (marja, rule) where state = 'published';
create index if not exists marja_rulings_state on public.marja_rulings (state, marja);

-- Once a version has been approved or published its content can't change, so old calculations always point to what they used.
-- A correction is a new version.
create or replace function public.marja_rulings_guard() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    if old.state not in ('draft', 'review') then raise exception 'An approved version can''t be deleted. Withdraw it instead.'; end if;
    return old;
  end if;
  if old.state not in ('draft', 'review') and
     (to_jsonb(new) - array['state', 'published_by', 'published_at']) is distinct from (to_jsonb(old) - array['state', 'published_by', 'published_at']) then
    raise exception 'This version is locked. Make a new version to change it.';
  end if;
  if old.state not in ('draft', 'review') and new.state in ('draft', 'review') then raise exception 'This version is locked. Make a new version to change it.'; end if;
  return new;
end $$;
drop trigger if exists marja_rulings_guard on public.marja_rulings;
create trigger marja_rulings_guard before update or delete on public.marja_rulings for each row execute function public.marja_rulings_guard();

-- Publishes a version, or goes back to an earlier one, in one step: the version in use is set aside.
create or replace function public.publish_ruling(ruling bigint) returns void language plpgsql security definer set search_path = '' as $$
declare r public.marja_rulings;
begin
  select * into r from public.marja_rulings where id = ruling for update;
  if r.id is null or r.state = 'published' then raise exception 'This version can''t be published.'; end if;
  update public.marja_rulings set state = 'superseded' where marja = r.marja and rule = r.rule and state = 'published';
  update public.marja_rulings set state = 'superseded' where marja = r.marja and rule = r.rule and state = 'disabled' and id <> ruling;
  update public.marja_rulings set state = 'published', published_at = now() where id = ruling;
end $$;
create or replace function public.disable_ruling(ruling bigint) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.marja_rulings set state = 'disabled', published_at = now() where id = ruling and state = 'published';
  if not found then raise exception 'Only a published version can be withdrawn.'; end if;
end $$;

-- ---------- who works on the rulings ----------
-- Administrators (public.admins) can do everything except sign a review. That needs the reviewer role and the person's real qualification.
create table if not exists public.marja_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('researcher', 'reviewer', 'editor', 'translator')),
  name text not null default '',
  qualification text not null default '',
  created_at timestamptz not null default now(),
  primary key (user_id, role),
  check (role <> 'reviewer' or (name <> '' and qualification <> ''))
);

-- ---------- requests for a Marja who isn't listed ----------
-- A name and a count. Who asked is never stored.
create table if not exists public.marja_requests (
  id bigint generated always as identity primary key,
  name_key text not null unique,
  name text not null,
  n int not null default 1,
  last_at date not null default current_date
);
create or replace function public.request_marja(who text) returns void language plpgsql security definer set search_path = '' as $$
declare nm text := left(regexp_replace(btrim(coalesce(who, '')), '\s+', ' ', 'g'), 80);
begin
  if length(nm) < 3 then raise exception 'Enter a name.'; end if;
  update public.marja_requests set n = n + 1, last_at = current_date where name_key = lower(nm);
  if not found and (select count(*) from public.marja_requests) < 1000 then
    insert into public.marja_requests (name_key, name) values (lower(nm), nm) on conflict (name_key) do update set n = public.marja_requests.n + 1;
  end if;
end $$;

-- ---------- access ----------
-- Signed-in people may read the directory and the rulings that are published (or withdrawn, so the app can drop them).
-- Everything else goes through the server-side admin API, which uses the service role.
alter table public.maraji enable row level security;
alter table public.marja_rulings enable row level security;
alter table public.marja_roles enable row level security;
alter table public.marja_requests enable row level security;

drop policy if exists "read directory" on public.maraji;
create policy "read directory" on public.maraji for select to authenticated using (true);
drop policy if exists "read published rulings" on public.marja_rulings;
create policy "read published rulings" on public.marja_rulings for select to authenticated using (state in ('published', 'disabled'));

revoke all on public.maraji, public.marja_rulings, public.marja_roles, public.marja_requests from anon, authenticated;
grant select on public.maraji to authenticated;
-- Only the columns people need. Who wrote or reviewed a version stays private.
grant select (id, marja, rule, version, state, cls, ruling_no, source_title, source_title_fa, url, lang, summary_en, summary_fa, summary_ar, conditions, exceptions, precaution, conditions_fa, exceptions_fa, precaution_fa, params, method, change_note, verified_on, reviewed_at, published_at)
  on public.marja_rulings to authenticated;

revoke all on function public.publish_ruling(bigint), public.disable_ruling(bigint), public.request_marja(text) from public, anon, authenticated;
grant execute on function public.publish_ruling(bigint), public.disable_ruling(bigint) to service_role;
grant execute on function public.request_marja(text) to authenticated;
