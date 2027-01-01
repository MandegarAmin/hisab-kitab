// More than one Marja: nothing is worked out with a ruling that isn't verified for the selected one.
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
  assert.ok(M.dir().filter((m) => m.status === "unverified").every((m) => !M.canChoose(m)));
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

test("a listed Marja with only drafts calculates nothing, and never borrows from al-Sistani", () => {
  for (const id of ["sobhani", "makarem", "javadi", "najafi", "khamenei"]) {
    const C = ctx(id), k = C.E.khumsFromAssets(year());
    assert.equal(k.khums, 0); assert.ok(k.withheld); assert.equal(k.why, "This ruling has not yet been verified for your selected Marja al-Taqlid. Please consult the official office of your Marja."); assert.equal(k.items[0].state, "unverified");
    assert.equal(C.R.LIST.length, 0); assert.ok(M.MODULES.every((m) => !C.module(m.id)));
  }
  assert.equal(M.coverage("sobhani").status, "wait"); assert.equal(M.coverage("makarem").status, "none"); assert.equal(M.coverage("sistani").status, "part");
});

test("every draft is complete, sourced from the scholar's own site and can't be published as it stands", () => {
  const host = { sobhani: "tohid.ir", najafi: "alnajafy.com", khamenei: "www.leader.ir" };
  for (const d of M.DRAFTS) { assert.equal(M.checkRule(d), "", d.rule); assert.equal(new URL(d.url).host, host[d.marja]); assert.match(d.plainFa, /[آ-ی]/); assert.ok(!d.method); }
});

test("a synthetic Marja uses his own numbers", () => {
  load(A); const C = ctx("test-a"), k = C.E.khumsFromAssets(year());
  assert.equal(k.khums, 250); assert.match(k.formula, /1\/4$/);
  assert.equal(C.E.fitra({ people: 2, poor: "no", food: "rice", price: 3 }).money, 30);
  const v = C.D.kaffarah({ kind: "vow", n: 1, way: "feed", price: 1 }); assert.equal(v.units, 7); assert.equal(v.kg, 14);
  assert.equal(ctx("sistani").D.kaffarah({ kind: "vow", n: 1, way: "feed" }).units, 10);
});

test("one unverified ruling withholds the whole khums total", () => {
  load(A); const C = ctx("test-a"), k = C.E.khumsFromAssets(year({ assets: [{ id: "1", value: 1000, src: "income", use: "save", cat: "bank" }, { id: "2", value: 50, src: "gift", use: "save", cat: "bank" }] }));
  assert.ok(k.withheld); assert.equal(k.khums, 0); assert.ok(k.missing.includes("KH-INCIDENTAL")); assert.equal(k.items[0].base, 1000);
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

test("unreviewed, draft and malformed rows from the database are ignored", () => {
  const bad = [{ reviewed_at: null }, { state: "draft" }, { state: "approved" }, { url: "javascript:alert(1)" }, { params: { "khums.part": 0 } }, { params: { "khums.part": 5, "kaf.vow.feed": 3 } }, { params: { "__proto__.x": 1 } }, { method: "deduct" }, { cls: "?" }, { rule: "XX-NO" }];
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
  assert.equal(ctx("test-a", ref("FT-FOOD", "sobhani")).E.fitra(f).kg, 5); // only a draft: not used
  assert.equal(ctx("test-a", ref("KH-INCOME", "test-b")).R.refs["KH-INCOME"], undefined); // a ruling, not a precaution
  assert.equal(ctx("test-b", ref("FT-FOOD", "sistani")).E.fitra(f).kg, 9); // belongs to the earlier Marja
});

test("finding a ruling never shows another scholar's", () => {
  load(A);
  for (const id of ["test-a", "sistani", "sobhani"]) for (const q of ["khums", "fitra", "synthetic", "income"]) for (const r of M.searchRulings(id, q, { drafts: true })) assert.equal(r.marja || "sistani", id);
  assert.equal(M.searchRulings("sobhani", "inheritance").length, 0); assert.ok(M.searchRulings("sobhani", "inheritance", { drafts: true }).every((r) => r.draft)); assert.deepEqual(M.searchRulings("nobody", "khums"), []); assert.ok(M.searchRulings("sobhani", "نذر", { drafts: true }).length);
});

test("comparing says how far each entry has been checked", () => {
  const l = M.compare("KH-INHERIT"), s = Object.fromEntries(l.map((x) => [x.marja.id, x.state])); assert.equal(s.sistani, "unchecked"); assert.equal(s.sobhani, "draft"); assert.equal(s.makarem, "none");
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
