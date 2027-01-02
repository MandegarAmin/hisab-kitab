import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const file = (f) => fs.readFileSync(new URL("../public/" + f, import.meta.url), "utf8");
const DATA = "mexp2027-v1:guest", DAY = 864e5;

// A tiny stand-in for the browser: storage only.
function load(store = {}, { user = null, search = "", hash = "" } = {}) {
  const ls = new Proxy(store, {
    get: (t, k) => k === "getItem" ? (x) => (x in t ? t[x] : null) : k === "setItem" ? (x, v) => { t[x] = String(v); } : k === "removeItem" ? (x) => { delete t[x]; } : t[k],
  });
  const went = [], made = [];
  const ctx = {
    localStorage: ls, console, URL, setInterval() {}, addEventListener() {},
    location: { search, hash, pathname: "/", replace: (u) => went.push(u) },
    history: { replaceState: (a, b, u) => { ctx.url = u; } },
    HISAB_CONFIG: { supabaseUrl: "https://abc.supabase.co", supabaseAnonKey: "k" },
    supabase: { createClient: () => { made.push(1); return { auth: { onAuthStateChange() {} } }; } },
  };
  if (user) store["sb-abc-auth-token"] = JSON.stringify({ user });
  ctx.window = ctx;
  vm.runInNewContext(file("hk-guest.js"), ctx);
  return { ctx, store, went, made, HG: ctx.HKGuest, cloud() { try { vm.runInNewContext(file("hk-cloud.js"), ctx); } catch (e) { if (!/Signed out/.test(e.message)) throw e; } } };
}
const plain = (x) => JSON.parse(JSON.stringify(x));

test("pressing Try opens the app with no database client", async () => {
  const p = load({}, { search: "?guest=1", hash: "#about" }); p.cloud();
  assert.equal(p.ctx.HK_GUEST, true);
  assert.equal(p.ctx.HK_SUPABASE, undefined);
  assert.equal(p.made.length, 0);
  assert.equal(p.went.length, 0);
  assert.equal(p.ctx.url, "/#about");
  assert.equal(await p.ctx.claude.use("db"), null);
  assert.ok(p.store[DATA]);
});

test("without pressing Try, a signed-out visitor goes to the sign-in page", () => {
  const p = load(); p.cloud();
  assert.deepEqual(p.went, ["login.html"]);
  assert.equal(p.ctx.HK_GUEST, undefined);
});

test("a link from a confirmation email is never swallowed by a running trial", () => {
  const first = load({}, { search: "?guest=1" }); first.cloud();
  for (const hash of ["#access_token=x&type=signup", "#error=access_denied&error_code=otp_expired"]) {
    const p = load({ ...first.store }, { hash }); p.cloud();
    assert.deepEqual(p.went, ["login.html" + hash]);
  }
});

test("an account always wins over the trial, also after signing out", () => {
  const p = load({}, { search: "?guest=1" }); p.cloud();
  const q = load(p.store, { user: { id: "u1", email: "a@b.co" }, search: "?guest=1" }); q.cloud();
  assert.equal(q.ctx.HK_GUEST, undefined);
  assert.equal(q.ctx.HK_UID, "u1");
  assert.ok(q.store[DATA], "entries wait for the offer");
  delete q.store["sb-abc-auth-token"];
  const r = load(q.store); r.cloud();
  assert.deepEqual(r.went, ["login.html"]);
});

test("entries are erased after 30 days without a visit", () => {
  const old = load({ "hk-guest": JSON.stringify({ active: true, at: Date.now() - 31 * DAY }), [DATA]: "{}", "hk-calc": "1", "hk-mode": "dark" });
  assert.deepEqual(Object.keys(old.store), ["hk-mode"]);
  const recent = load({ "hk-guest": JSON.stringify({ active: true, at: Date.now() - 29 * DAY }), [DATA]: "{}" });
  assert.equal(recent.store[DATA], "{}");
});

test("the examples have no future expenses and real calendar days, whatever the day", () => {
  const { HG } = load();
  for (const now of [new Date(2027, 0, 1), new Date(2027, 1, 28), new Date(2027, 2, 31), new Date(2028, 1, 29)]) {
    const S = HG.sample(now), key = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
    const months = Object.keys(S.months);
    assert.equal(months.length, 6);
    assert.equal(months.at(-1), key(now));
    const today = key(now) + "-" + String(now.getDate()).padStart(2, "0");
    for (const k of months) for (const t of S.months[k].tx) {
      assert.ok(t.date.startsWith(k) && t.date <= today, t.date + " on " + today);
      assert.ok(t.cat in S.settings.budgets, t.cat);
    }
  }
});

test("only the visitor's own entries are kept when the examples go", () => {
  const { HG } = load(), S = plain(HG.sample()), k = Object.keys(S.months).at(-1);
  assert.equal(HG.worthKeeping(S), false);
  S.months[k].tx.push({ id: "mine", cat: "Gas", date: k + "-01", desc: "Mine", amt: 5, goal: "ex-safety" });
  S.months[k].inc = 5000;
  S.settings.budgets.Gas = 77;
  S.goals.goals.push({ id: "g", name: "Bike", contrib: [] });
  S.khums = { assets: [{ id: "a" }], rates: [] };
  const o = plain(HG.ownOnly(S));
  assert.deepEqual(Object.keys(o.months), [k]);
  assert.deepEqual(o.months[k], { inc: 5000, oth: 0, tx: [{ id: "mine", cat: "Gas", date: k + "-01", desc: "Mine", amt: 5 }] });
  assert.deepEqual(Object.entries(o.settings.budgets).filter((x) => x[1]), [["Gas", 77]]);
  assert.deepEqual(o.goals.goals.map((g) => g.id), ["g"]);
  assert.deepEqual(o.goals.debts, []);
  assert.deepEqual(o.goals.nw, {});
  assert.equal(JSON.stringify(o).includes("ex-"), false);
  assert.equal(HG.worthKeeping(S), true);
  const allowed = /^(settings|goals|todo|khums|profile|m-[0-9]{4}-[0-9]{2})$/; // supabase/schema.sql
  const rows = plain(HG.rows(S, "u1"));
  assert.deepEqual(rows.map((r) => r.key).sort(), ["goals", "khums", "m-" + k, "settings", "todo"]);
  assert.ok(rows.every((r) => allowed.test(r.key) && r.user_id === "u1"));
});

test("an account with records is never offered the trial's entries", () => {
  const { HG } = load();
  assert.equal(HG.accountIsNew([]), true);
  assert.equal(HG.accountIsNew([{ key: "profile", data: {} }, { key: "settings", data: { budgets: { Gas: 0 } } }]), true);
  assert.equal(HG.accountIsNew([{ key: "settings", data: { budgets: { Gas: 10 } } }]), false);
  assert.equal(HG.accountIsNew([{ key: "m-2027-01", data: {} }]), false);
});
