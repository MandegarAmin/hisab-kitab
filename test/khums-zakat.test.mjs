// The 18 cases from the brief, plus the tables, dates and money arithmetic.
// Each case states its input, the expected result, the working and the ruling ids it relies on.
import test from "node:test";
import assert from "node:assert/strict";
import E from "../public/kz/engine.js";
import R from "../public/kz/rules.js";

const START = "2025-03-15";
const run = (assets, more = {}) => E.khumsFromAssets({ assets: assets.map((a, i) => ({ id: String(i), ...a })), job: "work", start: START, asOf: "2026-03-15", ...more });
const used = (r) => new Set([...r.rules, ...(r.items || []).flatMap((i) => i.rules), ...(r.deductions || []).flatMap((d) => d.rules)]);
const cites = (r, ...ids) => { for (const id of ids) { assert.ok(R.get(id), `unknown ruling ${id}`); assert.ok(used(r).has(id), `expected ${id}`); } };
const cash = (value, more) => ({ cat: "cash", src: "income", use: "save", value, ...more });

test("1. employee with income and savings left: 20% of what is left, in two halves", () => {
  const r = run([cash(10000)]); // 10,000 x 20%
  assert.deepEqual([r.base, r.khums, r.imam, r.sadat, r.status], [10000, 2000, 1000, 1000, "confirmed"]);
  cites(r, "KH-INCOME", "KH-SPLIT");
});
test("2. employee who spends everything on living costs owes nothing", () => {
  const r = E.khumsEstimate({ income: 48000, living: 48000 });
  assert.equal(r.khums, 0); assert.equal(r.status, "conditional"); cites(r, "KH-LIVING");
  assert.equal(run([]).khums, 0);
});
test("3. several income sources: what is left is added up once", () => {
  const r = run([cash(4000), { cat: "bank", src: "income", use: "save", value: 2500.5 }, { cat: "rentdep", src: "income", use: "lent", collect: "yes", value: 1000 }]);
  assert.deepEqual([r.base, r.khums], [7500.5, 1500.1]); cites(r, "KH-RECEIVABLE", "KH-DEPOSIT");
  const e = E.khumsEstimate({ income: 60000, notLiable: 5000, living: 40000 }); // (60,000 - 5,000 - 40,000) x 20%
  assert.equal(e.khums, 3000);
});
test("4. gifts: unspent gift is income; a used gift is exempt", () => {
  const r = run([{ src: "gift", use: "save", value: 1000 }, { src: "gift", use: "personal", used: "yes", std: "ok", value: 300 }]);
  assert.equal(r.khums, 200); cites(r, "KH-INCIDENTAL", "KH-LIVING");
});
test("5. inheritance: exempt from a parent, a precaution when unexpected, consult when khums was owed", () => {
  const r = run([{ src: "inherit", heir: "close", use: "save", value: 90000 }]);
  assert.equal(r.khums, 0); assert.equal(r.items[0].state, "exempt"); cites(r, "KH-INHERIT");
  const u = run([{ src: "inherit", heir: "unexpected", use: "save", value: 1000 }]);
  assert.equal(u.khums, 200); assert.equal(u.status, "conditional"); assert.match(u.items[0].why, /obligatory precaution/);
  assert.equal(run([{ src: "inherit", owed: "yes", value: 1000 }]).status, "consult");
});
test("6. home you live in is exempt; unused or above-standard things are not", () => {
  const r = run([{ cat: "home", src: "income", use: "personal", used: "yes", std: "ok", value: 250000 }]);
  assert.equal(r.khums, 0); assert.equal(r.status, "confirmed"); cites(r, "KH-LIVING");
  assert.equal(run([{ src: "income", use: "personal", used: "no", value: 500 }]).khums, 100);
  const x = run([{ src: "income", use: "personal", used: "yes", std: "over", excess: 1000, value: 5000 }]);
  assert.equal(x.khums, 200); assert.equal(x.status, "conditional"); cites(x, "KH-EXCESS");
});
test("7. commercial property: bought from income counts; settled and kept does not; settled and traded counts the rise", () => {
  assert.equal(run([{ cat: "property", src: "income", use: "invest", value: 100000 }]).khums, 20000);
  assert.equal(run([{ cat: "property", src: "paid", use: "invest", cost: 100000, value: 130000 }]).khums, 0);
  const t = run([{ cat: "property", src: "paid", use: "trade", cost: 100000, value: 130000 }]);
  assert.equal(t.khums, 6000); assert.equal(t.status, "conditional"); cites(t, "KH-GAIN-TRADE", "KH-INFLATION");
});
test("8. business stock: today's value less what was already settled", () => {
  const r = run([{ cat: "stock", src: "income", use: "trade", value: 12500, settled: 8000 }]);
  assert.deepEqual([r.base, r.khums], [4500, 900]); cites(r, "KH-UNUSED", "KH-CAPITAL");
  assert.equal(run([{ src: "income", use: "work", hard: "yes", value: 5000 }]).status, "consult");
});
test("9. mixed personal and work use", () => {
  const car = { cat: "car", src: "income", use: "mixed", value: 30000 };
  assert.equal(run([{ ...car, mix: "living" }]).khums, 0);
  const r = run([{ ...car, mix: "tool", normal: 20000 }]); // (30,000 - 20,000) x 20%
  assert.equal(r.khums, 2000); cites(r, "KH-MIXED");
  assert.equal(run([{ ...car, mix: "little" }]).khums, 6000);
});
test("10. debts only reduce khums when they qualify", () => {
  const debts = (d) => run([cash(10000)], { debts: [{ name: "Loan", bal: 4000, ...d }] });
  assert.equal(debts({}).khums, 2000); assert.equal(debts({}).open, 1);
  assert.equal(debts({ kind: "no" }).khums, 2000);
  const y = debts({ kind: "year" }); assert.equal(y.khums, 1200); assert.equal(y.status, "conditional"); cites(y, "KH-DEBT");
  assert.equal(debts({ kind: "lasting", usedBefore: 1000 }).khums, 1400);
  assert.equal(debts({ kind: "year", bal: 99999 }).khums, 0, "never below zero");
  const l = run([{ cat: "property", src: "loan", use: "invest", value: 100000, loan: 80000, repaid: 20000 }]); // a quarter repaid
  assert.equal(l.khums, 5000); cites(l, "KH-DEBT-ASSET");
});
test("a deduction can't reduce khums from earlier years", () => {
  const r = run([cash(1000), { src: "oldcash", use: "save", value: 5000 }], { debts: [{ name: "x", bal: 9000, kind: "year" }] });
  assert.equal(r.khums, 1000); assert.equal(r.khumsPrior, 1000);
});
test("11. khums already paid is not charged again", () => {
  const r = run([{ src: "paid", use: "save", value: 8000 }, cash(3000, { settled: 1000 })]);
  assert.equal(r.khums, 400); cites(r, "KH-GAIN-KEEP");
  const c = run([cash(10000)], { replaced: 2500 }); assert.equal(c.khums, 1500); cites(c, "KH-REPLACE");
});
test("12. unpaid earlier years: known amounts add up, uncertain ones are only listed", () => {
  const t = E.pastTotals([{ sure: "yes", amt: 1200 }, { sure: "yes", amt: 300.25 }, { sure: "no", amt: 9999 }]);
  assert.deepEqual([t.known, t.uncertain], [1500.25, 1]);
  assert.equal(run([{ src: "oldcash", use: "invest", how: "account", cost: 1000, value: 4000 }]).khums, 200, "price paid");
  assert.equal(run([{ src: "oldcash", use: "invest", how: "cash", cost: 1000, value: 4000 }]).khums, 800, "today's price");
  assert.equal(run([{ src: "oldneed", value: 4000 }]).khums, 0);
  const d = run([{ src: "unsure", value: 4000 }]); assert.equal(d.khums, 0); assert.equal(d.status, "consult"); cites(d, "KH-PAST-DOUBT");
});
test("13. crops: minimum and the three rates", () => {
  const c = (kg, water, more) => E.zakatItem({ kind: "wheat", kg, water, owned: "yes", ...more });
  assert.equal(c(800, "natural").due, false);
  assert.equal(c(1000, "natural").kg, 100); assert.equal(c(1000, "pumped").kg, 50); assert.equal(c(1000, "both").kg, 75);
  assert.equal(c(2000, "natural", { tax: 100 }).kg, 190); // the source's own example: 1,900 kg remain liable
  assert.equal(c(1000, "natural", { tax: 400, price: 2 }).money, 120); // stays due though 600 kg is under the minimum
  cites(c(1000, "both"), "ZK-CROP-NISAB", "ZK-CROP-RATE", "ZK-CROP-COST");
});
test("14. gold and silver: coins used as money only", () => {
  const g = (grams, more) => E.zakatItem({ kind: "gold", grams, coin: "yes", money: "yes", year: "yes", owner: "yes", ...more });
  assert.equal(g(69.11).due, false);
  assert.equal(g(69.12).grams, 1.728); // 69.12 / 40
  assert.equal(g(80).grams, 1.728); // under 3 more mithqals adds nothing
  assert.equal(g(82.944).grams, 2.074); // 18 mithqals
  assert.equal(g(500, { coin: "no" }).due, false); assert.equal(g(500, { money: "no" }).due, false);
  assert.equal(E.zakatItem({ kind: "silver", grams: 483.84, coin: "yes", money: "yes", year: "yes", owner: "yes" }).grams, 12.096);
  cites(g(500, { money: "no" }), "ZK-COIN");
});
test("15. livestock tables, every step", () => {
  const n = (k, c) => E.livestockDue(k, c);
  assert.deepEqual([39, 40, 120, 121, 200, 201, 300, 301, 399, 400, 499, 500].map((c) => parseInt(n("sheep", c)[0] || 0)), [0, 1, 1, 2, 2, 3, 3, 4, 4, 4, 4, 5]);
  assert.deepEqual([4, 5, 9, 10, 15, 20, 25].map((c) => parseInt(n("camel", c)[0] || 0)), [0, 1, 1, 2, 3, 4, 5]);
  for (const [c, re] of [[26, /^1 .*second/], [36, /^1 .*third/], [46, /^1 .*fourth/], [61, /^1 .*fifth/], [76, /^2 .*third/], [91, /^2 .*fourth/], [120, /^2 .*fourth/]]) assert.match(n("camel", c)[0], re);
  assert.deepEqual(n("camel", 140), ["1 female camel in the third year + 2 female camels in the fourth year"]); // the source's own example
  assert.equal(n("camel", 200).length, 2); // the source gives a choice
  assert.equal(n("cow", 29).length, 0); assert.match(n("cow", 39)[0], /second/); assert.match(n("cow", 59)[0], /third/);
  assert.deepEqual(n("cow", 60), ["2 calves in the second year"]); assert.deepEqual(n("cow", 70), ["1 calf in the second year + 1 female calf in the third year"]);
  assert.equal(n("cow", 120).length, 2);
  for (let c = 121; c < 1000; c++) assert.ok(n("camel", c).length); for (let c = 60; c < 1000; c++) assert.ok(n("cow", c).length);
  const a = { kind: "sheep", count: 80, graze: "wild", work: "no", year: "yes", owner: "yes" };
  assert.equal(E.zakatItem(a).status, "confirmed"); assert.equal(E.zakatItem({ ...a, graze: "fed" }).due, false);
  assert.equal(E.zakatItem({ ...a, work: "heavy" }).status, "conditional"); cites(E.zakatItem(a), "ZK-SHEEP", "ZK-GRAZE");
});
test("16. ordinary bank savings: khums yes, zakat has no such category", () => {
  assert.equal(run([{ cat: "bank", src: "income", use: "save", value: 5000 }]).khums, 1000);
  assert.match(R.get("ZK-ITEMS").plain, /cash and bank balances are not/);
});
test("17. several currencies: converted at your rate, never guessed", () => {
  const a = [cash(1000), cash(500, { cur: "EUR" }), cash(70000, { cur: "AFN" })];
  const r = run(a, { rates: [{ code: "EUR", rate: "1.1", date: "2026-03-01" }, { code: "EUR", rate: "1.05", date: "2025-01-01" }] });
  assert.equal(r.base, 1550); assert.equal(r.items[2].state, "clarify"); assert.equal(r.status, "conditional");
});
test("18. unknown khums year: never confirmed", () => {
  assert.equal(run([cash(1000)], { start: "" }).status, "conditional"); assert.equal(E.yearOf("", "gregorian", "2026-01-01"), null);
});
test("without a job each amount has its own year", () => {
  const go = (date) => run([cash(1000, { date })], { job: "none", asOf: "2026-03-15" });
  assert.equal(go("2025-03-15").khums, 200); assert.equal(go("2025-03-16").khums, 0); assert.equal(go("2025-03-16").items[0].due, "2026-03-16");
  assert.equal(go("").items[0].state, "clarify"); cites(go("2025-03-15"), "KH-YEAR-NOJOB");
});
test("trade goods: every condition, always a precaution", () => {
  const t = { kind: "trade", value: 20000, cost: 15000, bought: "yes", intent: "yes", year: "yes", held: "yes", owner: "yes", gold: 130, silver: 1.5 };
  const r = E.zakatItem(t); assert.equal(r.money, 500); assert.equal(r.status, "conditional"); assert.match(r.why, /precaution/);
  for (const k of ["bought", "intent", "year", "held", "owner"]) assert.equal(E.zakatItem({ ...t, [k]: "no" }).due, false);
  assert.equal(E.zakatItem({ ...t, value: 14000 }).due, false); // worth less than cost
  assert.equal(E.zakatItem({ ...t, value: 700, cost: 600 }).due, false); // minimum is 483.84 x 1.5
  cites(r, "ZK-TRADE");
});
test("fitra: 3 kg a person at the local price", () => {
  const r = E.fitra({ people: 4, guests: 1, poor: "no", food: "rice", price: 2.5 });
  assert.deepEqual([r.kg, r.money, r.status], [15, 37.5, "confirmed"]);
  assert.equal(E.fitra({ people: 4, late: 1, poor: "no", food: "rice" }).status, "conditional");
  assert.equal(E.fitra({ people: 4, poor: "yes" }).due, false); assert.equal(E.fitra({ people: 4, poor: "no", food: "rice" }).money, null);
});
test("khums years in each calendar", () => {
  assert.deepEqual(E.yearOf("2024-03-15", "gregorian", "2026-03-14"), { n: 1, from: "2025-03-15", to: "2026-03-14", due: "2026-03-15" });
  assert.equal(E.yearOf("2024-03-15", "gregorian", "2026-03-15").n, 2);
  assert.equal(E.anniversary("2024-02-29", "gregorian", 1), "2025-02-28"); assert.equal(E.anniversary("2024-02-29", "gregorian", 4), "2028-02-29");
  for (const cal of ["persian", "islamic"]) for (let n = 1; n < 15; n++) {
    const a = E.parts("2020-05-01", cal), b = E.parts(E.anniversary("2020-05-01", cal, n), cal); assert.deepEqual([b.y, b.m, b.d], [a.y + n, a.m, a.d]);
  }
  for (let d = "2020-05-01", prev = 0; d < "2030-01-01"; d = E.addDays(d, 13)) { const y = E.yearOf("2020-05-01", "islamic", d); assert.ok(y.from <= d && d <= y.to && y.n >= prev); prev = y.n; }
});
test("payments: cancelling adds an entry and keeps the first", () => {
  const pay = [{ id: "a", amt: 100.1 }, { id: "b", amt: 200.2 }, { id: "c", voids: "a" }];
  assert.equal(E.paid(pay), 200.2); assert.equal(E.minusN(300.3, E.paid(pay)), 100.1);
});
test("exact decimals", () => {
  assert.equal(E.num(E.dec("0.1") + E.dec("0.2")), 0.3); assert.equal(E.num(E.dec("1.005")), 1.01); assert.equal(E.num(E.dec("bad")), 0);
  const r = run([cash("0.35")]); assert.deepEqual([r.khums, r.imam, r.sadat], [0.07, 0.04, 0.03]);
  assert.equal(E.num(E.dec("999999999999.99")), 999999999999.99);
});
test("rules database: complete, sourced and unique", () => {
  const ids = new Set();
  for (const r of R.LIST) {
    assert.ok(!ids.has(r.id), r.id); ids.add(r.id);
    assert.match(r.url, /^https:\/\/www\.sistani\.org\/((persian|english)\/book\/\d+|persian\/qa)\/\d+\/$/); assert.ok(r.fa && r.en && r.plain && r.no && r.checked && R.CLASSES[r.cls], r.id);
    if (r.cls === "rec") assert.ok(r.rec, r.id); if (r.cls === "wajib" || r.cls === "mixed") assert.ok(r.prec, `${r.id} must say which part is a precaution`);
  }
});
