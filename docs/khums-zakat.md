# Khums & Zakat tab

Works out khums, zakat, zakat al-fitra, kaffarah, fidya, radd al-mazalim and vows, and records charity, from the data already in the app, following
the rulings of the Marja al-Taqlid the person chooses. Only Ayatollah al-Sistani's rulings calculate today: see "More than one Marja". It gives information, never a fatwa, and never moves money.

## Architecture

| File | Job |
| --- | --- |
| `public/kz/marja.js` | Whose rulings are in force: directory, rule packs, coverage, search, comparison, and the context the page reads. |
| `public/kz/marja-data.js` | The built-in directory and Ayatollah Sobhani's rulings. Data only. |
| `public/kz/packs.js` | The rulings of everyone else, each with his own source. Data only. |
| `public/kz/ui-marja.js` | The tab: choosing a Marja, coverage, comparing, following someone else on a precaution, ruling search. |
| `public/kz/rules.js` | Ayatollah al-Sistani's rules: 109 short summaries with source links, and the open questions. Data only. |
| `public/kz/engine.js` | Calculations. Pure functions with exact decimals (BigInt, 8 places). No page or storage access. |
| `public/kz/duties.js` | Kaffarah, fidya, radd al-mazalim, vows, charity, partial payments and the overview totals. Pure functions. One function per duty, no shared formula. |
| `public/kz/prices.js` | Market prices: sources, conversion, checks, history. The page passes in `fetch`. |
| `public/kz/ui.js` | The tab: khums, zakat, payments, report, rulings. Gets everything from the app through `HK_KZ(app)`. |
| `public/kz/ui-duties.js` | The tab: overview, prices, kaffarah, fidya, radd al-mazalim, vows, charity. |
| `public/kz/fa.js` | The Persian texts: page, results, rulings, open questions, and the wording to check. |
| `public/kz/ar.js` | Arabic title and one-line description of every ruling, in our own words. |
| `public/kz/kz.css` | The few styles the shared ones in `index.html` don't cover. |
| `public/kz/ar-ui.js` | The same texts in Arabic. |
| `test/khums-zakat-fa.test.mjs` | Checks that every ruling and engine result has a Persian and an Arabic text, with the same numbers. |
| `test/marja.test.mjs`, `test/marja-admin.test.mjs` | Several Maraji (made-up ones, marked synthetic), and the admin workflow. |
| `test/marja-scenarios.test.mjs` | Twenty everyday cases for every Marja we have sources from, with figures worked out by hand. |
| `test/duties.test.mjs` | Kaffarah, fidya, radd al-mazalim, vows, payments, prices and rule changes. |
| `test/khums-zakat.test.mjs` | The 18 cases from the brief, plus tables, calendars, payments and the rules database. |

Everything runs in the browser. Financial data goes only to the person's own row in Supabase, and nothing is sent to an AI.
Live prices are fetched by the browser. Only currency and metal codes are sent, never an amount.

### What it shares with the other tabs

| Data | Where it lives | How this tab uses it |
| --- | --- | --- |
| Income and spending | Month (`m-YYYY-MM`) | Read live. Spending categories marked as savings aren't living costs. |
| Assets | Net worth (`goals.nw`) | Linked by name. The value stays in Goals. |
| Debts | Debt planner (`goals.debts`) | Read live. Only the reason for the debt is stored here. |
| Khums date | To-Do (`todo.tasks`) | Added as a task on request. |
| Vows with a date | To-Do (`todo.tasks`) | Added as a task on request. |
| Charity | Month | The weekly Sadaqa and the gifts the person ticks are counted. Nothing is copied. |
| Payments | Month | Can be logged as an expense. Cancelling the payment removes that expense. |

## More than one Marja

- **One source of truth.** `KZ_MARJA.context()` reads `khums.marja` and hands out `E` (engine), `D` (duties) and `R` (rulings) of that Marja. No module chooses for itself.
- **Packs.** Each Marja has his own pack. Topics share an id (`KH-INCOME`), rulings never do. Al-Sistani's pack is `rules.js`, Sobhani's is in `marja-data.js` and everyone else's in `packs.js`. Each line there names the source it was read in for that scholar. Two scholars may share a wording when they hold the same position, never a source.
- **Evidence instead of a reviewer.** A ruling is used when it can be traced to the scholar, its conditions are known, its source is recorded, the calculation follows it and tests pass. A person's review is optional. What a fatwa itself requires, such as a jurist's permission for the Imam's share, stays.
- **Positions.** Where scholars differ, the ruling carries `opts`, and the engine asks `opt(topic, key)`. For example `KH-GAIN-TRADE.when = "sale"`: a rise in price counts only once sold. Without one, the steps are the common ones. `"?"` means he was found to say something on the topic but not on that case.
- **No fallback to another scholar.** `guard` in `engine.js` checks every ruling behind a result. If nothing was found on a side topic, his own general ruling covers it where it is a case of it (`GENERAL`). Otherwise only that case stops, with "We could not locate a sufficiently documented ruling for this particular situation."
- **Totals.** Khums needs his rulings on income and living costs. If some items have no ruling, the rest is added up and the total is marked `partial`, with the missing topics named. Saved calculations keep that mark.
- **No Marja chosen.** Nothing is worked out. People who used the tab before are asked once to confirm al-Sistani or choose someone else.
- **Anyone listed can be chosen.** It is a setting of the app, not a statement that following him is valid. For someone who has died the app asks if the person already followed him and says that a living Marja decides the conditions. It never says who is most learned.
- **Changing Marja.** Before the change, the app saves the khums of each year with payments and no saved figure, and freezes every item already paid towards (`fz`). "Work it out again" adds a copy (`cp`) under the new Marja, and earlier payments count towards it. Nothing is overwritten.
- **Following someone else on an obligatory precaution.** Recorded per topic in `refer`. His ruling is used if the app has one. Otherwise the figure keeps to the person's own Marja's precaution, and the page says so.
- **Coverage.** Available: every main topic has a ruling and no case in it is open. Partially available: the common cases calculate. Additional rulings being researched: some rulings, not enough to calculate. Source information unavailable: nothing found. The list of missing topics is shown in the app.

### Corrections in the admin page

`supabase/marja.sql` adds `maraji`, `marja_rulings`, `marja_roles` and `marja_requests`. A published row replaces the built-in ruling on that topic, a withdrawn one removes it. The database refuses
a published ruling without a page, a ruling number and the day it was read, and refuses to change a published version. If a reviewer signs, they can't be the author. A correction of a built-in ruling keeps its `opts`: to change a position, change the code and its tests.

### Sources

Each ruling links to its own source in the app. The full list, what was searched, conflicts and gaps are in the coverage report and the research log of the project.

### Not built

- The AI assistant. `searchRulings(id, query)` already returns only one Marja's rulings, which is what it would need.

## Stored data

One JSON document per person, key `khums`, in the existing `documents` table under the same Row Level Security.
`supabase/schema.sql` has to be run again to allow that key. Until then the tab saves on the device only and says so.

| Field | Holds |
| --- | --- |
| `profile` | Answers about you: marja, work, khums year start, calendar, what applies |
| `marja` | The Marja: `id`, `at`. Or `unsure: 1` |
| `mlog[]` | Each change of Marja: `from`, `to`, `at` |
| `refer[]` | Points where the person follows someone else: `rule`, `to`, `from` (their Marja then), `at`, `off` |
| `ffz` | Per Eid year: the fitra result kept when the Marja changed |
| `split` | Income on or after the khums date, for a month the year changes in: `{"2026-01": 5000}` |
| `cats` | Categories set to living cost or not, where you changed the default |
| `debts` | Per debt id: `kind` (`year`, `lasting`, `no`) and what was set off before |
| `years` | Per khums year: exempt income, settled money spent, business loss |
| `assets[]` | `name` or `nw` (link to Net worth), `cat`, `value`, `cur`, `src` (where the money came from), `use`, and the answers that pair needs |
| `rates[]` | `code`, `rate`, `date`, `source`. Typed in, or accepted from a price |
| `zakat[]` | One crop, coin holding, herd or stock of trade goods |
| `fitra` | People, guests, food, price per kilo |
| `past[]` | `label`, `sure`, `amt`. An uncertain year has no amount |
| `pay[]` | `for`, `ref` (the item it pays), `amt`, `n` (people, garments, days or portions), `full`, `date`, `year`, `share`, `to`, `auth`, `log`, `marja` and `rv` (whose rulings, which version), `of` (what was owed then); a cancellation is a new entry with `voids` |
| `kaf[]`, `fid[]`, `radd[]`, `nadhr[]` | One item each, with the answers its rules need. `rv` is the rules version when it was saved and `m` the Marja. `fz` is a kept result, `cp` the item this one replaces |
| `watch` | Main currency code and what to follow: `gold`, `silver`, `fx`, `crypto`, `auto` |
| `vals[]` | A price: `kind`, `price`, `cur`, `unit`, `src`, `url`, `at`, `auto`, `past`, `q` (`live`, `seen`, `est`), `orig` (before conversion) |
| `giv` | Month entries counted as charity (1) or left out (0) |
| `seen` | Last rules version the person has been told about |
| `lang` | No longer used. The language is now one setting for the whole app |
| `snaps[]` | A frozen calculation: figures, items, answers, formula, rates, Marja, rules version and the sources used. Without `marja` it is al-Sistani's |

Payments are append-only in the app. The database doesn't enforce it.

## Rules data

Each ruling has `id`, `subject`, `ed` (source edition), `no` (ruling number), `url`, `cls`, Persian and English titles, `plain`
(summary), `cond`, `exc`, `prec` (which part is a precaution), `published`, `checked` (date read) and `review`.

- `cls`: `fatwa`, `wajib` (obligatory precaution) or `mixed`.
- `review`: `human` once a scholar has signed it, which is optional.
- `kind`: `book`, `office` or `reprint`, for the rulings in `packs.js` and `marja-data.js`.
- `cls` can also be `rec` (recommended precaution) or `mustahabb` (recommended). `rec` holds a recommended precaution, `calc` how the ruling is used in the calculator.
- `PARAMS` holds the numbers the calculations use (60 people, 0.75 kg, 20% and so on). A changed number is edited there, not in the engine.
- `HISTORY` lists each version with the ids it changed. `kind: "ruling"` means a figure can change: the overview then names the saved calculations and items that used those rulings. `new` and `text` don't affect figures.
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

- **Kaffarah, Ramadan fast or covenant:** `times × 60 people × 0.75 kg`, or two months of fasting for each. The person chooses.
- **Kaffarah, oath or vow:** `times × 10 people × 0.75 kg` or 10 garments. Three days of fasting only if neither is possible.
- **Kaffarah, Ramadan make-up fast broken after noon:** 10 people, otherwise three days of fasting.
- **Fidya:** `days × 0.75 kg`, once, whatever the number of years.
- **Radd al-mazalim:** the amount owed. Mixed money with unknown amount and owner: one fifth.
- Amounts in money for food and clothes are only the local cost. They are shown when the person enters a price.

Killing, abortion and zihar are never worked out: the app sends the person to the office.

## Market prices

| What | Source | Notes |
| --- | --- | --- |
| Gold, silver | gold-api.com | US dollars per troy ounce, converted to one gram of pure metal |
| Currencies | open.er-api.com | Updated once a day. The link to the source is a condition of use |
| Cryptocurrency | Coinbase | Spot price, now or on a past date |
| Past currency rates | Frankfurter (European Central Bank) | About 30 currencies, without the Afghani or the rial |
| Property, business stock, rial, toman | Typed in | With a named source, or marked as the person's own estimate |

- A price never changes a figure by itself. The person picks it for an asset or an exchange rate.
- An estimate is never labelled as a market price, and an asset valued with one stays conditional.
- The rial and toman are typed in because the free sources carry only the official rate.
- "Which value does the ruling use?" shows when today's price is the right one and when it isn't.

## Overview

Every duty has its own line, status and balance. The total adds only what is due now and has a known amount. Charity is never part of it.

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

The picker in the header switches the whole app between English, Persian (Farsi/Dari) and Arabic. The choice is kept on the device and in the account's settings. Persian and Dari share one version.

- Stored data and engine results are always in English. `t()` in `ui.js` looks the text up in `fa.js` or `ar-ui.js` when it is shown, so saved calculations switch language too.
- Persian and Arabic use their own digits and a right-to-left layout. Amounts keep their left-to-right order. Their digits are accepted in every number field.
- Dates stay Gregorian, as in the rest of the app and its date fields. The khums date also shows the solar and lunar Hijri date.
- Ruling titles in Persian are the titles in the official book, or our own where the source is the English edition. The summaries are our own translation of our own summaries, and say so.
- The Arabic summaries are our own wording too. They were translated from our English ones, they are not the official text, and no scholar has checked them.
- The other tabs use `public/i18n/` (see the README). What the app adds to To-Do or Month is saved in English and translated when shown.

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
| عذر غیر بیماری تا رمضان بعد | another excuse that lasts until the next Ramadan | عنوان ماست؛ از مسائل ۱۶۷۲ و ۱۶۷۳ نسخهٔ انگلیسی گرفته شده است. |
| قسم برائت | an oath that disowns God or the religion | بیان کوتاه ماست؛ با مسألهٔ ۱۱۰۳ و ۱۱۸۰ مقایسه شود. |
| با مجبور کردن همسر | forcing a fasting wife | با مسائل ۱۷۳ تا ۱۷۸ مقایسه شود. |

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
14. **Mines, treasure, diving and similar khums.** These are other kinds of khums with their own rules. They are not included. (`KH-INCOME`)
15. **Every summary in the app.** Entries were written from machine-made summaries of the official pages. A knowledgeable person should compare each one with the source.
16. **New excuse after neglecting make-up fasts.** The Persian book states the food payment as a ruling, and the English edition marks it as obligatory precaution. We show it as conditional. (`FD-DELAY`)
17. **Fidya and radd al-mazalim as living costs.** The list of living costs names charity, vows and kaffarah, but not fidya or radd al-mazalim. We leave those two out of living costs, which gives the higher khums. (`KH-LIVING`)
18. **Mixed money when you have a rough idea of the amount.** The one-fifth rule is for when you can't tell if the unlawful part is more or less than a fifth. If you know it is more, or less, but not how much, the app doesn't calculate it. (`RM-MIXED`)
19. **Counting two months of fasting.** Two lunar months can be 58 to 60 days, and there are rules on days in a row that the app doesn't check. You tell it when the fasting is complete. (`KF-RAMADAN`)
20. **Market price of pure metal and the price of coins.** Live prices are for pure metal. Coins usually cost more. The app shows the metal price as a guide only and never fills in the coin price. (`ZK-TRADE-NISAB`)

## Built, and still to come

Built: kaffarah, fidya, radd al-mazalim, vows, charity, live and typed-in prices, the overview of all duties, partial payments, notices when a ruling changes, English, Persian and Arabic, khums, zakat, fitra, earlier years, profile questions, payments, rulings, yearly report (print, PDF, CSV for Excel), saved calculations, exchange rates.

Not built yet:

- Past gold and silver prices, and automatic property prices. We found no free source, so they are typed in.
- The official text inside the app. Each ruling links to it instead.
- Automatic checks of sistani.org for changes. A person has to re-read the sources and edit `rules.js`. The notice then appears when the tab is opened.
- The AI assistant. It needs an API key, a budget, and a decision on what it may see.
- Encryption with a key only the person holds. Data is private to the account, but not hidden from whoever runs the database.
- Native `.xlsx` export, and yearly charts.
- Payment history enforced by the database.
- The separate cases listed in questions 11 to 14 above.
