# Hisab-Kitab

A small, dependency-free web app for logging shared expenses and settling who owes whom.

## Features

- Add people to the group
- Log expenses with who paid, the date, and how it's split (equally among selected people, or by exact amounts)
- Live balances showing who gets back and who owes
- "Settle up" suggestions with the fewest transfers, plus a **Mark paid** button that records the settlement
- Full history with delete
- Data stays in your browser (localStorage); export and import as JSON for backups
- Configurable currency label, light and dark mode

## Run it

It's plain HTML, CSS and JavaScript. Open `index.html` in a browser, or serve the folder:

```sh
npx serve .
```

## Tests

The money logic lives in `split.js` (amounts in integer cents) and is tested with Node's built-in runner:

```sh
node --test
```
