const test = require("node:test");
const assert = require("node:assert");
const { LocalStore } = require("../public/store.js");

function memStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
}

test("LocalStore saves and reloads data", async () => {
  const storage = memStorage();
  const s = LocalStore(storage);
  await s.load();
  await s.addPerson("Ali");
  await s.setCurrency("Tk");
  const { people } = await s.load();
  await s.addExpense({ kind: "expense", desc: "Tea", amount: 100, payer: people[0].id, date: "2026-12-17", shares: { [people[0].id]: 100 } });
  const again = await LocalStore(storage).load();
  assert.strictEqual(again.currency, "Tk");
  assert.strictEqual(again.people[0].name, "Ali");
  assert.strictEqual(again.expenses.length, 1);
  await s.reset();
  assert.deepStrictEqual((await s.load()).expenses, []);
});
