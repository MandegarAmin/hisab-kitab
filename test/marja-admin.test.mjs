// The ruling workflow in the admin API, against a small stand-in for the database.
import test from "node:test";
import assert from "node:assert/strict";
import { marjaAction, requireStaff } from "../server/marja-admin.mjs";

function fakeDb(seed = {}) {
  const T = { marja_rulings: [], maraji: [], marja_roles: [], marja_requests: [], admins: [], audit_log: [], ...seed }; let id = 0;
  const from = (t) => { let rows = () => T[t], out = null, one = false; const f = []; const hit = (r) => f.every((x) => x(r));
    const q = { select: () => q, order: () => q, limit: (n) => { q.n = n; return q; }, range: () => q, eq: (k, v) => { f.push((r) => r[k] === v); return q; }, in: (k, l) => { f.push((r) => l.includes(r[k])); return q; }, maybeSingle: () => { one = true; return q; }, single: () => { one = true; return q; },
      insert: (x) => { const l = [x].flat().map((r) => ({ id: ++id, ...r })); T[t].push(...l); out = () => l; return q; }, upsert: (x) => { T[t].push(x); out = () => [x]; return q; },
      update: (p) => { out = () => rows().filter(hit).map((r) => Object.assign(r, p)); return q; }, delete: () => { out = () => { const g = rows().filter(hit); T[t] = rows().filter((r) => !hit(r)); return g; }; return q; },
      then: (ok, no) => { let d = out ? out() : rows().filter(hit); if (t === "marja_rulings" && q.n) d = [...d].sort((a, b) => b.version - a.version).slice(0, q.n); return Promise.resolve({ data: one ? d[0] ?? null : d.map((r) => ({ ...r })) }).then(ok, no); } }; return q; };
  return { T, from, rpc: async (n, { ruling }) => { const r = T.marja_rulings.find((x) => x.id === ruling); if (n === "publish_ruling") { T.marja_rulings.forEach((x) => { if (x.marja === r.marja && x.rule === r.rule && x.state === "published") x.state = "superseded"; }); r.state = "published"; } else r.state = "disabled"; return { data: null }; },
    auth: { admin: { getUserById: async (u) => ({ data: { user: { id: u, email: "u@example.org" } } }) } } };
}
const admin = { id: "a", email: "a@x", admin: true, roles: [] }, res = { id: "r", email: "r@x", admin: false, roles: ["researcher"] }, rev = { id: "v", email: "v@x", admin: false, roles: ["reviewer"], reviewer: "Test Reviewer, synthetic" }, tr = { id: "t", email: "t@x", admin: false, roles: ["translator"] };
const fields = { rule: "FT-FOOD", marja: "sobhani", ruling_no: "1", url: "https://example.org/", summary_en: "SYNTHETIC", params: '{"fitraKg": 4}', method: "std", verified_on: "2027-01-01" };
const no = (p, s) => assert.rejects(p, (e) => e.status === s);

test("draft, review, approve, publish, new version and back, each by the right person", async () => {
  const db = fakeDb(), act = (w, action, b) => marjaAction(db, w, { action, ...b });
  const { id } = await act(res, "marja.save", { fields }); const state = (i) => db.T.marja_rulings.find((r) => r.id === i).state;
  await no(act(admin, "marja.approve", { id, compared: true }), 403); await act(res, "marja.submit", { id });
  await no(act(res, "marja.approve", { id, compared: true }), 403); await no(act(rev, "marja.approve", { id }), 400);
  await act(rev, "marja.approve", { id, compared: true }); assert.equal(state(id), "approved"); assert.equal(db.T.marja_rulings[0].reviewer_name, "Test Reviewer, synthetic");
  await no(act(rev, "marja.publish", { id }), 403); await act(admin, "marja.publish", { id }); assert.equal(state(id), "published");
  await no(act(admin, "marja.save", { id, fields: { summary_en: "x" } }), 400); await no(act(admin, "marja.delete", { id }), 400);
  const two = (await act(res, "marja.save", { fields: { ...fields, params: { fitraKg: 5 } } })).id; assert.equal(db.T.marja_rulings[1].version, 2);
  await act(res, "marja.submit", { id: two }); await act(rev, "marja.approve", { id: two, compared: true }); await act(admin, "marja.publish", { id: two }); assert.deepEqual([state(id), state(two)], ["superseded", "published"]);
  await act(admin, "marja.publish", { id }); assert.deepEqual([state(id), state(two)], ["published", "superseded"]); await act(admin, "marja.disable", { id }); assert.equal(state(id), "disabled");
  assert.deepEqual(db.T.audit_log.map((x) => x.action), ["marja_draft", "marja_submit", "marja_approve", "marja_publish", "marja_draft", "marja_submit", "marja_approve", "marja_publish", "marja_rollback", "marja_disable"]);
});

test("nobody reviews their own work, and an edit goes back through review", async () => {
  const db = fakeDb(), both = { ...rev, id: "b", roles: ["reviewer", "researcher"] }, { id } = await marjaAction(db, both, { action: "marja.save", fields });
  await marjaAction(db, both, { action: "marja.submit", id }); await no(marjaAction(db, both, { action: "marja.approve", id, compared: true }), 403);
  await marjaAction(db, tr, { action: "marja.save", id, fields: { summary_fa: "متن" } }); assert.equal(db.T.marja_rulings[0].state, "draft"); await no(marjaAction(db, tr, { action: "marja.save", id, fields: { params: "{}" } }), 403); await no(marjaAction(db, tr, { action: "marja.save", fields }), 403);
});

test("a ruling that can't be used safely can't be sent for review or published", async () => {
  const db = fakeDb(); for (const bad of [{ url: "http://x" }, { summary_en: "" }, { params: "{}" }, { params: '{"khums.part": 5}' }, { ruling_no: "" }, { verified_on: "" }]) { const { id } = await marjaAction(db, res, { action: "marja.save", fields: { ...fields, ...bad } }); await no(marjaAction(db, res, { action: "marja.submit", id }), 400); await no(marjaAction(db, admin, { action: "marja.publish", id, compared: true }), 400); }
  await no(marjaAction(db, res, { action: "marja.save", fields: { ...fields, marja: "nobody" } }), 400);
});

test("importing the app's summaries only makes drafts, once", async () => {
  const db = fakeDb(), a = await marjaAction(db, admin, { action: "marja.import", marja: "sistani" }); assert.ok(a.added > 100); assert.ok(db.T.marja_rulings.every((r) => r.state === "draft"));
  assert.equal((await marjaAction(db, admin, { action: "marja.import", marja: "sistani" })).added, 0);
});

test("only staff get in, and a reviewer needs a qualification", async () => {
  await no(requireStaff(fakeDb(), { id: "x" }), 403); const s = await requireStaff(fakeDb({ marja_roles: [{ user_id: "v", role: "reviewer", name: "N", qualification: "Q" }] }), { id: "v" }); assert.equal(s.admin, false); assert.equal(s.reviewer, "N, Q");
  await no(marjaAction(fakeDb(), admin, { action: "marja.setRole", userId: "u", role: "reviewer" }), 400); await no(marjaAction(fakeDb(), res, { action: "marja.setRole", userId: "u", role: "editor" }), 403);
});

test("an administrator can publish a sourced ruling without a reviewer, after confirming the comparison", async () => {
  const db = fakeDb(), { id } = await marjaAction(db, res, { action: "marja.save", fields });
  await no(marjaAction(db, res, { action: "marja.publish", id, compared: true }), 403); await no(marjaAction(db, admin, { action: "marja.publish", id }), 400);
  await marjaAction(db, admin, { action: "marja.publish", id, compared: true }); assert.equal(db.T.marja_rulings[0].state, "published"); assert.equal(db.T.audit_log.at(-1).details.reviewed, false);
});
