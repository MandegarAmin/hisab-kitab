const test = require("node:test");
const assert = require("node:assert");
const { equalShares, balances, settle, toCents } = require("../public/split.js");

test("equalShares spreads leftover cents", () => {
  assert.deepStrictEqual(equalShares(1000, ["a", "b", "c"]), { a: 334, b: 333, c: 333 });
});

test("balances and settle for a simple trip", () => {
  const people = [{ id: "a" }, { id: "b" }, { id: "c" }];
  const expenses = [
    { payer: "a", amount: 3000, shares: equalShares(3000, ["a", "b", "c"]) },
    { payer: "b", amount: 600, shares: { c: 600 } },
  ];
  const bal = balances(people, expenses);
  assert.deepStrictEqual(bal, { a: 2000, b: -400, c: -1600 });
  const txs = settle(bal);
  assert.deepStrictEqual(txs, [
    { from: "c", to: "a", amount: 1600 },
    { from: "b", to: "a", amount: 400 },
  ]);
  // Applying the transfers zeroes everyone out.
  const after = balances(people, [
    ...expenses,
    ...txs.map((t) => ({ payer: t.from, amount: t.amount, shares: { [t.to]: t.amount } })),
  ]);
  assert.ok(Object.values(after).every((v) => v === 0));
});

test("toCents rounds correctly", () => {
  assert.strictEqual(toCents("10.10"), 1010);
  assert.strictEqual(toCents("0.29"), 29);
});
