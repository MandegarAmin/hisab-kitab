# Hisab-Kitab

A personal finance app: monthly spending by category, income, budgets, a year view,
financial goals (emergency fund, a debt payoff planner using the standard loan formula, net worth; every section can be renamed, annotated, moved, removed or added), a to-do list with bills and
subscriptions, a Khums & Zakat calculator (with kaffarah, fidya, radd al-mazalim, vows and charity), a PDF summary, and day and night modes that follow the device or a manual choice.
Every page is in English, Persian (Farsi/Dari) and Arabic, with a right-to-left layout for the last two.

Each person signs in with their own account. Their data is saved to Supabase and is
private to them, enforced in the database with Row Level Security. Admins get an
admin page for managing users.

> The earlier expense-splitter version of this repo is kept on the `expense-splitter` branch.

## Setup

Follow [SETUP.md](SETUP.md): create a Supabase project, run `supabase/schema.sql` and
`supabase/admin.sql`, and fill in `public/config.js`.

## How it fits together

- `public/index.html`: the app. It was built as a Claude artifact and is kept as-is, apart from a few lines.
- `public/kz/`: the Khums & Zakat tab (rules, calculations, page). See [docs/khums-zakat.md](docs/khums-zakat.md).
- `public/i18n/`: the three languages. Pages are written in English; `i18n.js` swaps each text for its row in `strings.js` (`[English, Persian, Arabic]`),
  so a new text needs a new row there. Stored data stays in English. Wrap anything a person typed in `U()` (`HK_I18N.u()`) so it is shown as typed.
  The language comes from the device until the person picks one; the choice is kept on the device and in their settings.
- `public/hk-cloud.js`: gives the app the small storage API it expects (`window.claude.use("db" | "user" | "downloads")`),
  backed by Supabase. Each user's data is a handful of JSON documents (`settings`, `goals`, `todo`, `khums`, and one `m-YYYY-MM` per month)
  in the `documents` table. It also sends signed-out visitors to the sign-in page.
- `public/login.html`, `public/login.css`, `public/login.js`: sign in, sign up, password reset and invite links. The scenery is one inline SVG, moved with CSS only.
- `public/admin.html`, `public/admin.js`, `public/admin-marja.js`: the admin page.
- `server/worker.mjs` (Cloudflare Worker, answers `/api/admin`) and the rest of `server/`: the server-side admin API. It uses the service-role key and checks that the caller is an admin.
- `supabase/schema.sql`: the `documents` table and its Row Level Security policy.
- `supabase/admin.sql`: the admin list and the audit log.
- `supabase/marja.sql`: corrections to the directory of Maraji and their rulings, with versions, and who works on them. Optional.
- `public/lib/`: `html-to-image` and `pdf-lib` for the PDF summary.

## Hosting

Cloudflare Workers, set up in `wrangler.toml`. Pushes to `main` deploy by themselves.
`netlify.toml` and `netlify/` keep the old Netlify site working until the move is finished.

## Run locally

```sh
npm install
npx wrangler dev
```

## Tests

```sh
node --test
```
