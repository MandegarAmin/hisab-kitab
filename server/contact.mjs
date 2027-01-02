// Messages from the Contact us page.
// POST /api/contact { topic, name, email, message }  from anyone, with or without an account.
// Admins read them on the Admin page (the contact.* actions below). Browsers have no access to
// the table itself: see supabase/contact.sql.
import { createHmac } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { HttpError } from "./http-error.mjs";

const TOPICS = ["question", "problem", "idea", "ruling", "privacy", "other"];
const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;
const PER_HOUR = 5;   // from one address
const PER_DAY = 300;  // from everyone, so a flood can't fill the database
const NOT_READY = "Messages can't be sent from here yet. Please try again later.";

const noTable = (e) => e && (e.code === "42P01" || e.code === "PGRST205");

// Keep line breaks, drop other control characters.
const text = (v, max) => String(v ?? "").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").trim().slice(0, max);

export function readMessage(body) {
  const m = {
    topic: TOPICS.includes(body?.topic) ? body.topic : "other",
    name: text(body?.name, 80).replace(/\s+/g, " "),
    email: text(body?.email, 201),
    message: text(body?.message, 3001),
  };
  if (m.email.length > 200 || !EMAIL_RE.test(m.email)) throw new HttpError(400, "Enter a valid email address, so we can reply.");
  if (m.message.length < 10) throw new HttpError(400, "Write a little more, so we can help.");
  if (m.message.length > 3000) throw new HttpError(400, "Please keep your message under 3,000 characters.");
  return m;
}

// The sender's address is never stored. This code, different every day, only counts messages.
export const senderCode = (key, ip, now = new Date()) =>
  createHmac("sha256", key).update(now.toISOString().slice(0, 10) + "|" + ip).digest("hex");

async function count(db, since, sender) {
  let q = db.from("contact_messages").select("id", { count: "exact", head: true }).gte("at", since.toISOString());
  if (sender) q = q.eq("sender", sender);
  const r = await q;
  // A "head" request has no body, so a missing table shows only as a status.
  if (r.error) throw new HttpError(noTable(r.error) || r.status === 404 ? 503 : 500, NOT_READY);
  return r.count || 0;
}

export async function saveMessage(db, body, { key, ip }) {
  // A field people can't see: only programs fill it in. Let them think it worked.
  if (body?.website) return { ok: true };
  const m = readMessage(body), now = Date.now(), sender = senderCode(key, ip || "unknown");
  const [mine, all] = await Promise.all([count(db, new Date(now - 36e5), sender), count(db, new Date(now - 864e5))]);
  if (mine >= PER_HOUR || all >= PER_DAY) throw new HttpError(429, "Too many messages just now. Please try again in an hour.");
  const { error } = await db.from("contact_messages").insert({ ...m, sender });
  if (error) { console.error(error); throw new HttpError(noTable(error) ? 503 : 500, NOT_READY); }
  return { ok: true };
}

export async function handleContactRequest(req, { url, key, ip, db }) {
  const fail = (status, error) => Response.json({ error }, { status });
  try {
    if (req.method !== "POST") return fail(405, "Use POST.");
    const origin = req.headers.get("origin");
    if (origin && origin !== new URL(req.url).origin) return fail(403, "Send messages from the app's own page.");
    if (!/^application\/json\b/i.test(req.headers.get("content-type") || "")) return fail(415, "Send JSON.");
    if (!db && (!url || !key)) return fail(503, NOT_READY);
    if (+req.headers.get("content-length") > 20000) return fail(413, "That message is too long.");
    const raw = await req.text();
    if (raw.length > 20000) return fail(413, "That message is too long.");
    let body; try { body = JSON.parse(raw); } catch { return fail(400, "Invalid JSON."); }
    db ||= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    return Response.json(await saveMessage(db, body, { key, ip }));
  } catch (err) {
    if (err instanceof HttpError) return fail(err.status, err.message);
    console.error(err);
    return fail(500, "Couldn't send your message. Please try again later.");
  }
}

/* ---------- Admin page ---------- */
export async function contactAction(db, admin, body) {
  const t = () => db.from("contact_messages");
  const must = ({ data, error }) => { if (error) throw new HttpError(500, error.message); return data; };
  const id = () => { if (!Number.isSafeInteger(body.id)) throw new HttpError(400, "Missing message."); return body.id; };
  switch (body.action) {
    case "contact.list": {
      const r = await t().select("id,at,topic,name,email,message,done").order("done").order("at", { ascending: false }).limit(200);
      return noTable(r.error) ? { missing: true, messages: [] } : { messages: must(r) };
    }
    case "contact.done":
      must(await t().update({ done: body.done === true }).eq("id", id()));
      return { ok: true };
    case "contact.delete":
      must(await db.from("audit_log").insert({ admin_id: admin.id, admin_email: admin.email, action: "delete_message", details: { id: id() } }));
      must(await t().delete().eq("id", id()));
      return { ok: true };
    default:
      throw new HttpError(400, "Unknown action.");
  }
}
