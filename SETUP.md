# Setting up accounts (Supabase)

Hisab-Kitab uses [Supabase](https://supabase.com) for sign-in and for storing data.
Each user's data is protected by Row Level Security, so a user can
only ever read or change their own rows. The free plan is enough.

## 1. Create the project

1. Sign up at https://supabase.com and click **New project**.
2. Pick a name (for example `hisab-kitab`), set a database password (keep it to
   yourself, the app doesn't need it), choose the region closest to you, and create it.

## 2. Create the tables

1. In the project, open **SQL Editor** and click **New query**.
2. Paste the whole contents of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.
   It's safe to run again later. If you set the app up before the Khums & Zakat tab existed,
   run it once more so that tab can sync.

## 3. Copy the two public values

Open **Project Settings → API Keys** (on older dashboards, **Project Settings → API**) and copy:

- **Project URL**, like `https://abcdefgh.supabase.co`
  (also shown under **Project Settings → Data API**)
- **Publishable key** (`sb_publishable_…`), or the legacy **anon public** key (`eyJ…`)

Put them in [`public/config.js`](public/config.js). Both are designed to be public.

**Never** use or share the `service_role` / secret key. It bypasses all the privacy rules.

## 4. Tell Supabase where the app lives

Open **Authentication → URL Configuration**:

- **Site URL**: the address where the app is hosted (for example `https://hisab-kitab.<your-subdomain>.workers.dev`).
- **Redirect URLs**: add the same address followed by `/**`, plus `http://localhost:3000` if you test locally.

This is where confirmation and password-reset emails send people back to.

## 5. Email confirmation (optional)

By default Supabase emails a confirmation link to each new account before it can sign in.
You can keep that (recommended) or turn it off under **Authentication → Sign In / Providers → Email → Confirm email**.
The free plan's built-in email sender is limited to a few emails per hour; for real use, add your own SMTP
under **Authentication → Emails → SMTP Settings**.

## 6. Admin (optional)

Admins get an **Admin** page with app-wide stats, a user list, and controls to add,
invite, disable, delete and reset users, view any user's data (read-only), grant or
remove admin rights, and an activity log of every admin action.

Admin actions run in a server-side Cloudflare Worker that uses the Supabase
**secret / service_role key**. That key never goes in the browser or in this repo.

1. In Supabase **SQL Editor**, run [`supabase/admin.sql`](supabase/admin.sql).
2. Make yourself an admin. In the SQL Editor run, with your own sign-up email:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'you@example.com'
   on conflict do nothing;
   ```
3. In Supabase **Project Settings → API Keys**, copy the **secret key** (`sb_secret_…`), or the legacy
   **service_role** key.
4. In Cloudflare, open **Workers & Pages → hisab-kitab → Settings → Variables and Secrets → Add**:
   - Name: `SUPABASE_SERVICE_ROLE_KEY`, value: the key from step 3.
   - Choose type **Secret**, then **Deploy**.
   `SUPABASE_URL` isn't secret and is already in [`wrangler.toml`](wrangler.toml).

Sign in to the app: an **Admin** button appears in the top bar.
Admins cannot delete, disable or demote their own account, so there is always at least one admin.

### Messages from the Contact us page

1. In Supabase **SQL Editor**, run [`supabase/contact.sql`](supabase/contact.sql) once. Until then the form says messages can't be sent yet.
2. Messages appear at the top of the Admin page. Reply opens your own email app.
3. To show an email address or phone number on the page, fill in `contact` in [`public/config.js`](public/config.js). Everyone can see it.

### Maraji and rulings

The rulings the app calculates with are built in, so this part is optional. It lets you correct, add or withdraw a ruling without changing code.

1. In Supabase **SQL Editor**, run [`supabase/marja.sql`](supabase/marja.sql). Run it again if you ran an earlier version: that one required a reviewer before anything could be published. No user data is touched. The top of the file says how to undo it.
2. On the Admin page, under **Maraji and rulings**, choose a Marja. **Bring in the app's rulings as drafts** gives you a copy to correct.
3. An admin publishes a ruling after comparing it with its source. The page address, the ruling number and the day it was read are required.
4. A scholar's review is optional. Give them the **Reviewer** role, with their name and qualification. Nobody can sign a ruling they wrote or edited.

Someone who only has a role here opens `/admin.html` and sees just this part.

## 7. Hosting (Cloudflare Workers)

In Cloudflare, open **Workers & Pages → Create application** and import this GitHub repo:

- Project name: `hisab-kitab` (it should match `name` in `wrangler.toml`)
- Production branch: `main`
- Build command: empty, deploy command: `npx wrangler deploy`

Every push to `main` then goes live by itself.
