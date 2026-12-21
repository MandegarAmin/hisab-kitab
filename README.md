# Hisab-Kitab

A personal finance app: monthly spending by category, income, budgets, a year view,
financial goals (emergency fund, a debt payoff planner using the standard loan formula, zakat, net worth; every section can be renamed, annotated, moved, removed or added), a to-do list with bills and
subscriptions, a PDF summary, and light and dark themes.

Each person signs in with their own account. Their data is saved to Supabase and is
private to them, enforced in the database with Row Level Security. Admins get an
admin page for managing users.

> The earlier expense-splitter version of this repo is kept on the `expense-splitter` branch.

## Setup

Follow [SETUP.md](SETUP.md): create a Supabase project, run `supabase/schema.sql` and
`supabase/admin.sql`, and fill in `public/config.js`.

## How it fits together

- `public/index.html`: the app. It was built as a Claude artifact and is kept as-is, apart from a few lines.
- `public/hk-cloud.js`: gives the app the small storage API it expects (`window.claude.use("db" | "user" | "downloads")`),
  backed by Supabase. Each user's data is a handful of JSON documents (`settings`, `goals`, `todo`, and one `m-YYYY-MM` per month)
  in the `documents` table. It also sends signed-out visitors to the sign-in page.
- `public/login.html`, `public/login.js`: sign in, sign up, password reset and invite links.
- `public/admin.html`, `public/admin.js`: the admin page.
- `netlify/functions/admin.mjs`, `netlify/lib/admin-core.mjs`: the server-side admin API. It uses the service-role key and checks that the caller is an admin.
- `supabase/schema.sql`: the `documents` table and its Row Level Security policy.
- `supabase/admin.sql`: the admin list and the audit log.
- `public/lib/`: `html-to-image` and `pdf-lib` for the PDF summary.

## Run locally

```sh
npx netlify dev
```

## Tests

```sh
node --test
```
