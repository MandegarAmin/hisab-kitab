// The Persian and Arabic texts of the Khums & Zakat tab: nothing missing, nothing left in English.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const E = require("../public/kz/engine.js"), R = require("../public/kz/rules.js"), FA = require("../public/kz/fa.js"), D = require("../public/kz/duties.js"), AR = require("../public/kz/ar.js"), AU = require("../public/kz/ar-ui.js");

const isPersian = (s, from) => assert.ok(!/[A-Za-z]{2}/.test(s.replace(/\bEUR\b/g, "")), `left in English: ${from} → ${s}`);
const check = (s) => { if (s) { isPersian(FA.t(s), s); isPersian(AU.t(s), s); } };
const checkFormula = (f) => { for (const L of [FA, AU]) isPersian(L.FORMULA.reduce((s, [a, b]) => s.replace(a, b), f), f); };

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
  for (const L of [FA, AU]) for (const [k, v] of Object.entries(L.T)) assert.equal(ph(v), ph(k), k);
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
  const see = (r) => { check(r.why); check(String(r.give)); r.needs.forEach(check); checkFormula(r.formula); };
  const yn = ["", "yes", "no"];
  all({ kind: E.CROPS, kg: ["", 500, 840, 2000], water: ["", "natural", "pumped", "both"], owned: yn, price: ["", 2] }).forEach((i) => see(E.zakatItem(i)));
  all({ kind: ["gold", "silver"], coin: yn, money: yn, grams: ["", 10, 9000], year: yn, owner: yn, worn: ["", "yes"] }).forEach((i) => see(E.zakatItem(i)));
  all({ kind: ["trade"], value: ["", 10, 90000], cost: ["", 50], bought: yn, intent: yn, year: yn, held: yn, owner: ["", "yes"], gold: ["", 80], silver: ["", 1] }).forEach((i) => see(E.zakatItem(i)));
  for (const kind of ["camel", "cow", "sheep"]) for (let count = 0; count < 450; count++) for (const [graze, work] of [["wild", "no"], ["rented", "heavy"], ["rented", "no"], ["wild", "heavy"]]) see(E.zakatItem({ kind, count, graze, work, year: "yes", owner: "yes" }));
  all({ kind: ["cow"], count: ["", 50], graze: ["", "wild", "fed"], work: ["", "no"], year: yn, owner: yn }).forEach((i) => see(E.zakatItem(i)));
  all({ people: ["", 3], late: ["", 1, 2], poor: yn, food: ["", "rice", "wheat", "flour", "bread", "barley", "dates", "raisins"], price: ["", 2] }).forEach((f) => see(E.fitra(f)));
});

test("names people type are left alone", () => {
  for (const L of [FA, AU]) { assert.equal(L.t("Ali's shop"), "Ali's shop"); assert.equal(L.t("constructor"), "constructor"); }
});

test("every ruling has an Arabic title and description", () => {
  assert.deepEqual(Object.keys(AR).sort(), R.LIST.map((r) => r.id).sort());
  for (const [id, a] of Object.entries(AR)) { assert.equal(a.length, 2, id); a.forEach((x) => assert.match(x, /^[^A-Za-z]{2,}$/, id)); }
});
test("every kaffarah, fidya, radd al-mazalim and vow result is translated", () => {
  const all = (o) => Object.entries(o).reduce((l, [k, v]) => l.flatMap((x) => v.map((y) => ({ ...x, [k]: y }))), [{}]);
  const see = (r) => { check(r.why); check(r.give); r.needs.forEach(check); checkFormula(r.formula); };
  const yn = ["", "yes", "no"];
  all({ kind: ["", ...Object.keys(R.DUTIES.kaf)], n: ["", 1, 3], act: ["", "main", "blood", "other", "excuse"], knew: ["", "knew", "doubt", "sure"], way: ["", "feed", "clothe", "fast", "none"], three: yn, eighteen: yn, haram: ["", "yes"], forced: ["", 1], price: [2], each: [3] }).forEach((i) => see(D.kaffarah(i)));
  all({ kind: ["", "old", "thirst", "preg", "nurse", "ill", "other", "delay"], n: ["", 5], hard: ["", "hard", "cant", "no"], harm: yn, near: yn, only: yn, passed: yn, late: ["", "left", "new", "noexcuse", "unaware"], price: ["", 2] }).forEach((i) => see(D.fidya(i)));
  all({ owner: ["", "known", "few", "unknown"], reach: yn, sure: yn, amt: ["", 5], mixed: yn, total: ["", 100], thing: yn, hope: yn, perm: yn }).forEach((i) => see(D.radd(i)));
  all({ kind: ["", "vow", "oath", "covenant"], said: ["", "god", "oh", "noname", "heart"], self: ["yes", "no"], merit: ["yes", "no"], able: ["", "yes", "later", "no"], consent: ["", "forbid", "rights", "own"], cond: ["", "wait"], what: ["", "money", "fast", "prayer", "other"], sure: ["yes", "no", "none"], amt: ["", 5], days: ["", 3], state: ["", "slip", "broke"] }).forEach((i) => see(D.vow(i)));
});
test("what is particular to each Marja is in Persian too", () => {
  const M = require("../public/kz/marja.js"), all = (o) => Object.entries(o).reduce((l, [k, v]) => l.flatMap((x) => v.map((y) => ({ ...x, [k]: y }))), [{}]), yn = ["", "yes", "no"], bad = new Set();
  const see = (r) => { for (const s of [r.why, String(r.give || ""), ...(r.needs || [])]) if (s) for (const L of [FA, AU]) if (/[A-Za-z]{2}/.test(L.t(s))) bad.add(L.t(s)); };
  for (const m of M.dir()) {
    const C = M.context(() => ({ marja: { id: m.id }, refer: [] })), a = (o) => see(C.E.assessAsset({ id: "a", name: "x", value: 100, ...o }, { job: "work", asOf: "2026-12-22" }));
    for (const use of ["save", "trade", "work", "invest", "mixed", "build", "lent", "personal"]) {
      all({ src: ["income", "gift"], cat: ["bank", "rentdep", "crypto"], need: yn, hard: ["", "yes", "part", "no"], big: ["yes", "no"], cost: ["", 60, 200], excess: ["", 20] }).forEach((x) => a({ ...x, use, part: 40, collect: "yes", only: "yes", used: "no", date: "2026-02-01" })); a({ src: "income", use, infl: 5 });
      all({ src: ["exempt"], ex: ["", "mahr", "khul", "blood"], std: ["", "ok", "over"], excess: ["", 10], cost: ["", 50] }).forEach((x) => a({ ...x, use }));
      for (const heir of ["close", "expected", "unexpected"]) a({ src: "inherit", owed: "no", heir, use, cost: 50, infl: 10 });
      for (const mix of ["living", "tool", "little", "unsure"]) for (const wage of yn) a({ src: "income", use, mix, wage });
      for (const src of ["loan", "oldcash", "oldinc", "oldneed", "unsure", "paid"]) a({ src, use, cost: 50, loan: 10, repaid: 5, used: "yes", std: "ok" });
    }
    const k = C.E.khumsFromAssets({ assets: [], job: "work", start: "2026-01-01", cal: "gregorian", replaced: 1, loss: 1, debts: all({ kind: ["year", "lasting", "no", ""], after: yn }).map((d) => ({ name: "x", bal: 10, ...d })) }); k.notes.forEach((n) => see({ why: n.text })); k.deductions.forEach(see);
    all({ kind: ["wheat"], kg: [500, 860, 2000], water: ["natural"], owned: ["yes"], costs: ["", 100] }).forEach((i) => see(C.E.zakatItem(i)));
    all({ kind: ["gold"], coin: yn, money: ["yes"], grams: [10, 900], year: yn, owner: ["yes"], worn: yn }).forEach((i) => see(C.E.zakatItem(i)));
    all({ kind: ["cow", "sheep", "camel"], count: [3, 30, 40, 70, 120], graze: ["wild", "rented", "fed"], work: ["no", "heavy"], year: yn, owner: ["yes"] }).forEach((i) => see(C.E.zakatItem(i)));
    see(C.E.zakatItem({ kind: "trade", value: 10 })); all({ people: [3], guests: [0, 1], late: [0, 1, 2], poor: ["yes", "no"], food: ["rice"] }).forEach((f) => see(C.E.fitra(f)));
    all({ kind: ["ramadan", "qada", "vow", "oath", "covenant"], n: [1, 2], act: ["main", "blood", "other"], knew: ["knew", "doubt", "sure"], way: ["feed", "clothe", "fast", "none"], three: yn, haram: ["", "yes"], forced: ["", 1] }).forEach((i) => see(C.D.kaffarah(i)));
    all({ kind: ["old", "thirst", "preg", "nurse", "ill", "other", "delay"], n: [5], hard: ["hard", "cant", "no"], harm: ["yes"], near: ["yes"], only: yn, passed: ["yes"], late: ["left", "new", "noexcuse", "unaware"] }).forEach((i) => see(C.D.fidya(i)));
    all({ owner: ["known", "few", "unknown"], reach: yn, sure: yn, amt: [5], mixed: yn, total: ["", 100], thing: yn, hope: yn, perm: yn }).forEach((i) => see(C.D.radd(i)));
    for (const r of C.R.LIST) if (r.fx) isPersian(r.fx.plain, r.id); if (M.none(m.id)) isPersian(M.none(m.id)[1], m.id);
  }
  assert.deepEqual([...bad], []);
});

test("the Arabic version has every Persian text, every ruling and every open question", () => {
  const M = require("../public/kz/marja.js"), ok = (s) => { if (!s) return; const a = AU.t(s); assert.match(a, /[\u0600-\u06ff]/, s); assert.ok(!/[A-Za-z]{2}/.test(a.replace(/[a-z]+(\.[a-z]+)+|PDF/g, "")), s + " → " + a); assert.ok(!/[۰-۹0-9پچژگکی]/.test(a.replace(/\{\d\}|پرسمان|رساله|توضیح/g, "")), "Persian letters or Latin digits: " + a); };
  for (const k of Object.keys(FA.T)) assert.ok(Object.hasOwn(AU.T, k), k);
  for (const r of [...R.LIST, ...M.RULES]) [r.plain, r.prec, r.rec, ...(r.cond || []), ...(r.exc || [])].forEach(ok);
  for (const m of ["", ...M.dir().map((x) => x.id)]) for (const e of Object.values(M.context(() => ({ marja: { id: m }, refer: [] })).R.EDITIONS)) ok(e.en);
  for (const q of R.OPEN) { ok(q.title); ok(q.text); assert.deepEqual(AU.OPEN[q.id], [AU.t(q.title), AU.t(q.text)]); }
  for (const id of new Set(M.RULES.map((r) => r.rule))) assert.match(AU.title(id), /^[^A-Za-z]{2,}$/, id);
  for (const m of M.dir()) assert.ok(AU.NAMES[m.id], m.id);
});
test("numbers in the Arabic rulings are the numbers of the English ones", () => {
  const nums = (s) => [...new Set(s.replace(/\{\d\}/g, "").replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x660).replace(/٫/g, ".").replace(/(\d)[,٬](\d)/g, "$1$2").match(/\d+(\.\d+)?/g) || [])].sort().join();
  const words = /^(1|2|60)$/; // "1 calf" and "feed sixty of the 60" are written as words
  for (const [k, v] of Object.entries(AU.T)) if (nums(k) !== nums(v)) for (const n of nums(k).split(",").concat(nums(v).split(",")).filter((n) => !(nums(k).split(",").includes(n) && nums(v).split(",").includes(n)))) assert.match(n || "1", words, k + " → " + v);
});
