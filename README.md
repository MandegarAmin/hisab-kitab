# Hisab-Kitab

A small web app for logging shared expenses and settling who owes whom.
Each person signs in with their own account and sees only their own data.

## Features

- Email and password accounts (sign up, sign in, sign out, password reset)
- Private data per account, enforced in the database with Row Level Security
- Add people to the group
- Log expenses with who paid, the date, and how it's split (equally among selected people, or by exact amounts)
- Live balances showing who gets back and who owes
- "Settle up" suggestions with the fewest transfers, plus a **Mark paid** button that records the settlement
- Full history with delete, JSON export and import, a configurable currency label, light and dark mode
- Same data on every device you sign in from
- Admin page: stats, user management (add, invite, disable, delete, reset password, make admin), read-only view of a user's data, and an activity log of every admin action

## Setup

Accounts need a free Supabase project. Follow [SETUP.md](SETUP.md), then fill in `config.js`.

If `config.js` is left empty, the app runs in **local mode**: no accounts, data saved only in that browser.

## Run it

Plain HTML, CSS and JavaScript, no build step. Serve `public/` (admin features need `netlify dev`):

```sh
npx serve public
```

## Files

- `public/`: the static site (`index.html`, `app.js`, `store.js`, `split.js`, `config.js`, `admin.html`, `admin.js`, `styles.css`)
- `netlify/functions/admin.mjs`, `netlify/lib/admin-core.mjs`: server-side admin API (uses the service-role key)
- `supabase/schema.sql`: tables and Row Level Security policies
- `supabase/admin.sql`: admin list and audit log

## Tests

```sh
node --test
```
