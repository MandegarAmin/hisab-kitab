// The same everyday cases, worked out for every Marja the app has sources from. The expected figures are written out by hand
// from each one's own ruling (number in the pack), not taken from the program. Set REPORT=file to save the table.
import test from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const M = require("../public/kz/marja.js"), FA = require("../public/kz/fa.js");
const NO = "no ruling found", log = [];
const KHUMS = ["sistani", "hakim", "fayyad", "vahid", "najafi", "yaqoobi", "noori", "makarem", "safi", "shubairi", "khamenei", "haeri", "mazaheri", "sobhani", "sadiqshirazi", "modarresi", "hujjat"];
const ZAKAT = ["sistani", "hakim", "fayyad", "vahid", "najafi", "yaqoobi", "noori", "makarem", "safi", "shubairi", "sobhani"];
const FITRA = { sistani: 3, hakim: 3.48, fayyad: 3, vahid: 3, najafi: 3, yaqoobi: 3, noori: 3, makarem: 3, safi: 3, khamenei: 3, sobhani: 3, hujjat: 3, javadi: 3 };
const ctx = (id) => M.context(() => ({ marja: { id }, refer: [] }));
const khums = (id, assets, more) => ctx(id).E.khumsFromAssets({ job: "work", start: "2026-01-01", cal: "islamic", assets: assets.map((a, n) => ({ id: String(n), ...a })), ...more });
// What an item comes to: a figure, or NO when the app says it has no ruling for that case.
const got = (r) => (r.withheld ? NO : r.partial ? NO : r.khums);
function each(name, ids, want, run, rule) {
  test(name, () => { for (const id of ids) {
    const r = run(id), a = got("khums" in r ? r : { withheld: r.withheld, khums: r.v !== undefined ? r.v : r.due ? (r.grams || r.kg || r.give) : 0 }), e = typeof want === "function" ? want(id) : want[id] ?? want._, R = ctx(id).R.get(rule);
    log.push([id, name, rule, R ? `${R.no} · ${R.url}` : "–", e, a, a === e ? "pass" : "FAIL"]);
    assert.equal(a, e, `${id}: ${name}`);
    for (const x of [r, ...(r.items || []), ...(r.deductions || [])]) if (x.why) assert.ok(!/[A-Za-z]{3}/.test(FA.t(x.why)), `not in Persian: ${FA.t(x.why)}`);
  } });
}
const bank = { value: 1000, src: "income", use: "save", cat: "bank", need: "no" };
const LESS = ["hakim", "haeri"]; // a rise in price counts only once sold: 32, 66

each("Employee with 1,000 left in the bank", KHUMS, { _: 200 }, (id) => khums(id, [bank]), "KH-INCOME");
each("Employee with nothing left", KHUMS, { _: 0 }, (id) => khums(id, []), "KH-LIVING");
each("Bank savings account of 1,000", KHUMS, { _: 200 }, (id) => khums(id, [{ ...bank, cat: "deposit" }]), "KH-INCOME");
each("Savings of 1,000, khums already paid on 600", KHUMS, { _: 80 }, (id) => khums(id, [{ ...bank, settled: 600 }]), "KH-INCOME");
each("Business stock bought for 1,000, now worth 1,500", KHUMS, (id) => (LESS.includes(id) ? 200 : 300), (id) => khums(id, [{ value: 1500, cost: 1000, src: "income", use: "trade", cat: "stock", hard: "no" }]), "KH-GAIN-TRADE");
each("Shop tools worth 1,000 the person can't live without", KHUMS, { sistani: 0, fayyad: 0, noori: 0, makarem: 0, shubairi: 0, khamenei: 0, haeri: 0, modarresi: 0, _: 200 }, (id) => khums(id, [{ value: 1000, src: "income", use: "work", cat: "tools", hard: "yes" }]), "KH-CAPITAL");
each("Valuable gift of 500 left at the year's end", KHUMS, { noori: 0, khamenei: 0, mazaheri: 0, hujjat: NO, _: 100 }, (id) => khums(id, [{ value: 500, src: "gift", use: "save", cat: "bank", big: "yes", need: "no" }]), "KH-INCIDENTAL");
each("Inheritance of 1,000 from a parent", KHUMS, { sadiqshirazi: NO, hujjat: NO, _: 0 }, (id) => khums(id, [{ value: 1000, src: "inherit", owed: "no", heir: "close", use: "save", cat: "bank" }]), "KH-INHERIT");
each("Unexpected inheritance of 1,000 from a distant relative", KHUMS, { noori: 0, khamenei: 0, mazaheri: 0, sadiqshirazi: NO, hujjat: NO, haeri: NO, modarresi: NO, _: 200 }, (id) => khums(id, [{ value: 1000, src: "inherit", owed: "no", heir: "unexpected", use: "save", cat: "bank", need: "no" }]), "KH-INHERIT");
each("Mahr of 1,000 kept in the bank", KHUMS, { hakim: 200, najafi: 200, sobhani: 200, fayyad: 0, modarresi: NO, hujjat: NO, _: 0 }, (id) => khums(id, [{ value: 1000, src: "exempt", ex: "mahr", std: "ok", use: "save", cat: "bank", need: "no" }]), "KH-EXEMPT");
each("Savings of 1,000 with a 400 debt for this year's costs", KHUMS, { fayyad: 200, najafi: 200, yaqoobi: 200, safi: 200, khamenei: 200, mazaheri: NO, sadiqshirazi: NO, hujjat: NO, _: 120 }, (id) => khums(id, [bank], { debts: [{ name: "d", bal: 400, kind: "year", after: "yes" }] }), "KH-DEBT");
each("Unused food worth 120, bought for 100", KHUMS, { najafi: 20, _: 24 }, (id) => khums(id, [{ value: 120, cost: 100, src: "income", use: "personal", used: "no", cat: "supplies" }]), "KH-UNUSED");

const coin = { kind: "gold", grams: 100, coin: "yes", money: "yes", worn: "no", year: "yes", owner: "yes" };
each("Zakat on 100 g of gold coins in use as money, in grams", ZAKAT, { hakim: 2.125, yaqoobi: 2.415, _: 2.419 }, (id) => ctx(id).E.zakatItem(coin), "ZK-GOLD");
each("Zakat on 1,000 kg of rain-watered wheat with costs of 100 kg, in kg", ZAKAT, { hakim: 0, shubairi: 0, noori: 90, sobhani: 90, safi: 90, najafi: 90, _: 100 }, (id) => ctx(id).E.zakatItem({ kind: "wheat", kg: 1000, costs: 100, water: "natural", owned: "yes" }), "ZK-CROP-COST");
each("Zakat on 900 kg of pumped barley with costs of 60 kg, in kg", ZAKAT, { hakim: 0, shubairi: 0, noori: 0, sobhani: 0, safi: 42, najafi: 42, _: 45 }, (id) => ctx(id).E.zakatItem({ kind: "barley", kg: 900, costs: 60, water: "pumped", owned: "yes" }), "ZK-CROP-RATE");
const herd = { graze: "wild", work: "no", year: "yes", owner: "yes" };
each("Zakat on 121 grazing sheep", ZAKAT, { _: "2 sheep or goats" }, (id) => ctx(id).E.zakatItem({ kind: "sheep", count: 121, ...herd }), "ZK-SHEEP");
each("Zakat on 30 grazing cattle", ZAKAT, { fayyad: "1 male calf in its second year", vahid: "1 male calf in its second year", yaqoobi: "1 male calf in its second year", noori: "1 calf in its second year, male or female", makarem: "1 calf in its second year, male or female", sobhani: "1 calf in its second year, male or female", shubairi: "1 calf in its third year", _: "1 calf in its second year (male, by obligatory precaution)" }, (id) => ctx(id).E.zakatItem({ kind: "cow", count: 30, ...herd }), "ZK-COW");
each("Zakat on 12 grazing camels", ZAKAT, { _: "2 sheep" }, (id) => ctx(id).E.zakatItem({ kind: "camel", count: 12, ...herd }), "ZK-CAMEL");
each("Zakat on gold jewellery", ZAKAT, { sobhani: NO, _: 0 }, (id) => ctx(id).E.zakatItem({ kind: "gold", coin: "no" }), "ZK-COIN");
each("Fitra for a family of four, in kg", Object.keys(FITRA), (id) => FITRA[id] * 4, (id) => ctx(id).E.fitra({ people: 4, poor: "no", food: "rice" }), "FT-FOOD");

test("a case without a ruling stops alone: the rest is still worked out, and the total says it isn't complete", () => {
  const k = khums("sadiqshirazi", [bank, { value: 400, src: "inherit", owed: "no", heir: "close", use: "save" }]);
  assert.equal(k.khums, 200); assert.equal(k.partial, 1); assert.deepEqual(k.gaps, ["KH-INHERIT"]); assert.notEqual(k.status, "confirmed");
  assert.equal(k.items[1].why, "We could not locate a sufficiently documented ruling for this particular situation.");
});

test("without his ruling on the halves only the whole amount is given", () => { const k = khums("shubairi", [bank]); assert.equal(k.khums, 200); assert.equal(k.imam, null); assert.equal(k.sadat, null); assert.equal(k.notes.length, 1); });

test("scholars whose sources couldn't be read calculate nothing and say so", () => {
  for (const id of ["alavi", "mohaqiq"]) { assert.ok(khums(id, [bank]).withheld); assert.ok(ctx(id).E.zakatItem(coin).withheld); assert.equal(M.coverage(id).status, "none"); assert.ok(M.none(id)[1]); }
  assert.ok(khums("javadi", [bank]).withheld);
});

test("save the table", { skip: !process.env.REPORT }, () => writeFileSync(process.env.REPORT, JSON.stringify(log)));
