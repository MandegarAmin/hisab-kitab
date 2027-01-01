// The Persian texts of the Khums & Zakat tab: nothing missing, nothing left in English.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const E = require("../public/kz/engine.js"), R = require("../public/kz/rules.js"), FA = require("../public/kz/fa.js"), D = require("../public/kz/duties.js"), AR = require("../public/kz/ar.js");

const isPersian = (s, from) => assert.ok(!/[A-Za-z]{2}/.test(s.replace(/\bEUR\b/g, "")), `left in English: ${from} → ${s}`);
const check = (s) => { if (s) isPersian(FA.t(s), s); };

test("every ruling has a Persian summary with the same conditions, exceptions and precaution", () => {
  assert.deepEqual(Object.keys(FA.RULES).sort(), R.LIST.map((r) => r.id).sort());
  for (const r of R.LIST) {
    const f = FA.RULES[r.id];
    assert.equal(f.cond.length, r.cond.length, r.id); assert.equal(f.exc.length, r.exc.length, r.id); assert.equal(!!f.prec, !!r.prec, r.id); assert.equal(!!f.rec, !!r.rec, r.id);
    for (const x of [f.plain, f.prec, f.rec, ...f.cond, ...f.exc]) isPersian(x, r.id);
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

test("every ruling has an Arabic title and description", () => {
  assert.deepEqual(Object.keys(AR).sort(), R.LIST.map((r) => r.id).sort());
  for (const [id, a] of Object.entries(AR)) { assert.equal(a.length, 2, id); a.forEach((x) => assert.match(x, /^[^A-Za-z]{2,}$/, id)); }
});
test("every kaffarah, fidya, radd al-mazalim and vow result is translated", () => {
  const all = (o) => Object.entries(o).reduce((l, [k, v]) => l.flatMap((x) => v.map((y) => ({ ...x, [k]: y }))), [{}]);
  const see = (r) => { check(r.why); check(r.give); r.needs.forEach(check); isPersian(FA.FORMULA.reduce((s, [a, b]) => s.replace(a, b), r.formula), r.formula); };
  const yn = ["", "yes", "no"];
  all({ kind: ["", ...Object.keys(R.DUTIES.kaf)], n: ["", 1, 3], act: ["", "main", "blood", "other", "excuse"], knew: ["", "knew", "doubt", "sure"], way: ["", "feed", "clothe", "fast", "none"], three: yn, eighteen: yn, haram: ["", "yes"], forced: ["", 1], price: [2], each: [3] }).forEach((i) => see(D.kaffarah(i)));
  all({ kind: ["", "old", "thirst", "preg", "nurse", "ill", "other", "delay"], n: ["", 5], hard: ["", "hard", "cant", "no"], harm: yn, near: yn, only: yn, passed: yn, late: ["", "left", "new", "noexcuse", "unaware"], price: ["", 2] }).forEach((i) => see(D.fidya(i)));
  all({ owner: ["", "known", "few", "unknown"], reach: yn, sure: yn, amt: ["", 5], mixed: yn, total: ["", 100], thing: yn, hope: yn, perm: yn }).forEach((i) => see(D.radd(i)));
  all({ kind: ["", "vow", "oath", "covenant"], said: ["", "god", "oh", "noname", "heart"], self: ["yes", "no"], merit: ["yes", "no"], able: ["", "yes", "later", "no"], consent: ["", "forbid", "rights", "own"], cond: ["", "wait"], what: ["", "money", "fast", "prayer", "other"], sure: ["yes", "no", "none"], amt: ["", 5], days: ["", 3], state: ["", "slip", "broke"] }).forEach((i) => see(D.vow(i)));
});
