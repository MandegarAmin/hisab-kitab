# Khums & Zakat tab

Works out khums, zakat and zakat al-fitra from the data already in the app, following
Ayatollah al-Sistani's published rulings only. It gives information, never a fatwa, and never moves money.

## Architecture

| File | Job |
| --- | --- |
| `public/kz/rules.js` | Rules database: 64 short summaries with source links, and the open questions. Data only. |
| `public/kz/engine.js` | Calculations. Pure functions with exact decimals (BigInt, 8 places). No page or storage access. |
| `public/kz/ui.js` | The tab: ten sections and their forms. Gets everything from the app through `HK_KZ(app)`. |
| `public/kz/fa.js` | The Persian texts: page, results, rulings, open questions, and the wording to check. |
| `public/kz/kz.css` | The few styles the shared ones in `index.html` don't cover. |
| `test/khums-zakat-fa.test.mjs` | Checks that every ruling and engine result has a Persian text. |
| `test/khums-zakat.test.mjs` | The 18 cases from the brief, plus tables, calendars, payments and the rules database. |

Everything runs in the browser. Financial data goes only to the person's own row in Supabase, and nothing is sent to an AI.

### What it shares with the other tabs

| Data | Where it lives | How this tab uses it |
| --- | --- | --- |
| Income and spending | Month (`m-YYYY-MM`) | Read live. Spending categories marked as savings aren't living costs. |
| Assets | Net worth (`goals.nw`) | Linked by name. The value stays in Goals. |
| Debts | Debt planner (`goals.debts`) | Read live. Only the reason for the debt is stored here. |
| Khums date | To-Do (`todo.tasks`) | Added as a task on request. |
| Payments | Month | Can be logged as an expense. Cancelling the payment removes that expense. |

## Stored data

One JSON document per person, key `khums`, in the existing `documents` table under the same Row Level Security.
`supabase/schema.sql` has to be run again to allow that key. Until then the tab saves on the device only and says so.

| Field | Holds |
| --- | --- |
| `profile` | Answers about you: marja, work, khums year start, calendar, what applies |
| `split` | Income on or after the khums date, for a month the year changes in: `{"2026-01": 5000}` |
| `cats` | Categories set to living cost or not, where you changed the default |
| `debts` | Per debt id: `kind` (`year`, `lasting`, `no`) and what was set off before |
| `years` | Per khums year: exempt income, settled money spent, business loss |
| `assets[]` | `name` or `nw` (link to Net worth), `cat`, `value`, `cur`, `src` (where the money came from), `use`, and the answers that pair needs |
| `rates[]` | `code`, `rate`, `date`, `source`. Always typed in by the person |
| `zakat[]` | One crop, coin holding, herd or stock of trade goods |
| `fitra` | People, guests, food, price per kilo |
| `past[]` | `label`, `sure`, `amt`. An uncertain year has no amount |
| `pay[]` | `for`, `amt`, `date`, `year`, `share`, `to`, `auth`, `log`; a cancellation is a new entry with `voids` |
| `lang` | `fa` for Persian. Missing means English |
| `snaps[]` | A frozen calculation: figures, items, formula, rates and rules version |

Payments are append-only in the app. The database doesn't enforce it.

## Rules data

Each ruling has `id`, `subject`, `ed` (source edition), `no` (ruling number), `url`, `cls`, Persian and English titles, `plain`
(summary), `cond`, `exc`, `prec` (which part is a precaution), `published`, `checked` (date read) and `review`.

- `cls`: `fatwa`, `wajib` (obligatory precaution) or `mixed`.
- `review`: `machine` until a knowledgeable person has compared the summary with the source, then `human`. All are `machine` today.
- `VERSION` changes with any edit. Saved calculations keep the version they used.

The main source is *Tawdih al-Masa'il Jami'*, vol. 2 (1403 SH) on sistani.org, then the English *Islamic Laws*.
The official text isn't copied: each entry links to it.

## Result labels

| Label | Meaning |
| --- | --- |
| Matches the ruling | The answers meet the conditions of a ruling, with no precaution involved |
| Conditional | Rests on a precaution, a missing detail, or a fact the app can't check |
| Ask the office | Needs the office or an authorised representative. Never counted automatically |

A total takes the most cautious label among its parts.

## Formulas

- **Khums:** `(assets that count − allowed deductions + unsettled items from earlier years) × 20%`, split into two equal halves.
  Deductions never reduce earlier years' khums.
- **Rough estimate**, until assets are listed: `(income − exempt income − living costs) × 20%`. Always conditional.
- **Held for trade, already settled:** only today's value less the settled value counts.
- **Bought on credit, not a need:** `value × repaid from income ÷ loan`.
- **Crops:** from 847 kg dried: 10% natural water, 5% pumped, 7.5% both. Growing costs aren't taken off.
- **Coins used as money:** gold from 69.12 g in steps of 13.824 g; silver from 483.84 g in steps of 96.768 g; 1/40 of the counted weight.
- **Trade goods:** 1/40 of the value, by obligatory precaution, when every condition holds.
- **Livestock:** the official tables for camels, cattle, and sheep and goats.
- **Fitra:** about 3 kg of a staple food per person, or its local price.

## Decision trees

**One asset, for khums**

```
Where did the money come from?
├─ Khums already settled, or mahr / khul' / blood money ─ held for trade? ─ yes: the rise counts / no: exempt
├─ Inheritance
│  ├─ the person who died owed khums ─ ask the office
│  ├─ parent or child, or expected ─ treated as settled (above)
│  └─ unexpected ─ as this year's income, by precaution
├─ Loan or credit ─ a need, used, normal standard ─ exempt / otherwise the repaid share counts
├─ An earlier year ─ a need used that year: exempt / otherwise counts as unsettled
├─ Don't know ─ ask the office
└─ This year's income or a gift
   ├─ Personal ─ used and normal standard: exempt / used, above standard: the excess, by precaution / unused: counts
   ├─ Savings, stock, investment ─ counts
   ├─ Business tools or capital ─ counts / paying would make life extremely hard: ask the office
   ├─ Personal and work ─ mainly personal: exempt / little personal use: counts / work tool: the difference from a normal one
   ├─ Home built bit by bit ─ the only way, and normal: exempt / otherwise counts
   └─ Owed to me ─ collectable now: counts / not yet: later
```

Without a job, each amount has its own year from the day it arrived.

**Zakat**

```
Crop ─ owned when ready ─ 847 kg or more ─ rate by watering
Gold or silver ─ coins ─ used as money ─ minimum for 11 lunar months ─ owner adult, sane, free to use it ─ 1/40
Livestock ─ natural pasture ─ 11 lunar months ─ minimum ─ table (rented pasture or heavy work: precaution)
Trade goods ─ bought ─ for profit all year ─ 12 lunar months ─ never below cost ─ minimum ─ 1/40, precaution
Ordinary cash and bank savings ─ no zakat, checked under khums
```

## Languages

The button at the top of the tab switches between English and Persian. The choice is saved with the tab's data, so it follows the account.

- Stored data and engine results are always in English. `t()` in `ui.js` looks the text up in `fa.js` when it is shown, so saved calculations switch language too.
- Persian uses Persian digits and a right-to-left layout. Amounts and formulas keep their left-to-right order. Persian digits are accepted in every number field.
- Dates stay Gregorian, as in the rest of the app and its date fields. The khums date also shows the solar and lunar Hijri date.
- Ruling titles in Persian are the titles in the official book. The summaries are our own translation of our own summaries, and say so.
- The other tabs, the print window and anything added to To-Do or Month stay in English.

**Persian wording to check.** The app shows this list in Persian under Rulings.

| Persian | English | Why |
| --- | --- | --- |
| پولی که خمسش داده شده | settled money | کتاب «مال مخمّس» می‌گوید و گاهی «در حکم مخمّس» را هم شامل می‌کند؛ ما شکل ساده‌تر را به کار برده‌ایم. |
| سر سال خمسی | khums date | اصطلاح رایج است؛ عنوان کتاب «پایان سال خمسی (ساعت خمسی)» است. |
| با رعایت الأعلم فالأعلم | the next most learned | عبارت معمول رسائل است؛ متن دقیق مسألهٔ ۶۴۷ بررسی شود. |
| مثقال معمولی | common mithqal | از نسخهٔ انگلیسی ترجمه شده؛ کتاب فارسی «مثقال بازاری» به کار می‌برد. |
| بدون نیت ادا یا قضا | without calling it on time or late | ترجمهٔ ماست؛ با مسائل ۱۰۶۲ تا ۱۰۶۹ مقایسه شود. |
| درمانده در سفر | stranded on a journey | معادل «ابن السبیل»؛ از نسخهٔ انگلیسی ترجمه شده است. |
| به ذمّهٔ شما منتقل کند | turn the khums into a debt | بیان سادهٔ دستگردان و مصالحه؛ با مسائل ۷۱۹ تا ۷۲۳ مقایسه شود. |
| هنگام تعلّق زکات | when the crop became ready | زمان دقیق تعلّق زکات در هر محصول، در کتاب شرح داده شده است. |
| ارز دیجیتال | cryptocurrency | اصطلاح کتاب نیست، چون حکمی دربارهٔ آن پیدا نکردیم. |

## Questions still open

These need an answer from the office or a knowledgeable person. The app shows the same list under Rulings.

1. **Gold between two steps.** The source says less than 3 extra mithqals add nothing and 3 or more do. For 19 mithqals we count 18 (whole steps). The page gives no example of this case. (`ZK-GOLD`)
2. **Trade goods between two steps.** The source gives trade goods the same minimum as gold and silver coins but doesn't say whether amounts between steps are left out. We apply 1/40 to the full value, the larger figure. (`ZK-TRADE-NISAB`)
3. **Gold or silver minimum for trade goods.** The source says either one. We use whichever is reached first (the lower). (`ZK-TRADE`)
4. **Cryptocurrency.** We found no ruling on khums for cryptocurrency on the official site. The app treats it as savings or an investment under the general rules and marks it conditional. (`KH-INCOME`)
5. **How much of a price rise is only inflation.** No formula is given. The app counts the whole rise and tells you that the inflation part is an obligatory precaution. (`KH-INFLATION`)
6. **Large currency falls and old debts.** For a fall of around 20 times or more the source says to settle for more, without saying how much. The app doesn't calculate this. (`KH-PAST`)
7. **Debts on lasting goods over several years.** What is still deductible after partial repayments and earlier set-offs needs a history we can't rebuild. You enter what was already set off, and the result stays conditional. (`KH-DEBT`)
8. **Paying this year's khums from next year's income.** The quarter rule changes the amount in some cases. The app doesn't apply it: ask the office. (`KH-SETTLE`)
9. **Income that arrives in the month your khums year changes.** The app stores income per month, not per day. You tell it how much arrived on or after your khums date. (`KH-YEAR-JOB`)
10. **Profit from ordinary savings accounts.** The rules depend on the bank and on agency. The app doesn't decide it. (`KH-BANK`)
11. **Goodwill, pensions, insurance, livestock farming, gardens and apartments under construction.** The official book has separate rulings on each. They are not in the calculator yet. (`KH-CAPITAL`)
12. **The same animals or goods under both khums and zakat.** The order matters (ruling 583). The app shows the two separately and doesn't combine them. (`ZK-YEAR`)
13. **Fresh dates and other special crop cases.** Rulings differ by type of date, two harvests a year and several farms. The app handles one dried harvest at a time. (`ZK-CROP-NISAB`)
14. **Mines, treasure, diving, mixed unlawful wealth and similar khums.** These are other kinds of khums with their own rules. They are not included. (`KH-INCOME`)
15. **Every summary in the app.** Entries were written from machine-made summaries of the official pages. A knowledgeable person should compare each one with the source.

## Built, and still to come

Built: English and Persian, khums, zakat, fitra, earlier years, profile questions, payments, rulings, yearly report (print, PDF, CSV for Excel), saved calculations, exchange rates.

Not built yet:

- Arabic, and Persian in the other tabs.
- The AI assistant. It needs an API key, a budget, and a decision on what it may see.
- Encryption with a key only the person holds. Data is private to the account, but not hidden from whoever runs the database.
- Native `.xlsx` export, and yearly charts.
- Payment history enforced by the database.
- The separate cases listed in questions 11 to 14 above.
