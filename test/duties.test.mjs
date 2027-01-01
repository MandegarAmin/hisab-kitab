// Kaffarah, fidya, radd al-mazalim, vows, charity, the overview, prices and rule changes.
// Each case states its input, the expected result and the ruling ids it relies on.
import test from "node:test";
import assert from "node:assert/strict";
import D from "../public/kz/duties.js";
import E from "../public/kz/engine.js";
import P from "../public/kz/prices.js";
import R from "../public/kz/rules.js";
const has = (r, ...ids) => ids.forEach((id) => { assert.ok(R.get(id), id); assert.ok(r.rules.includes(id), `expected ${id} in ${r.rules}`); });
const ram = (x) => D.kaffarah({ kind: "ramadan", n: 1, act: "main", knew: "knew", way: "feed", ...x });

test("kaffarah: a Ramadan fast is 60 people x 0.75 kg for each day, or two months", () => {
  const r = ram({ n: 2, price: 1.5 }); // 2 x 60 x 0.75 = 90 kg x 1.5
  assert.deepEqual([r.units, r.unit, r.kg, r.money, r.status], [120, "people", 90, 135, "confirmed"]); has(r, "KF-RAMADAN", "KF-FOOD", "KF-MONEY");
  const f = ram({ way: "fast" }); assert.deepEqual([f.units, f.unit, f.money], [60, "days", null]);
});
test("kaffarah: who doesn't owe it, and what is only a precaution", () => {
  for (const x of [{ act: "excuse" }, { act: "other" }, { knew: "sure" }]) { const r = ram(x); assert.equal(r.due, false); has(r, "KF-FAST"); }
  for (const x of [{ act: "blood" }, { knew: "doubt" }]) { const r = ram(x); assert.equal(r.status, "conditional"); assert.match(r.why, /obligatory precaution/); }
  const s = ram({ n: 3, forced: 1 }); assert.equal(s.units, 240); assert.equal(s.status, "conditional"); has(s, "KF-ONEDAY");
  assert.match(ram({ haram: "yes" }).why, /recommended precaution/); assert.equal(ram({ haram: "yes" }).units, 60);
});
test("kaffarah: the order for oaths, vows and make-up fasts", () => {
  for (const kind of ["oath", "vow"]) {
    assert.deepEqual([D.kaffarah({ kind, n: 1, way: "feed" }).units, D.kaffarah({ kind, n: 2, way: "clothe", each: 20 }).money], [10, 400]);
    assert.match(D.kaffarah({ kind, n: 1, way: "feed" }).why, /wheat/);
    assert.ok(D.kaffarah({ kind, n: 1, way: "fast" }).needs.length, "fasting isn't a free choice");
    assert.deepEqual([D.kaffarah({ kind, n: 2, way: "none", three: "yes" }).units, D.kaffarah({ kind, n: 1, way: "none", three: "no" }).status], [6, "consult"]);
  }
  const q = D.kaffarah({ kind: "qada", n: 1, way: "feed" }); assert.equal(q.units, 10); has(q, "KF-LATEQADA");
  const c = D.kaffarah({ kind: "covenant", n: 1, way: "none", eighteen: "yes" }); assert.equal(c.units, 18); has(c, "KF-COVENANT", "KF-UNABLE");
  assert.equal(D.kaffarah({ kind: "disavow", n: 1, way: "feed" }).units, 10);
  const g = D.kaffarah({ kind: "grave" }); assert.equal(g.status, "consult"); assert.equal(g.money, null);
  assert.equal(ram({ way: "none" }).status, "consult");
});
test("fidya: 0.75 kg a day, once, and who owes nothing", () => {
  const o = D.fidya({ kind: "old", n: 30, hard: "hard", price: 2 }); // 30 x 0.75 x 2
  assert.deepEqual([o.units, o.kg, o.money, o.makeUp], [30, 22.5, 45, 0]); has(o, "FD-OLD", "FD-FOOD");
  assert.equal(D.fidya({ kind: "old", n: 30, hard: "cant" }).due, false);
  const p = D.fidya({ kind: "preg", n: 10, harm: "yes", near: "yes" }); assert.deepEqual([p.units, p.makeUp], [10, 10]); assert.equal(D.fidya({ kind: "preg", n: 10, harm: "yes", near: "no" }).due, false);
  assert.equal(D.fidya({ kind: "nurse", n: 5, harm: "yes", only: "yes" }).due, true); assert.equal(D.fidya({ kind: "nurse", n: 5, harm: "yes", only: "no" }).status, "consult");
  const i = D.fidya({ kind: "ill", n: 30, passed: "yes" }); assert.deepEqual([i.status, i.makeUp], ["confirmed", 0]); assert.equal(D.fidya({ kind: "ill", n: 30, passed: "no" }).due, false);
  assert.equal(D.fidya({ kind: "other", n: 3, passed: "yes" }).status, "conditional");
  for (const [late, st] of [["left", "confirmed"], ["new", "conditional"], ["noexcuse", "conditional"]]) { const r = D.fidya({ kind: "delay", n: 4, passed: "yes", late }); assert.deepEqual([r.units, r.status, r.makeUp], [4, st, 4]); has(r, "FD-DELAY", "FD-ONCE"); }
  assert.equal(D.fidya({ kind: "delay", n: 4, passed: "yes", late: "unaware" }).due, false);
});
test("radd al-mazalim: back to the owner first; charity only with permission and no hope", () => {
  const k = D.radd({ owner: "known", reach: "yes", sure: "yes", amt: 500 }); assert.deepEqual([k.money, k.to, !!k.hold], [500, "owner", false]);
  const u = { owner: "unknown", sure: "yes", amt: 300 };
  assert.equal(D.radd({ ...u, hope: "yes" }).hold, true);
  const n = D.radd({ ...u, hope: "no" }); assert.deepEqual([n.hold, n.status], [true, "consult"]); has(n, "RM-UNKNOWN", "RM-WHO");
  const g = D.radd({ ...u, hope: "no", perm: "yes" }); assert.deepEqual([g.money, g.to, !!g.hold, g.status], [300, "poor", false, "conditional"]);
  const m = D.radd({ owner: "unknown", sure: "no", mixed: "yes", total: 1000 }); assert.equal(m.money, 200); has(m, "RM-MIXED");
  const x = D.radd({ owner: "unknown", sure: "no", mixed: "no" }); assert.deepEqual([x.money, x.status], [null, "consult"]);
  assert.equal(D.radd({ owner: "few", amt: 10 }).status, "consult");
  has(D.radd({ owner: "known", reach: "no", sure: "yes", amt: 1, hope: "no" }), "RM-ABSENT");
});
test("vows: validity first, then what is owed", () => {
  const v = (x) => D.vow({ kind: "vow", said: "god", self: "yes", merit: "yes", able: "yes", what: "money", amt: 100, ...x });
  assert.deepEqual([v().valid, v().money, v().status], ["yes", 100, "confirmed"]); has(v(), "ND-FORM", "ND-FULFIL", "ND-MONEY");
  for (const x of [{ said: "heart" }, { said: "noname" }, { self: "no" }, { merit: "no" }, { able: "no" }, { consent: "forbid" }, { consent: "rights" }]) { const r = v(x); assert.deepEqual([r.valid, r.due], ["no", false], JSON.stringify(x)); assert.ok(R.get(r.rules[0])); }
  assert.equal(v({ consent: "own" }).status, "consult"); assert.equal(v({ said: "oh" }).status, "conditional");
  assert.equal(v({ cond: "wait" }).due, false);
  assert.equal(v({ state: "broke" }).breach, "vow"); assert.equal(v({ state: "broke" }).due, false);
  const f = v({ what: "fast", days: 3, able: "later", price: 2 }); assert.deepEqual([f.units, f.money, f.status], [3, 4.5, "conditional"]); has(f, "ND-ABLE");
  has(v({ sure: "no" }), "ND-DOUBT"); assert.equal(D.vow({ kind: "covenant", said: "god", self: "yes", merit: "yes", able: "yes", what: "other", consent: "rights" }).valid, "ask");
});
test("charity: monthly and yearly totals", () => {
  const c = D.charity([{ date: "2026-01-05", amt: 10 }, { date: "2026-01-20", amt: 0.5 }, { date: "2026-12-01", amt: 7 }, { date: "2025-03-01", amt: 3 }], 2026);
  assert.deepEqual([c.months[0], c.months[11], c.total, c.years], [10.5, 7, 17.5, [{ year: "2026", total: 17.5 }, { year: "2025", total: 3 }]]);
});
test("progress: part payments by count or money, cancelled ones ignored", () => {
  const k = D.kaffarah({ kind: "oath", n: 1, way: "feed", price: 2 }); // 7.5 kg x 2 = 15
  const p = D.progress(k, [{ id: "a", n: 4, amt: 6 }, { id: "b", n: 2, amt: 3 }, { id: "c", voids: "b" }]);
  assert.deepEqual([p.unitsLeft, p.moneyLeft, p.paid, p.done], [6, 9, 6, false]);
  assert.equal(D.progress(k, [{ id: "a", full: true }]).done, true);
  const r = D.progress({ due: true, money: 100, units: 0 }, [{ id: "a", amt: 30 }]); assert.deepEqual([r.moneyLeft, r.done], [70, false]);
});
test("overview: adds what is owed, and never the charity", () => {
  assert.deepEqual(D.overview([{ law: "due", now: 10.1, paid: 1 }, { law: "due", now: 0.2, later: 5, unpriced: 1 }, { law: "gift", now: 99, paid: 99 }]), { now: 10.3, later: 5, paid: 1, unpriced: 1 });
});

const NOW = "2027-01-01T12:00:00.000Z";
const io = (map) => { const asked = []; return { asked, now: () => NOW, fetch: async (u) => { asked.push(u); const k = Object.keys(map).find((x) => u.includes(x)); return k && map[k] ? { ok: true, json: async () => map[k] } : { ok: false, status: 503 }; } }; };
const FX = { result: "success", base_code: "USD", time_last_update_unix: 1798761600, rates: { USD: 1, EUR: 0.8, AFN: 70 } };
test("live prices: metal per gram in the main currency, with the original figure kept", async () => {
  const r = await P.latest({ cur: "EUR", gold: 1, crypto: ["BTC"] }, io({ "XAU": { price: 3110.34768, updatedAt: "2027-01-01T11:59:00Z" }, "latest/USD": FX, "BTC-USD": { data: { amount: "100000", currency: "USD" } } }));
  assert.deepEqual(r.failed, []); const [g, b] = r.records; // 3110.34768 / 31.1034768 = 100 USD x 0.8
  assert.deepEqual([g.price, g.cur, g.unit, g.q, g.auto, g.at, g.orig.price, g.orig.rate], [80, "EUR", "g", "live", true, "2027-01-01T11:59:00.000Z", 3110.34768, 0.8]); assert.equal(b.price, 80000);
});
test("live prices: one source failing leaves the rest, and nothing is made up", async () => {
  const r = await P.latest({ cur: "USD", gold: 1, silver: 1, fx: ["EUR"] }, io({ "XAU": { price: 0 }, "XAG": { price: 31.1034768 } }));
  assert.deepEqual([r.records.map((x) => [x.kind, x.price]), r.failed.map((x) => x.what)], [[["silver", 1]], ["gold", "EUR"]]);
  const h = await P.latest({ cur: "IRR", gold: 1, fx: ["USD"] }, io({ "XAU": { price: 1 }, "latest": FX })); assert.deepEqual([h.records, h.failed.every((x) => x.hand)], [[], true]);
});
test("live prices: requests carry codes only", async () => {
  const i = io({ "latest/USD": FX, "XAU": { price: 1 } }); await P.latest({ cur: "EUR", gold: 1, name: "secret", amt: 5 }, i);
  i.asked.forEach((u) => assert.match(u, /^https:\/\/(api\.gold-api\.com\/price\/XAU|open\.er-api\.com\/v6\/latest\/USD)$/));
});
test("past prices keep the date the source really has", async () => {
  const r = await P.past("fx", "usd", "EUR", "2026-01-04", io({ "2026-01-04": { date: "2026-01-02", rates: { EUR: 0.9 } } })); assert.deepEqual([r.price, r.at.slice(0, 10), r.past], [0.9, "2026-01-02", true]);
});
test("price records: history, one automatic price a day, and estimates stay estimates", () => {
  let n = 0; const id = () => "i" + ++n, g = (at, price, more) => ({ kind: "gold", price, at, auto: true, q: "live", ...more });
  let l = P.merge([], [g("2026-12-31T10:00:00Z", 1)], id); l = P.merge(l, [g("2026-12-31T15:00:00Z", 2)], id); l = P.merge(l, [g("2027-01-01T10:00:00Z", 3)], id);
  assert.deepEqual(P.groups(l).map((x) => x.all.map((v) => v.price)), [[3, 2]]);
  assert.match(P.check({ kind: "property", name: "Flat", price: 5, q: "seen", at: NOW }, NOW), /source/); assert.match(P.check({ kind: "gold", price: 5, q: "live", at: NOW }, NOW), /where/); assert.equal(P.check({ kind: "property", name: "Flat", price: 5, q: "est", at: NOW }, NOW), "");
  const own = { id: "a", name: "Flat", src: "income", use: "invest", value: 100 };
  assert.equal(E.assessAsset(own, { job: "work" }).status, "confirmed"); assert.equal(E.assessAsset({ ...own, val: { q: "est" } }, { job: "work" }).status, "conditional");
});
test("the ruling decides which value counts", () => {
  const b = (a) => P.basis(a).key;
  assert.equal(b({ src: "income", use: "save" }), "date"); assert.equal(b({ src: "paid", use: "trade" }), "rise"); assert.equal(b({ src: "paid", use: "invest" }), "sale"); assert.equal(b({ src: "oldcash", use: "invest", how: "account" }), "paid"); assert.equal(b({ src: "loan", use: "invest" }), "share"); assert.equal(b({ src: "income", use: "personal", used: "yes", std: "ok" }), "none");
  for (const x of Object.values(R.BASIS)) x[2].forEach((i) => assert.ok(R.get(i), i));
});
test("a changed ruling finds the saved figures that used it", () => {
  const log = [{ v: "2027-06-01", ids: ["KH-DEBT"], kind: "ruling", text: "x" }, { v: "2027-06-01", ids: ["KH-LIVING"], kind: "text", text: "y" }, ...R.HISTORY];
  assert.equal(R.affected("2026-12-22", ["KH-DEBT"], log).length, 1); assert.equal(R.affected("2026-12-22", ["KH-LIVING"], log).length, 0); assert.equal(R.affected("2027-06-01", ["KH-DEBT"], log).length, 0);
  assert.equal(R.affected("2026-12-22", R.LIST.map((r) => r.id)).length, 0, "nothing saved so far is out of date");
  for (const h of R.HISTORY) h.ids.forEach((i) => assert.ok(R.get(i), i));
});
test("numbers live in the rules data: every kaffarah names real rulings", () => {
  for (const d of Object.values(R.DUTIES.kaf)) d.rules.forEach((i) => assert.ok(R.get(i), i));
});
