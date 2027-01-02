-- Messages from the Contact us page. Run this once in the Supabase SQL Editor, after admin.sql.
-- Safe to run again. Until it has been run, the Contact us form says messages can't be sent yet.
--
-- Browsers get no access at all: the server writes the messages, and admins read them on the
-- Admin page. The sender's internet address is not stored, only a code that changes every day.
--
-- To undo: drop table public.contact_messages;

create table if not exists public.contact_messages (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  topic text not null check (topic in ('question', 'problem', 'idea', 'ruling', 'privacy', 'other')),
  name text not null default '' check (char_length(name) <= 80),
  email text not null check (char_length(email) <= 200),
  message text not null check (char_length(message) between 10 and 3000),
  sender text not null,
  done boolean not null default false
);

create index if not exists contact_messages_at_idx on public.contact_messages (at desc);

alter table public.contact_messages enable row level security;
revoke all on public.contact_messages from anon, authenticated;
grant select, insert, update, delete on public.contact_messages to service_role;
