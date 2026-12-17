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

## Setup

Accounts need a free Supabase project. Follow [SETUP.md](SETUP.md), then fill in `config.js`.

If `config.js` is left empty, the app runs in **local mode**: no accounts, data saved only in that browser.

## Run it

Plain HTML, CSS and JavaScript, no build step. Serve the folder:

```sh
npx serve .
```

## Files

- `index.html`, `styles.css`: the page
- `app.js`: UI and sign-in flow
- `store.js`: storage backends (Supabase or localStorage)
- `split.js`: money logic (amounts in integer cents)
- `supabase/schema.sql`: tables and Row Level Security policies
- `config.js`: Supabase URL and publishable/anon key

## Tests

```sh
node --test
```
