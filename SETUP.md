# Setting up accounts (Supabase)

Hisab-Kitab uses [Supabase](https://supabase.com) for sign-in and for storing data.
Each user's people and expenses are protected by Row Level Security, so a user can
only ever read or change their own rows. The free plan is enough.

## 1. Create the project

1. Sign up at https://supabase.com and click **New project**.
2. Pick a name (for example `hisab-kitab`), set a database password (keep it to
   yourself, the app doesn't need it), choose the region closest to you, and create it.

## 2. Create the tables

1. In the project, open **SQL Editor** and click **New query**.
2. Paste the whole contents of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.
   It's safe to run again later.

## 3. Copy the two public values

Open **Project Settings → API Keys** (on older dashboards, **Project Settings → API**) and copy:

- **Project URL**, like `https://abcdefgh.supabase.co`
  (also shown under **Project Settings → Data API**)
- **Publishable key** (`sb_publishable_…`), or the legacy **anon public** key (`eyJ…`)

Put them in [`config.js`](config.js). Both are designed to be public.

**Never** use or share the `service_role` / secret key. It bypasses all the privacy rules.

## 4. Tell Supabase where the app lives

Open **Authentication → URL Configuration**:

- **Site URL**: the address where the app is hosted (for example your Netlify URL).
- **Redirect URLs**: add the same address, plus `http://localhost:3000` if you test locally.

This is where confirmation and password-reset emails send people back to.

## 5. Email confirmation (optional)

By default Supabase emails a confirmation link to each new account before it can sign in.
You can keep that (recommended) or turn it off under **Authentication → Sign In / Providers → Email → Confirm email**.
The free plan's built-in email sender is limited to a few emails per hour; for real use, add your own SMTP
under **Authentication → Emails → SMTP Settings**.
