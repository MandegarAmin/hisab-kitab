// The Persian texts of the Khums & Zakat tab: nothing missing, nothing left in English.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const E = require("../public/kz/engine.js"), R = require("../public/kz/rules.js"), FA = require("../public/kz/fa.js");

const isPersian = (s, from) => assert.ok(!/[A-Za-z]{2}/.test(s.replace(/\bEUR\b/g, "")), `left in English: ${from} → ${s}`);
const check = (s) => { if (s) isPersian(FA.t(s), s); };

test("every ruling has a Persian summary with the same conditions, exceptions and precaution", () => {
  assert.deepEqual(Object.keys(FA.RULES).sort(), R.LIST.map((r) => r.id).sort());
  for (const r of R.LIST) {
    const f = FA.RULES[r.id];
    assert.equal(f.cond.length, r.cond.length, r.id); assert.equal(f.exc.length, r.exc.length, r.id); assert.equal(!!f.prec, !!r.prec, r.id);
    for (const x of [f.plain, f.prec, ...f.cond, ...f.exc]) isPersian(x, r.id);
  }
  assert.deepEqual(Object.keys(FA.OPEN), R.OPEN.map((q) => q.id));
});

test("placeholders survive translation", () => {
  const ph = (s) => (s.match(/\{\d\}/g) || []).sort().join();
  for (const [k, v] of Object.entries(FA.T)) assert.equal(ph(v), ph(k), k);
});

test("every result of the khums engine is translated", () => {
  const pick = { src: ["", "income", "gift", "paid", "exempt", "inherit", "loan", "oldneed", "oldinc", "oldcash", "unsure"], use: ["", "save", "personal", "trade", "work", "invest", "mixed", "build", "lent"], cat: ["bank", "crypto", "shares"] };
  const extra = [{}, { used: "yes", std: "ok" }, { used: "yes", std: "over" }, { used: "yes", std: "over", excess: 5 }, { used: "yes" }, { used: "ready" }, { used: "no" }, { settled: 100 }, { settled: 9999 }, { cost: 50 }, { cost: 900 }, { hard: "yes" }, { mix: "living" }, { mix: "tool" }, { mix: "tool", normal: 20 }, { mix: "little" }, { only: "yes" }, { only: "no" }, { collect: "yes" }, { collect: "no" },
    { owed: "yes" }, { heir: "close" }, { heir: "expected" }, { heir: "unexpected" }, { heir: "unexpected", used: "no" }, { how: "account" }, { how: "account", cost: 70 }, { how: "cash" }, { loan: 100 }, { loan: 100, repaid: 25 }, { cur: "EUR" }, { date: "2026-05-01" }];
  let n = 0;
  for (const src of pick.src) for (const use of pick.use) for (const cat of pick.cat) for (const x of extra) for (const job of ["work", "none"]) {
    const r = E.assessAsset({ id: "a", name: "x", value: 100, src, use, cat, ...x }, { job, asOf: "2026-12-22" });
    check(r.why); r.needs.forEach(check); n++;
  }
  assert.ok(n > 10000);
  const k = E.khumsFromAssets({ assets: [], job: "none", replaced: 5, loss: 5, debts: ["year", "lasting", "no", undefined].map((kind) => ({ name: "x", bal: 10, kind })) });
  const w = E.khumsFromAssets({ assets: [], job: "work", replaced: 5, loss: 5 });
  k.notes.forEach((x) => check(x.text)); [...k.deductions, ...w.deductions].forEach((d) => { check(d.why); if (d.name !== "x") check(d.name); });
});

test("every zakat and fitra result is translated", () => {
  const all = (o) => Object.entries(o).reduce((l, [k, v]) => l.flatMap((x) => v.map((y) => ({ ...x, [k]: y }))), [{}]);
  const see = (r) => { check(r.why); check(String(r.give)); r.needs.forEach(check); isPersian(FA.FORMULA.reduce((s, [a, b]) => s.replace(a, b), r.formula), r.formula); };
  const yn = ["", "yes", "no"];
  all({ kind: E.CROPS, kg: ["", 500, 840, 2000], water: ["", "natural", "pumped", "both"], owned: yn, price: ["", 2] }).forEach((i) => see(E.zakatItem(i)));
  all({ kind: ["gold", "silver"], coin: yn, money: yn, grams: ["", 10, 9000], year: yn, owner: yn, worn: ["", "yes"] }).forEach((i) => see(E.zakatItem(i)));
  all({ kind: ["trade"], value: ["", 10, 90000], cost: ["", 50], bought: yn, intent: yn, year: yn, held: yn, owner: ["", "yes"], gold: ["", 80], silver: ["", 1] }).forEach((i) => see(E.zakatItem(i)));
  for (const kind of ["camel", "cow", "sheep"]) for (let count = 0; count < 450; count++) for (const [graze, work] of [["wild", "no"], ["rented", "heavy"], ["rented", "no"], ["wild", "heavy"]]) see(E.zakatItem({ kind, count, graze, work, year: "yes", owner: "yes" }));
  all({ kind: ["cow"], count: ["", 50], graze: ["", "wild", "fed"], work: ["", "no"], year: yn, owner: yn }).forEach((i) => see(E.zakatItem(i)));
  all({ people: ["", 3], late: ["", 1, 2], poor: yn, food: ["", "rice", "wheat", "flour", "bread", "barley", "dates", "raisins"], price: ["", 2] }).forEach((f) => see(E.fitra(f)));
});

test("names people type are left alone", () => {
  assert.equal(FA.t("Ali's shop"), "Ali's shop"); assert.equal(FA.t("constructor"), "constructor");
});
