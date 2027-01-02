import test from "node:test";
import assert from "node:assert/strict";
import { handleContactRequest, contactAction, readMessage, senderCode } from "../server/contact.mjs";

// Stands in for Supabase: answers every query with the next result and keeps what was inserted.
function fakeDb({ counts = [0, 0], error = null, status = 200 } = {}) {
  const inserted = [], calls = [];
  const from = (table) => {
    const q = { table, ops: [] };
    calls.push(q);
    const chain = new Proxy({}, { get: (_, k) => k === "then"
      ? (res) => res(q.ops[0][0] === "select" && q.ops[0][2]?.head ? { count: counts.shift(), error, status } : { data: [], error, status })
      : (...a) => { q.ops.push([k, ...a]); if (k === "insert") inserted.push([table, a[0]]); return chain; } });
    return chain;
  };
  return { from, inserted, calls };
}
const good = { topic: "idea", name: "Sara", email: "sara@example.com", message: "Please add a weekly view." };
const post = (body, db, headers = {}) => handleContactRequest(new Request("https://app.test/api/contact", {
  method: "POST", headers: { "content-type": "application/json", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body),
}), { url: "u", key: "secret", ip: "1.2.3.4", db });

test("a good message is saved without the sender's address", async () => {
  const db = fakeDb(), r = await post({ ...good, done: true, at: "1999-01-01" }, db, { origin: "https://app.test" });
  assert.equal(r.status, 200);
  const [table, row] = db.inserted[0];
  assert.equal(table, "contact_messages");
  assert.deepEqual(Object.keys(row).sort(), ["email", "message", "name", "sender", "topic"]);
  assert.equal(JSON.stringify(row).includes("1.2.3.4"), false);
});

test("bad messages are refused with a reason", () => {
  for (const [change, why] of [[{ email: "nope" }, /email/], [{ email: "a@b.co\nBcc: x@y.z" }, /email/], [{ message: "hi" }, /little more/], [{ message: "x".repeat(3001) }, /3,000/]])
    assert.throws(() => readMessage({ ...good, ...change }), why);
  assert.equal(readMessage({ ...good, topic: "<script>" }).topic, "other");
  assert.equal(readMessage({ ...good, message: "line one\nline two" }).message, "line one\nline two");
});

test("other sites, other formats and very long requests are refused", async () => {
  const db = fakeDb();
  assert.equal((await post(good, db, { origin: "https://evil.test" })).status, 403);
  assert.equal((await post(good, db, { "content-type": "text/plain" })).status, 415);
  assert.equal((await post("x".repeat(20001), db)).status, 413);
  assert.equal((await post("{", db)).status, 400);
  assert.equal((await handleContactRequest(new Request("https://app.test/api/contact"), { db })).status, 405);
  assert.equal(db.inserted.length, 0);
});

test("floods and programs are stopped", async () => {
  for (const counts of [[5, 5], [0, 300]]) {
    const db = fakeDb({ counts });
    assert.equal((await post(good, db)).status, 429);
    assert.equal(db.inserted.length, 0);
  }
  const db = fakeDb(), r = await post({ ...good, website: "http://spam" }, db);
  assert.equal(r.status, 200);
  assert.equal(db.inserted.length, 0);
});

test("says so when messages aren't set up, without leaking database errors", async () => {
  const noKey = await handleContactRequest(new Request("https://app.test/api/contact", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" }), { url: "u" });
  assert.equal(noKey.status, 503);
  const r = await post(good, fakeDb({ error: { code: "42P01", message: 'relation "x" does not exist' } }));
  assert.equal(r.status, 503);
  assert.doesNotMatch((await r.json()).error, /relation/);
  // The count is a HEAD request: a missing table gives a bare 404.
  assert.equal((await post(good, fakeDb({ error: { message: "" }, status: 404 }))).status, 503);
});

test("the sender code changes every day", () => {
  const a = senderCode("k", "1.1.1.1", new Date("2027-01-01T10:00Z"));
  assert.equal(a, senderCode("k", "1.1.1.1", new Date("2027-01-01T20:00Z")));
  assert.notEqual(a, senderCode("k", "1.1.1.1", new Date("2027-01-02T10:00Z")));
});

test("admin actions need a real message id, and deleting is logged first", async () => {
  const db = fakeDb(), admin = { id: "a", email: "a@b.co" };
  await assert.rejects(contactAction(db, admin, { action: "contact.delete", id: "1 or 1=1" }), /Missing message/);
  await assert.rejects(contactAction(db, admin, { action: "contact.nope" }), /Unknown/);
  db.calls.length = 0;
  await contactAction(db, admin, { action: "contact.delete", id: 7 });
  assert.deepEqual(db.calls.map((c) => c.table), ["audit_log", "contact_messages"]);
});
