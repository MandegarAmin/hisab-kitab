// More than one Marja: nothing is worked out with a ruling that isn't the selected one's own.
// "test-a" and "test-b" are NOT real scholars, and their numbers are made up to differ. They exist only here.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const M = require("../public/kz/marja.js"), R = require("../public/kz/rules.js"), E = require("../public/kz/engine.js"), D = require("../public/kz/duties.js"), FA = require("../public/kz/fa.js"), AR = require("../public/kz/ar.js");

const person = (id, more) => ({ id, status: "living", name_en: `SYNTHETIC ${id}`, source_url: "https://example.org/", verified_on: "2027-01-01", ...more });
const row = (marja, rule, params = {}, more) => ({ marja, rule, version: 1, state: "published", cls: "fatwa", ruling_no: "1", url: "https://example.org/r", source_title: "SYNTHETIC TEST DATA", summary_en: `SYNTHETIC ${rule} ${marja}`, params, method: "std", reviewed_at: "2027-01-01T00:00:00Z", published_at: "2027-01-01T00:00:00Z", verified_on: "2027-01-01", ...more });
const KH = ["KH-LIVING", "KH-SPLIT", "KH-BANK"];
const A = [row("test-a", "KH-INCOME", { "khums.part": 4 }), ...KH.map((t) => row("test-a", t)), row("test-a", "FT-WHO"), row("test-a", "FT-FOOD", { fitraKg: 5 }), row("test-a", "FT-GUEST"), row("test-a", "FT-TIME"),
  row("test-a", "KF-VOW", { "kaf.vow.feed": 7, "kaf.vow.fast": 60, "kaf.vow.free": 1 }), row("test-a", "ND-FULFIL"), ...["KF-MONEY", "KF-WHO"].map((t) => row("test-a", t)), row("test-a", "KF-FOOD", { mudd: 2 })];
const load = (rulings, maraji = [person("test-a"), person("test-b")]) => M.setRemote({ maraji, rulings });
const year = (o) => ({ assets: [{ id: "1", value: 1000, src: "income", use: "save", cat: "bank" }], job: "work", start: "2026-01-01", ...o });
const ctx = (id, refer = []) => M.context(() => ({ marja: id ? { id } : {}, refer }));
test.beforeEach(() => M.setRemote({}));

test("the directory: alphabetical, sourced, with spellings in three scripts and no ranking", () => {
  const l = M.dir(); assert.equal(new Set(l.map((m) => m.id)).size, l.length);
  for (const m of l) { assert.ok(["living", "deceased", "unverified"].includes(m.status)); assert.match(m.fa, /[آ-ی]/); assert.match(m.ar, /[ء-ي]/); assert.ok(m.src.length && /^https:/.test(m.src[0][1]), m.id); assert.match(m.checked, /^\d{4}-/); for (const k of ["rank", "followers", "score"]) assert.ok(!(k in m)); }
  for (const q of ["Sistani", "seestani", "سیستانی", "السيستاني"]) assert.deepEqual(M.search(q).map((m) => m.id), ["sistani"], q);
  assert.deepEqual(M.search("fayadh").map((m) => m.id), ["fayyad"]); assert.equal(M.search("nobody").length, 0);
  assert.ok(M.dir().every(M.canChoose)); load([], [person("test-a", { status: "unverified" }), person("test-b", { available: false })]); assert.ok(M.canChoose(M.find("test-a"))); assert.ok(!M.canChoose(M.find("test-b")));
  for (const id of ["khamenei", "fayyad", "shubairi", "vahid"]) assert.equal(M.find(id).status, "deceased");
});

test("with no Marja chosen nothing is worked out", () => {
  const C = ctx("");
  for (const r of [C.E.khumsFromAssets(year()), C.E.khumsEstimate({ income: 1000, living: 100 }), C.E.fitra({ people: 2, poor: "no", food: "rice" }), C.D.fidya({ kind: "old", n: 3, hard: "hard" }), C.D.kaffarah({ kind: "ramadan", n: 1, act: "main", knew: "knew", way: "feed" })]) { assert.equal(r.status, "unverified"); assert.ok(r.withheld); assert.match(r.why, /^Choose your Marja/); }
  assert.equal(M.coverage("").calc, false);
});

test("al-Sistani's results are exactly what they were", () => {
  const C = ctx("sistani");
  assert.deepEqual(C.E.khumsFromAssets(year()), E.khumsFromAssets(year())); assert.equal(C.E.khumsFromAssets(year()).khums, 200);
  for (const i of [{ kind: "wheat", kg: 840, water: "both", owned: "yes" }, { kind: "gold", grams: 90, coin: "yes", money: "yes", year: "yes", owner: "yes" }, { kind: "cow", count: 120, graze: "wild", work: "no", year: "yes", owner: "yes" }]) assert.deepEqual(C.E.zakatItem(i), E.zakatItem(i));
  for (const kind of Object.keys(R.DUTIES.kaf)) for (const way of ["feed", "fast", "clothe", "none"]) { const i = { kind, n: 2, way, act: "main", knew: "knew" }; assert.deepEqual(C.D.kaffarah(i), D.kaffarah(i)); }
});

test("every built-in ruling is complete, has its scholar's own source and is never al-Sistani's under another name", () => {
  const seen = new Set();
  for (const d of M.RULES) {
    const id = `${d.marja} ${d.rule}`; assert.equal(M.checkRule(d), "", id); assert.ok(!seen.has(id), id); seen.add(id); assert.ok(M.find(d.marja), id); assert.notEqual(d.marja, "sistani");
    assert.match(d.plainFa, /[آ-ی]/, id); assert.ok(d.method && d.kind && d.checked && d.lang, id); assert.ok(!/sistani/.test(d.url), id); assert.notEqual(d.plain, R.get(d.rule)?.plain, id);
  }
});

test("coverage is honest: nothing is called available while a main ruling is missing", () => {
  for (const m of M.dir()) for (const x of M.coverage(m.id).modules) { assert.ok(M.COVER[x.status]); if (x.status === "full") { assert.deepEqual(x.gaps, [], m.id); assert.deepEqual(x.open, [], m.id); } assert.equal(M.context(() => ({ marja: { id: m.id } })).module(x.id), x.calc); if (!x.calc && !x.record) assert.ok(["research", "none"].includes(x.status)); }
  const s = (id) => M.coverage(id).status; assert.equal(s("sistani"), "full"); assert.equal(s("makarem"), "part"); assert.equal(s("mohaqiq"), "part");
});

test("a synthetic Marja uses his own numbers", () => {
  load(A); const C = ctx("test-a"), k = C.E.khumsFromAssets(year());
  assert.equal(k.khums, 250); assert.match(k.formula, /1\/4$/);
  assert.equal(C.E.fitra({ people: 2, poor: "no", food: "rice", price: 3 }).money, 30);
  const v = C.D.kaffarah({ kind: "vow", n: 1, way: "feed", price: 1 }); assert.equal(v.units, 7); assert.equal(v.kg, 14);
  assert.equal(ctx("sistani").D.kaffarah({ kind: "vow", n: 1, way: "feed" }).units, 10);
});

test("an item without a ruling stays out of the total, which then says it isn't complete", () => {
  const two = year({ assets: [{ id: "1", value: 1000, src: "income", use: "save", cat: "bank" }, { id: "2", value: 50, src: "gift", use: "save", cat: "bank" }] });
  load(A); const k = ctx("test-a").E.khumsFromAssets(two); assert.ok(!k.withheld); assert.equal(k.khums, 250); assert.equal(k.partial, 1); assert.deepEqual(k.gaps, ["KH-INCIDENTAL"]); assert.notEqual(k.status, "confirmed"); assert.equal(k.items[1].state, "unverified");
  load(A.filter((r) => r.rule !== "KH-LIVING")); assert.ok(ctx("test-a").E.khumsFromAssets(two).withheld); // without the main rulings there is no total at all
});

test("other kaffarahs stay unverified when only one is published", () => {
  load(A); const C = ctx("test-a");
  for (const kind of ["ramadan", "oath", "covenant", "itikaf", "qada", "grave"]) assert.ok(C.D.kaffarah({ kind, n: 1, way: "feed", act: "main", knew: "knew" }).withheld, kind);
});

test("a ruling without a method, or without its numbers, is shown but never used", () => {
  load(A.map((r) => (r.rule === "KH-INCOME" ? { ...r, method: "" } : r))); let C = ctx("test-a");
  assert.ok(C.R.get("KH-INCOME")); assert.ok(C.E.khumsFromAssets(year()).withheld); assert.ok(!C.module("khums"));
  load(A.map((r) => (r.rule === "KH-INCOME" ? { ...r, params: {} } : r))); C = ctx("test-a"); assert.equal(C.R.get("KH-INCOME"), null);
});

test("draft and malformed rows from the database are ignored", () => {
  const bad = [{ state: "draft" }, { state: "approved" }, { url: "javascript:alert(1)" }, { params: { "khums.part": 0 } }, { params: { "khums.part": 5, "kaf.vow.feed": 3 } }, { params: { "__proto__.x": 1 } }, { method: "deduct" }, { cls: "?" }, { rule: "XX-NO" }];
  load(A.map((r) => ({ ...r, reviewed_at: null }))); assert.equal(ctx("test-a").E.khumsFromAssets(year()).khums, 250); // a sourced ruling needs no reviewer
  for (const b of bad) { load(A.map((r) => (r.rule === "KH-INCOME" ? { ...r, ...b } : r))); assert.ok(ctx("test-a").E.khumsFromAssets(year()).withheld, JSON.stringify(b)); }
});

test("switching back and forth leaves nothing behind", () => {
  load([...A, row("test-b", "KH-INCOME", { "khums.part": 10 }), ...KH.map((t) => row("test-b", t))]);
  const doc = { marja: { id: "test-a" } }, C = M.context(() => doc), k = () => C.E.khumsFromAssets(year()).khums;
  assert.equal(k(), 250); doc.marja.id = "test-b"; assert.equal(k(), 100); doc.marja.id = "sistani"; assert.equal(k(), 200); doc.marja.id = "test-a"; assert.equal(k(), 250);
  assert.equal(C.as("sistani", k), 200); assert.equal(k(), 250); assert.throws(() => C.as("test-b", () => { throw new Error("x"); })); assert.equal(C.id, "test-a");
});

test("a new version, a withdrawal and going back take effect at once", () => {
  load(A); const C = ctx("test-a"), k = () => C.E.khumsFromAssets(year()), v1 = C.R.VERSION;
  load(A.map((r) => (r.rule === "KH-INCOME" ? { ...r, version: 2, params: { "khums.part": 2 }, published_at: "2027-02-01T00:00:00Z" } : r))); assert.equal(k().khums, 500);
  assert.equal(C.R.affected(v1, ["KH-INCOME"]).length, 1); assert.equal(C.R.affected(v1, ["FT-FOOD"]).length, 0);
  load(A.map((r) => (r.rule === "KH-INCOME" ? { ...r, state: "disabled", published_at: "2027-02-02T00:00:00Z" } : r))); assert.ok(k().withheld); assert.equal(C.R.affected(v1, ["KH-INCOME"]).length, 1);
  load(A); assert.equal(k().khums, 250);
});

test("a built-in ruling can be withdrawn too", () => {
  load([row("sistani", "KH-INCOME", {}, { state: "disabled" })]); assert.ok(ctx("sistani").E.khumsFromAssets(year()).withheld); assert.ok(!E.khumsFromAssets(year()).withheld);
});

test("al-Sistani's summaries, once reviewed and published, give the same results and full coverage", () => {
  const b = M.builtin("sistani", FA, AR); assert.equal(b.length, R.LIST.length);
  load(b.map((x) => ({ ...x, version: 1, state: "published", reviewed_at: "2027-01-02T00:00:00Z", published_at: "2027-01-02T00:00:00Z" })));
  const C = ctx("sistani"); assert.equal(M.coverage("sistani").status, "full"); assert.equal(C.R.LIST.length, R.LIST.length);
  assert.equal(C.R.permits("KH-INCOME"), true); assert.deepEqual(C.E.khumsFromAssets(year()), E.khumsFromAssets(year()));
  for (const i of [{ kind: "wheat", kg: 840, water: "both", owned: "yes" }, { kind: "silver", grams: 900, coin: "yes", money: "yes", year: "yes", owner: "yes" }, { kind: "trade", value: 9e4, cost: 50, bought: "yes", intent: "yes", year: "yes", held: "yes", owner: "yes", gold: 80, silver: 1 }]) assert.deepEqual(C.E.zakatItem(i), E.zakatItem(i));
  for (const kind of Object.keys(R.DUTIES.kaf)) for (const way of ["feed", "fast", "clothe", "none"]) { const i = { kind, n: 2, way, act: "main", knew: "knew", three: "yes", eighteen: "yes" }; assert.deepEqual(C.D.kaffarah(i), D.kaffarah(i)); }
  const m = { owner: "unknown", sure: "no", mixed: "yes", total: 100 }; assert.deepEqual(C.D.radd(m), D.radd(m));
});

test("following someone else works only on an obligatory precaution, for that one point, and brings his own numbers", () => {
  const B = A.map((r) => ({ ...r, marja: "test-b", params: r.rule === "FT-FOOD" ? { fitraKg: 9 } : r.params })), rows = [...A.map((r) => (r.rule === "FT-FOOD" ? { ...r, cls: "wajib" } : r)), ...B];
  load(rows); const f = { people: 1, poor: "no", food: "rice" }, ref = (rule, to, off) => [{ rule, to, from: "test-a", off }];
  assert.equal(ctx("test-a").E.fitra(f).kg, 5);
  const r = ctx("test-a", ref("FT-FOOD", "test-b")).E.fitra(f); assert.equal(r.kg, 9); assert.deepEqual(r.via, [{ id: "FT-FOOD", to: "test-b" }]); assert.equal(r.status, "conditional"); assert.match(r.why, /another jurist/);
  assert.equal(ctx("test-a", ref("FT-FOOD", "sistani")).E.fitra(f).kg, 3); // al-Sistani's number comes along with his ruling
  assert.equal(ctx("test-a", ref("FT-FOOD", "test-b", "2027-01-03")).E.fitra(f).kg, 5); // ended
  assert.equal(ctx("test-a", ref("FT-FOOD", "hakim")).E.fitra(f).kg, 3.48); assert.equal(ctx("test-a", ref("FT-FOOD", "haeri")).E.fitra(f).kg, 5); // nothing found for him: not used
  assert.equal(ctx("test-a", ref("KH-INCOME", "test-b")).R.refs["KH-INCOME"], undefined); // a ruling, not a precaution
  assert.equal(ctx("test-b", ref("FT-FOOD", "sistani")).E.fitra(f).kg, 9); // belongs to the earlier Marja
});

test("finding a ruling never shows another scholar's", () => {
  load(A);
  for (const id of ["test-a", "sistani", "sobhani"]) for (const q of ["khums", "fitra", "synthetic", "income"]) for (const r of M.searchRulings(id, q)) assert.equal(r.marja || "sistani", id);
  assert.ok(M.searchRulings("sobhani", "inheritance").every((r) => r.marja === "sobhani")); assert.equal(M.searchRulings("hujjat", "inheritance").length, 0); assert.deepEqual(M.searchRulings("nobody", "khums"), []); assert.ok(M.searchRulings("sobhani", "نذر").length);
});

test("comparing says who has a sourced ruling", () => {
  const l = M.compare("KH-INHERIT"), s = Object.fromEntries(l.map((x) => [x.marja.id, x.state])); assert.equal(s.sistani, "sourced"); assert.equal(s.makarem, "sourced"); assert.equal(s.javadi, "sourced"); assert.equal(s.hujjat, "none");
});

test("the calculation method “costs taken off first” changes crops only for the one who has it", () => {
  load([row("test-a", "ZK-CROP-NISAB", { "crops.min": 800 }), row("test-a", "ZK-CROP-RATE", { "crops.natural": 0.1, "crops.pumped": 0.05, "crops.both": 0.075 }), row("test-a", "ZK-CROP-COST", {}, { method: "deduct" })]);
  const i = { kind: "wheat", kg: 1000, costs: 100, water: "natural", owned: "yes" }; assert.equal(ctx("test-a").E.zakatItem(i).kg, 90); assert.equal(ctx("test-a").E.zakatItem({ ...i, costs: 300 }).due, false); assert.equal(ctx("sistani").E.zakatItem(i).kg, 100);
});

test("new messages are in Persian too", () => {
  load(A); const isFa = (s) => assert.ok(!/[A-Za-z]{2}/.test(FA.t(s)), s);
  [E.UNVERIFIED, E.NOMARJA, ...Object.values(M.COVER), ...M.MODULES.map((m) => m.name)].forEach(isFa);
  isFa(ctx("test-a").D.kaffarah({ kind: "vow", n: 1, way: "none" }).why); Object.values(M.TOPICS).forEach((x) => assert.match(x.fa, /[آ-ی]/));
});

test("switching between real scholars changes only what they differ on, and leaves the person's entries alone", () => {
  const doc = { marja: { id: "sistani" }, refer: [] }, C = M.context(() => doc), y = year({ assets: [{ id: "1", value: 1000, src: "income", use: "save", cat: "bank", need: "no" }, { id: "2", value: 500, src: "gift", use: "save", cat: "bank", big: "yes" }] }), before = JSON.stringify(y), out = {};
  for (const id of ["sistani", "noori", "makarem", "khamenei", "sistani"]) { doc.marja.id = id; const k = C.E.khumsFromAssets(y).khums; if (id in out) assert.equal(k, out[id]); out[id] = k; }
  assert.deepEqual(out, { sistani: 300, noori: 200, makarem: 300, khamenei: 200 }); assert.equal(JSON.stringify(y), before);
});
