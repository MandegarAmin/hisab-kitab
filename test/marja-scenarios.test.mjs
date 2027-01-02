// The same everyday cases, worked out for every Marja the app has sources from. The expected figures are written out by hand
// from each one's own ruling (number in the pack), not taken from the program. Set REPORT=file to save the table.
import test from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const M = require("../public/kz/marja.js"), FA = require("../public/kz/fa.js");
const NO = "no ruling found", log = [];
const KHUMS = ["sistani", "hakim", "fayyad", "vahid", "najafi", "yaqoobi", "noori", "makarem", "safi", "shubairi", "khamenei", "haeri", "mazaheri", "sobhani", "sadiqshirazi", "modarresi", "hujjat", "alavi", "mohaqiq", "javadi", "behsudi"];
const ZAKAT = ["sistani", "hakim", "fayyad", "vahid", "najafi", "yaqoobi", "noori", "makarem", "safi", "shubairi", "sobhani", "sadiqshirazi", "alavi", "mohaqiq", "behsudi"];
const FITRA = { sistani: 3, hakim: 3.48, fayyad: 3, vahid: 3, najafi: 3, yaqoobi: 3, noori: 3, makarem: 3, safi: 3, khamenei: 3, sobhani: 3, hujjat: 3, javadi: 3, sadiqshirazi: 3, alavi: 3, mohaqiq: 3, behsudi: 3 };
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
each("Shop tools worth 1,000 the person can't live without", KHUMS, { sistani: 0, fayyad: 0, noori: 0, makarem: 0, shubairi: 0, khamenei: 0, haeri: 0, modarresi: 0, alavi: 0, mohaqiq: 0, javadi: 0, _: 200 }, (id) => khums(id, [{ value: 1000, src: "income", use: "work", cat: "tools", hard: "yes" }]), "KH-CAPITAL");
each("Valuable gift of 500 left at the year's end", KHUMS, { noori: 0, khamenei: 0, mazaheri: 0, alavi: 0, hujjat: NO, _: 100 }, (id) => khums(id, [{ value: 500, src: "gift", use: "save", cat: "bank", big: "yes", need: "no" }]), "KH-INCIDENTAL");
each("Inheritance of 1,000 from a parent", KHUMS, { hujjat: NO, _: 0 }, (id) => khums(id, [{ value: 1000, src: "inherit", owed: "no", heir: "close", use: "save", cat: "bank" }]), "KH-INHERIT");
each("Unexpected inheritance of 1,000 from a distant relative", KHUMS, { noori: 0, khamenei: 0, mazaheri: 0, alavi: 0, hujjat: NO, haeri: NO, modarresi: NO, _: 200 }, (id) => khums(id, [{ value: 1000, src: "inherit", owed: "no", heir: "unexpected", use: "save", cat: "bank", need: "no" }]), "KH-INHERIT");
each("Mahr of 1,000 kept in the bank", KHUMS, { hakim: 200, najafi: 200, sobhani: 200, fayyad: 0, modarresi: NO, hujjat: NO, _: 0 }, (id) => khums(id, [{ value: 1000, src: "exempt", ex: "mahr", std: "ok", use: "save", cat: "bank", need: "no" }]), "KH-EXEMPT");
each("Savings of 1,000 with a 400 debt for this year's costs", KHUMS, { fayyad: 200, najafi: 200, yaqoobi: 200, safi: 200, khamenei: 200, mazaheri: NO, sadiqshirazi: 200, mohaqiq: 200, behsudi: 200, hujjat: NO, _: 120 }, (id) => khums(id, [bank], { debts: [{ name: "d", bal: 400, kind: "year", after: "yes" }] }), "KH-DEBT");
each("Unused food worth 120, bought for 100", KHUMS, { najafi: 20, _: 24 }, (id) => khums(id, [{ value: 120, cost: 100, src: "income", use: "personal", used: "no", cat: "supplies" }]), "KH-UNUSED");

const coin = { kind: "gold", grams: 100, coin: "yes", money: "yes", worn: "no", year: "yes", owner: "yes" };
each("Zakat on 100 g of gold coins in use as money, in grams", ZAKAT, { hakim: 2.125, yaqoobi: 2.415, alavi: 2.45, _: 2.419 }, (id) => ctx(id).E.zakatItem(coin), "ZK-GOLD");
each("Zakat on 1,000 kg of rain-watered wheat with costs of 100 kg, in kg", ZAKAT, { hakim: 0, shubairi: 0, noori: 90, sobhani: 90, safi: 90, najafi: 90, sadiqshirazi: 90, alavi: 90, behsudi: 90, _: 100 }, (id) => ctx(id).E.zakatItem({ kind: "wheat", kg: 1000, costs: 100, water: "natural", owned: "yes" }), "ZK-CROP-COST");
each("Zakat on 900 kg of pumped barley with costs of 60 kg, in kg", ZAKAT, { hakim: 0, shubairi: 0, noori: 0, sobhani: 0, sadiqshirazi: 0, alavi: 0, safi: 42, najafi: 42, behsudi: 42, _: 45 }, (id) => ctx(id).E.zakatItem({ kind: "barley", kg: 900, costs: 60, water: "pumped", owned: "yes" }), "ZK-CROP-RATE");
const herd = { graze: "wild", work: "no", year: "yes", owner: "yes" };
each("Zakat on 121 grazing sheep", ZAKAT, { behsudi: NO, _: "2 sheep or goats" }, (id) => ctx(id).E.zakatItem({ kind: "sheep", count: 121, ...herd }), "ZK-SHEEP");
each("Zakat on 30 grazing cattle", ZAKAT, { fayyad: "1 male calf in its second year", vahid: "1 male calf in its second year", yaqoobi: "1 male calf in its second year", noori: "1 calf in its second year, male or female", makarem: "1 calf in its second year, male or female", sobhani: "1 calf in its second year, male or female", sadiqshirazi: "1 calf in its second year, male or female", alavi: "1 calf in its second year, male or female", behsudi: "1 calf in its second year, male or female", shubairi: "1 calf in its third year", _: "1 calf in its second year (male, by obligatory precaution)" }, (id) => ctx(id).E.zakatItem({ kind: "cow", count: 30, ...herd }), "ZK-COW");
each("Zakat on 12 grazing camels", ZAKAT, { _: "2 sheep" }, (id) => ctx(id).E.zakatItem({ kind: "camel", count: 12, ...herd }), "ZK-CAMEL");
each("Zakat on gold jewellery", ZAKAT, { sobhani: NO, _: 0 }, (id) => ctx(id).E.zakatItem({ kind: "gold", coin: "no" }), "ZK-COIN");
each("Fitra for a family of four, in kg", Object.keys(FITRA), (id) => FITRA[id] * 4, (id) => ctx(id).E.fitra({ people: 4, poor: "no", food: "rice" }), "FT-FOOD");

test("a case without a ruling stops alone: the rest is still worked out, and the total says it isn't complete", () => {
  const k = khums("hujjat", [bank, { value: 400, src: "inherit", owed: "no", heir: "close", use: "save" }]);
  assert.equal(k.khums, 200); assert.equal(k.partial, 1); assert.deepEqual(k.gaps, ["KH-INHERIT"]); assert.notEqual(k.status, "confirmed");
  assert.equal(k.items[1].why, "We could not locate a sufficiently documented ruling for this particular situation.");
});

test("Sadiq al-Shirazi: what differs from the others", () => {
  const id = "sadiqshirazi", D = () => require("../public/kz/duties.js").make(ctx(id).E, ctx(id).R), kept = { value: 1500, cost: 1000, src: "inherit", owed: "no", heir: "close", use: "invest", cat: "property" };
  assert.equal(khums(id, [kept]).khums, 100); // 1934: only the rise, though inheritance itself isn't liable
  assert.equal(khums("makarem", [kept]).khums, 0);
  assert.equal(khums(id, [{ value: 1000, src: "income", use: "lent", cat: "rentdep" }]).khums, 200); // 1939
  assert.equal(khums(id, [{ value: 1000, src: "exempt", ex: "blood", use: "save", cat: "bank" }]).khums, 200); // 1916
  assert.equal(khums(id, [{ value: 1000, src: "oldneed" }]).items[0].state, "clarify"); // 1961
  const g = (rented) => ctx(id).E.zakatItem({ kind: "sheep", count: 40, graze: rented, work: "no", year: "yes", owner: "yes" });
  assert.equal(g("wild").due, true); assert.equal(g("rented").due, false); // 2073
  const d = D(), cov = d.kaffarah({ kind: "covenant", n: 1, way: "feed" }); assert.equal(cov.units, 10); // 3161
  const old = d.fidya({ kind: "old", n: 10, hard: "cant" }); assert.equal(old.units, 10); assert.equal(old.status, "conditional"); // 1861
  const trip = d.fidya({ kind: "other", n: 3, passed: "yes" }); assert.equal(trip.units, 3); assert.equal(trip.makeUp, 0); // 1850
  assert.ok(d.vow({ kind: "vow", said: "god", self: "yes", merit: "yes", able: "later", what: "fast", days: 3 }).withheld);
  for (const x of [cov, old, trip, ...khums(id, [kept]).items]) assert.ok(!/[A-Za-z]{3}/.test(FA.t(x.why)), FA.t(x.why));
});

test("Sadiq al-Shirazi: work tools, mixed use, money owed and khul' from his own books", () => {
  const one = (a) => { const r = khums("sadiqshirazi", [{ value: 1000, src: "income", ...a }]); assert.ok(!/[A-Za-z]{3}/.test(FA.t(r.items[0].why)), FA.t(r.items[0].why)); return r; };
  assert.equal(one({ use: "work", cat: "tools", hard: "yes" }).khums, 200); // Jami 278, 287: needed or not
  assert.equal(one({ use: "mixed", mix: "living" }).khums, 0); assert.equal(one({ use: "mixed", mix: "tool" }).khums, 200); assert.equal(one({ use: "mixed", mix: "unsure" }).khums, 200); // Bayan 514; 1954
  assert.equal(one({ use: "lent", wage: "no" }).items[0].state, "later"); assert.equal(one({ use: "lent", wage: "yes" }).khums, 200); // Jami 268, 275
  assert.equal(one({ src: "exempt", ex: "khul", use: "save", cat: "bank" }).khums, 200); // Bayan 449
  assert.equal(M.coverage("sadiqshirazi").modules[0].status, "full");
});

test("Sadiq al-Shirazi: what the book adds on kaffarah and unjust gains", () => {
  const D = require("../public/kz/duties.js").make(ctx("sadiqshirazi").E, ctx("sadiqshirazi").R), day = { kind: "ramadan", n: 1, act: "main", knew: "knew", way: "feed" };
  assert.equal(D.kaffarah(day).units, 60); assert.equal(D.kaffarah({ ...day, forced: 1 }).units, 120); // 1825
  const mix = D.radd({ owner: "unknown", sure: "no", mixed: "yes", total: 100 }); assert.equal(mix.money, 20); // 1978
});

test("Alavi Borujerdi: what differs from the others", () => {
  const id = "alavi", D = require("../public/kz/duties.js").make(ctx(id).E, ctx(id).R), seen = [];
  const see = (r) => { seen.push(r); return r; }, item = (a) => see(khums(id, [a]).items[0]);
  assert.equal(khums(id, [{ ...bank, need: "yes" }]).khums, 0); // 1769: saved for a home or dowry that can't be had otherwise
  assert.equal(khums(id, [{ value: 1500, cost: 1000, src: "inherit", owed: "no", heir: "close", use: "invest", cat: "property" }]).khums, 0); // 1762
  assert.equal(item({ value: 1000, src: "exempt", ex: "blood", use: "save", cat: "bank" }).state, "unverified"); // his book says nothing
  const k = khums(id, [bank], { loss: 400 }); assert.equal(k.khums, 200); see(k.deductions[0]); // 1776
  const both = see(ctx(id).E.zakatItem({ kind: "wheat", kg: 1500, water: "both", owned: "yes" })); assert.ok(Math.abs(both.kg - 100) < 0.01); // 1866: one fifteenth
  assert.equal(ctx(id).E.zakatItem({ kind: "wheat", kg: 847, water: "natural", owned: "yes" }).due, false); // 1854
  const day = { kind: "ramadan", n: 1, act: "main", knew: "knew", way: "feed" };
  assert.equal(see(D.kaffarah(day)).units, 60); assert.equal(see(D.kaffarah({ ...day, act: "blood" })).units, 60); assert.ok(!see(D.kaffarah({ ...day, act: "other" })).units); // 1640
  assert.match(see(D.kaffarah({ ...day, knew: "doubt" })).why, /precaution/); // 1641
  assert.ok(!see(D.fidya({ kind: "old", n: 10, hard: "cant" })).units); assert.equal(see(D.fidya({ kind: "old", n: 10, hard: "hard" })).units, 10); // 1707-1708
  const trip = see(D.fidya({ kind: "other", n: 3, passed: "yes" })); assert.ok(!trip.units); assert.equal(trip.makeUp, 3); // 1685
  assert.equal(see(D.radd({ owner: "unknown", sure: "no", mixed: "yes", total: 100 })).money, 20); // 1804
  for (const r of seen) assert.ok(!/[A-Za-z]{3}/.test(FA.t(r.why)), FA.t(r.why));
});

test("Mohaqiq Kabuli: what his book says", () => {
  const id = "mohaqiq", D = require("../public/kz/duties.js").make(ctx(id).E, ctx(id).R), seen = [];
  const see = (r) => { seen.push(r); return r; }, item = (a) => see(khums(id, [{ value: 1000, src: "income", ...a }]).items[0]);
  assert.equal(khums(id, [bank]).khums, 200); // 1800
  assert.equal(item({ use: "work", cat: "business", hard: "yes" }).state, "exempt"); assert.equal(item({ use: "work", cat: "business", hard: "no" }).state, "liable"); // 3098
  assert.equal(item({ src: "exempt", ex: "mahr", use: "save", cat: "bank" }).state, "exempt"); assert.equal(item({ src: "exempt", ex: "khul", use: "save", cat: "bank" }).state, "exempt"); // 1802
  for (const a of [{ src: "exempt", ex: "blood", use: "save", cat: "bank" }, { use: "lent", collect: "yes" }, { use: "mixed", mix: "living" }]) assert.equal(item(a).state, "unverified"); // not in the book
  assert.equal(khums(id, [bank], { loss: 400 }).khums, 120); // 1832
  const z = (c) => see(ctx(id).E.zakatItem({ owned: "yes", ...c }));
  assert.ok(Math.abs(z({ kind: "wheat", kg: 1000, water: "both" }).kg - 75) < 0.01); assert.ok(Math.abs(z({ kind: "wheat", kg: 850, water: "natural", tax: 50 }).kg - 80) < 0.01); assert.equal(z({ kind: "wheat", kg: 840, water: "natural" }).due, false); // 1911, 1923, 1930
  const day = { kind: "ramadan", n: 1, act: "main", knew: "knew", way: "feed" };
  assert.equal(see(D.kaffarah(day)).units, 60); assert.equal(see(D.kaffarah({ ...day, act: "other" })).units, 60); assert.match(see(D.kaffarah({ ...day, act: "other" })).why, /precaution/); assert.equal(see(D.kaffarah({ ...day, forced: 1 })).units, 120); // 1706-1707, 1725
  assert.equal(see(D.kaffarah({ kind: "vow", n: 1, way: "feed" })).units, 10); assert.equal(see(D.kaffarah({ kind: "covenant", n: 1, way: "feed" })).units, 60); // 2816, 2832
  assert.equal(see(D.fidya({ kind: "old", n: 10, hard: "cant" })).units, 10); assert.ok(!see(D.fidya({ kind: "thirst", n: 10, hard: "cant" })).units); // 1772, 1774
  assert.equal(see(D.fidya({ kind: "delay", n: 3, passed: "yes", late: "new" })).units, 3); assert.ok(!see(D.fidya({ kind: "nurse", n: 3, harm: "yes", only: "no" })).units); // 1753, 1776
  assert.equal(see(D.radd({ owner: "unknown", sure: "no", mixed: "yes", total: 100 })).money, 20); // 1861
  for (const r of seen) assert.ok(!/[A-Za-z]{3}/.test(FA.t(r.why)), FA.t(r.why));
});

test("without his ruling on the halves only the whole amount is given", () => { const k = khums("shubairi", [bank]); assert.equal(k.khums, 200); assert.equal(k.imam, null); assert.equal(k.sadat, null); assert.equal(k.notes.length, 1); });

test("where a scholar's zakat or fitra wasn't found, nothing is calculated", () => {
  for (const id of ["javadi", "haeri", "khamenei"]) assert.ok(ctx(id).E.zakatItem(coin).withheld, id);
  assert.ok(ctx("haeri").E.fitra({ people: 1, poor: "no", food: "rice" }).withheld);
});

test("Javadi Amoli: what his book says", () => {
  const id = "javadi", D = require("../public/kz/duties.js").make(ctx(id).E, ctx(id).R), seen = [];
  const see = (r) => { seen.push(r); return r; }, item = (a) => see(khums(id, [{ value: 1000, src: "income", ...a }]).items[0]);
  const mahr = { src: "exempt", ex: "mahr", use: "save", cat: "bank" };
  assert.equal(item({ ...mahr }).state, "clarify"); assert.equal(item({ ...mahr, std: "ok" }).state, "exempt"); // 575
  const over = item({ ...mahr, std: "over", excess: 400 }); assert.equal(over.base, 400); assert.equal(over.status, "conditional"); assert.match(over.why, /precaution/);
  for (const ex of ["khul", "blood"]) assert.equal(item({ src: "exempt", ex, use: "save", cat: "bank" }).state, "unverified"); // not in the book
  assert.equal(item({ use: "mixed", mix: "living" }).state, "unverified");
  assert.equal(khums(id, [{ ...bank, need: "yes" }]).khums, 0); // pp. 292-293: saved for a home or dowry
  assert.equal(khums(id, [{ value: 1500, cost: 1000, src: "inherit", owed: "no", heir: "close", use: "invest", cat: "property" }]).khums, 100); // 586: only the rise
  assert.equal(item({ src: "gift", big: "no", use: "save", cat: "bank" }).state, "exempt"); // 633
  assert.equal(item({ use: "lent" }).state, "later"); assert.equal(item({ use: "lent", cat: "rentdep", need: "yes" }).state, "exempt"); // pp. 291, 295
  assert.equal(khums(id, [bank], { loss: 400 }).khums, 120); // 623
  assert.equal(see(D.radd({ owner: "unknown", sure: "no", mixed: "yes", total: 100 })).money, 20); // 534
  assert.match(see(D.radd({ owner: "few", sure: "yes", amt: 100 })).why, /Divide/); // 538
  assert.match(see(D.radd({ owner: "known", reach: "yes", sure: "no", amt: 100 })).why, /Agree/); // 536
  assert.equal(see(D.radd({ owner: "unknown", sure: "yes", thing: "no", amt: 100, hope: "no" })).status, "consult"); // 661: needs permission
  for (const r of seen) for (const x of [r.why, ...(r.needs || [])]) assert.ok(!/[A-Za-z]{3}/.test(FA.t(x)), FA.t(x));
});

test("al-Fayyad: what his Persian book adds", () => {
  const id = "fayyad", D = require("../public/kz/duties.js").make(ctx(id).E, ctx(id).R), seen = [];
  const see = (r) => { seen.push(r); return r; }, item = (a) => see(khums(id, [{ value: 1000, src: "income", ...a }]).items[0]);
  assert.equal(item({ use: "lent", collect: "yes" }).state, "liable"); assert.equal(item({ use: "lent", collect: "no" }).state, "later"); // 1277
  assert.equal(khums(id, [{ value: 1000, src: "loan", use: "invest", cat: "property", loan: 1000, repaid: 400 }]).khums, 80); // 1256
  const day = { kind: "ramadan", n: 1, act: "main", knew: "knew", way: "feed" };
  for (const more of [{}, { act: "other" }, { act: "blood" }, { knew: "doubt" }, { forced: 1 }]) assert.equal(see(D.kaffarah({ ...day, ...more })).units, 60); // pp. 250-251, 1035
  assert.equal(D.kaffarah({ ...day, act: "other" }).status, D.kaffarah(day).status); assert.ok(!see(D.kaffarah({ ...day, knew: "sure" })).units);
  assert.match(see(D.kaffarah({ ...day, haram: "yes" })).why, /recommended/); // 1034
  assert.equal(see(D.kaffarah({ kind: "vow", n: 1, way: "feed" })).units, 10); assert.equal(see(D.kaffarah({ kind: "covenant", n: 1, way: "feed" })).units, 60); assert.equal(see(D.kaffarah({ kind: "oath", n: 1, way: "none", three: "yes" })).units, 3); // 2825
  const trip = see(D.fidya({ kind: "other", n: 3, passed: "yes" })); assert.ok(!trip.units); assert.equal(trip.makeUp, 3); // 1077
  assert.equal(see(D.fidya({ kind: "delay", n: 3, passed: "yes", late: "new" })).units, 3); // 1078
  assert.ok(!see(D.fidya({ kind: "old", n: 3, hard: "cant" })).units); assert.ok(!see(D.fidya({ kind: "nurse", n: 3, harm: "yes", only: "no" })).units); assert.equal(see(D.fidya({ kind: "preg", n: 3, harm: "yes", near: "yes" })).units, 3); // p. 258, 1066
  assert.equal(see(D.radd({ owner: "unknown", sure: "no", mixed: "yes", total: 100 })).money, 20); // 1229
  const gave = see(D.radd({ owner: "unknown", sure: "yes", thing: "no", amt: 100, hope: "no" })); assert.equal(gave.money, 100); assert.ok(!gave.hold); // 1229: permission is only recommended
  assert.equal(see(D.vow({ kind: "vow", said: "god", self: "yes", merit: "yes", able: "later", what: "fast", days: 3 })).units, 3); // 2833
  for (const r of seen) for (const x of [r.why, ...(r.needs || [])]) assert.ok(!/[A-Za-z]{3}/.test(FA.t(x)), FA.t(x));
});

test("Vaezzadeh Behsudi: what his book says", () => {
  const id = "behsudi", D = require("../public/kz/duties.js").make(ctx(id).E, ctx(id).R), seen = [];
  const see = (r) => { seen.push(r); return r; }, item = (a) => see(khums(id, [{ value: 1000, src: "income", ...a }]).items[0]);
  const all = khums(id, [bank]); assert.equal(all.khums, 200); assert.equal(all.imam, null); assert.deepEqual(all.notes, []); // 2635: not two equal halves
  const mahr = { src: "exempt", ex: "mahr", use: "save", cat: "bank" }; assert.equal(item({ ...mahr, std: "ok" }).state, "exempt"); assert.equal(item({ ...mahr, std: "over", excess: 400 }).base, 400); // 2544
  assert.equal(item({ src: "exempt", ex: "khul", use: "save", cat: "bank" }).state, "liable"); assert.equal(item({ src: "exempt", ex: "blood", use: "save", cat: "bank" }).state, "unverified");
  const kept = { value: 1500, cost: 1000, use: "invest", cat: "property" };
  const rise = item({ ...kept, src: "paid" }); assert.equal(rise.base, 500); assert.equal(rise.status, "conditional"); assert.match(rise.why, /precaution/); // 2565
  assert.equal(item({ ...kept, src: "inherit", owed: "no", heir: "close" }).state, "exempt"); // 2567-2568
  assert.equal(khums(id, [bank], { loss: 400 }).khums, 120); assert.equal(item({ use: "mixed", mix: "living" }).state, "unverified");
  const z = (c) => see(ctx(id).E.zakatItem({ year: "yes", owner: "yes", owned: "yes", ...c }));
  const out = z({ ...coin, money: "no" }); assert.equal(out.due, true); assert.equal(ctx("mohaqiq").E.zakatItem({ ...coin, money: "no" }).due, false); // 2199, 2202-2203
  assert.match(z({ ...coin, worn: "yes" }).why, /precaution/); assert.match(z({ ...coin, grams: 50 }).why, /silver/); // 2205, 2204
  assert.match(z({ kind: "barley", kg: 600, water: "natural" }).why, /count together/); assert.ok(!/together/.test(z({ kind: "dates", kg: 600, water: "natural" }).why)); // 2225
  const sheep = (count, graze = "wild") => z({ kind: "sheep", count, graze, work: "no" });
  assert.equal(sheep(120).give, "1 sheep or goat"); assert.equal(sheep(121).withheld, true); assert.equal(sheep(300).withheld, true); assert.equal(sheep(301).give, "4 sheep or goats"); // 2142-2146
  assert.equal(sheep(50, "rented").due, false); assert.equal(sheep(50, "rented").status, "confirmed"); // 2170, 2184
  const f = see(ctx(id).E.fitra({ people: 2, guests: 1, late: 1, poor: "no", food: "wheat" })); assert.equal(f.kg, 9); assert.match(f.why, /invited/); // 2412-2414
  const day = { kind: "ramadan", n: 1, act: "main", knew: "knew", way: "feed", each: 2 };
  const fed = see(D.kaffarah(day)); assert.equal(fed.units, 60); assert.equal(fed.kg, 0); assert.equal(fed.money, 120); assert.equal(see(D.kaffarah({ ...day, way: "clothe" })).units, 60); // 2062-2068
  assert.equal(see(D.kaffarah({ ...day, forced: 1 })).units, 120); assert.match(see(D.kaffarah({ ...day, haram: "yes" })).why, /all of the choices/); assert.ok(!D.kaffarah({ ...day, way: "fast" }).units); // 2102, 2067
  for (const knew of ["doubt", "sure"]) assert.ok(D.kaffarah({ ...day, knew }).gap); // not in the book
  for (const kind of ["vow", "covenant", "oath"]) { assert.equal(see(D.kaffarah({ kind, n: 1, way: "feed" })).units, 10); const three = see(D.kaffarah({ kind, n: 1, way: "none", three: "yes" })); assert.equal(three.units, 3); assert.equal(/free choice/.test(three.why), kind !== "oath"); } // 2070, 3911
  assert.equal(see(D.fidya({ kind: "delay", n: 3, passed: "yes", late: "could" })).units, 3); // 2096
  assert.equal(see(D.radd({ owner: "unknown", sure: "no", mixed: "yes", total: 100 })).money, 20); assert.equal(see(D.radd({ owner: "unknown", sure: "yes", thing: "no", amt: 100, hope: "no" })).status, "consult"); // 2532, 2536
  const gone = see(D.vow({ kind: "vow", said: "god", self: "yes", merit: "yes", able: "later", what: "fast", days: 3 })); assert.equal(gone.valid, "no"); assert.ok(!gone.units); // 3854
  for (const r of seen) for (const x of [r.why, ...(r.needs || [])]) assert.ok(!/[A-Za-z]{3}/.test(FA.t(x)), FA.t(x));
});

test("save the table", { skip: !process.env.REPORT }, () => writeFileSync(process.env.REPORT, JSON.stringify(log)));
