// Admin API for the Maraji and their rulings (tables in supabase/marja.sql). Runs only on the server with the service role.
// Who may do what:
//   researcher   writes drafts, and may send them for review      editor      edits the wording of a draft
//   translator   edits the translations of a draft                reviewer    signs or returns (optional). Never their own work
//   administrator  everything above except signing a review, and: publish (a draft too, once compared with its source), withdraw, go back to an earlier version, people, directory
import M from "../public/kz/marja.js";
import FA from "../public/kz/fa.js";
import AR from "../public/kz/ar.js";
import { HttpError } from "./http-error.mjs";

const must = ({ data, error }) => { if (error) throw new HttpError(/marja|maraji/.test(error.message || "") && /exist|find/.test(error.message) ? 503 : 400, /exist|find the table/.test(error.message) ? "Run supabase/marja.sql first: these tables haven't been created yet." : error.message); return data; };
const text = (v, n) => String(v ?? "").trim().slice(0, n);
const lines = (v) => (Array.isArray(v) ? v : String(v ?? "").split("\n")).map((x) => text(x, 1000)).filter(Boolean).slice(0, 30);
const WORDS = { summary_en: (v) => text(v, 4000), summary_fa: (v) => text(v, 4000), summary_ar: (v) => text(v, 4000), conditions: lines, exceptions: lines, precaution: (v) => text(v, 2000), conditions_fa: lines, exceptions_fa: lines, precaution_fa: (v) => text(v, 2000), source_title_fa: (v) => text(v, 300) };
const FACTS = { cls: (v) => text(v, 20), ruling_no: (v) => text(v, 120), source_title: (v) => text(v, 300), url: (v) => text(v, 500), lang: (v) => text(v, 12) || "fa", original_text: (v) => text(v, 8000), method: (v) => text(v, 20), open_question: (v) => text(v, 2000), change_note: (v) => text(v, 500), verified_on: (v) => text(v, 10) || null,
  params: (v) => { if (typeof v === "string") { try { v = v.trim() ? JSON.parse(v) : {}; } catch { throw new HttpError(400, "The numbers aren't valid."); } } if (!v || typeof v !== "object" || Array.isArray(v)) throw new HttpError(400, "The numbers aren't valid."); return v; } };
const TRANSLATE = ["summary_fa", "summary_ar", "conditions_fa", "exceptions_fa", "precaution_fa", "source_title_fa"];

// The same check the app itself makes before it uses a ruling.
const problem = (r) => (!r.verified_on ? "Give the day the source was read." : "") || M.checkRule({ marja: r.marja, rule: r.rule, cls: r.cls, plain: r.summary_en, url: r.url, no: r.ruling_no, params: r.params, method: r.method });

// A signed-in user who is an administrator or has one of the roles.
export async function requireStaff(db, user) {
  const admin = Boolean(must(await db.from("admins").select("user_id").eq("user_id", user.id).maybeSingle()));
  const rows = must(await db.from("marja_roles").select("role,name,qualification").eq("user_id", user.id));
  if (!admin && !rows.length) throw new HttpError(403, "Admins only.");
  const rv = rows.find((r) => r.role === "reviewer");
  return { id: user.id, email: user.email, admin, roles: rows.map((r) => r.role), reviewer: rv ? `${rv.name}, ${rv.qualification}` : "" };
}

export async function marjaAction(db, who, body) {
  const can = (...roles) => { if (!(who.admin && !roles.includes("!admin")) && !roles.some((r) => who.roles.includes(r))) throw new HttpError(403, "Your role doesn't allow this."); };
  const log = async (action, details) => { must(await db.from("audit_log").insert({ admin_id: who.id, admin_email: who.email, action, details: details ?? null })); };
  const get = async () => { const r = must(await db.from("marja_rulings").select("*").eq("id", Number(body.id) || 0).maybeSingle()); if (!r) throw new HttpError(404, "Ruling not found."); return r; };
  const about = (r) => ({ marja: r.marja, rule: r.rule, version: r.version });
  const set = async (r, states, patch) => { // only if nobody changed its state in the meantime
    const done = must(await db.from("marja_rulings").update(patch).eq("id", r.id).in("state", states).select("id"));
    if (!done.length) throw new HttpError(409, "This version has moved on. Refresh and try again.");
  };

  switch (body.action) {
    case "marja.me": return { admin: who.admin, roles: who.roles, email: who.email, reviewer: who.reviewer };

    case "marja.list": {
      const page = async (t, by) => { const o = []; for (let n = 0; ; n += 1000) { const d = must(await db.from(t).select("*").order(by).range(n, n + 999)); o.push(...d); if (d.length < 1000) return o; } };
      const [rulings, maraji, roles, requests] = await Promise.all([page("marja_rulings", "id"), page("maraji", "id"), who.admin ? page("marja_roles", "user_id") : [], who.admin ? page("marja_requests", "id") : []]);
      return { rulings: rulings.map((r) => ({ ...r, mine: r.created_by === who.id || r.edited_by === who.id, problem: problem(r), created_by: undefined, edited_by: undefined, reviewed_by: undefined, published_by: undefined })), maraji, roles, requests: requests.sort((a, b) => b.n - a.n) };
    }

    // A new draft (marja + rule), a new version of something published (from), or a change to a draft (id).
    case "marja.save": {
      const f = body.fields || {}, patch = {}, all = { ...WORDS, ...FACTS };
      const old = body.id ? await get() : null;
      if (!old) can("researcher"); else can("researcher", "editor", "translator");
      if (old && !["draft", "review"].includes(old.state)) throw new HttpError(400, "This version is locked. Make a new version to change it.");
      const free = who.admin || who.roles.includes("researcher"), allowed = free ? Object.keys(all) : who.roles.includes("editor") ? Object.keys(WORDS) : TRANSLATE;
      for (const k of Object.keys(f)) { if (!all[k]) continue; if (!allowed.includes(k)) throw new HttpError(403, "Your role can't change that field."); patch[k] = all[k](f[k]); }
      if (old) {
        await set(old, ["draft", "review"], { ...patch, state: "draft", edited_by: who.id }); // any change goes back through review
        await log("marja_edit", { ...about(old), fields: Object.keys(patch) });
        return { id: old.id };
      }
      const marja = text(f.marja ?? body.marja, 40), rule = text(f.rule ?? body.rule, 40);
      if (!M.TOPICS[rule]) throw new HttpError(400, "Unknown topic.");
      const known = M.find(marja) || must(await db.from("maraji").select("id").eq("id", marja).maybeSingle());
      if (!known) throw new HttpError(400, "Add this Marja to the directory first.");
      const have = must(await db.from("marja_rulings").select("version").eq("marja", marja).eq("rule", rule).order("version", { ascending: false }).limit(1));
      const row = { cls: "fatwa", ...patch, marja, rule, version: (have[0]?.version || 0) + 1, state: "draft", created_by: who.id, edited_by: who.id };
      const made = must(await db.from("marja_rulings").insert(row).select("id").single());
      await log("marja_draft", about(row));
      return { id: made.id };
    }

    case "marja.submit": {
      can("researcher"); const r = await get(), p = problem(r); if (p) throw new HttpError(400, p);
      await set(r, ["draft"], { state: "review" }); await log("marja_submit", about(r)); return { ok: true };
    }

    case "marja.approve": {
      can("reviewer", "!admin"); const r = await get(), p = problem(r); if (p) throw new HttpError(400, p);
      if (r.created_by === who.id || r.edited_by === who.id) throw new HttpError(403, "You wrote or edited this version, so someone else has to review it.");
      if (body.compared !== true) throw new HttpError(400, "Confirm that you compared it with the official source.");
      await set(r, ["review"], { state: "approved", reviewed_by: who.id, reviewer_name: who.reviewer, reviewed_at: new Date().toISOString(), review_note: text(body.note, 2000) });
      await log("marja_approve", { ...about(r), reviewer: who.reviewer }); return { ok: true };
    }
    case "marja.return": {
      can("reviewer", "!admin"); const r = await get(); if (!text(body.note, 2000)) throw new HttpError(400, "Say what has to change.");
      await set(r, ["review"], { state: "draft", review_note: text(body.note, 2000) }); await log("marja_return", about(r)); return { ok: true };
    }

    case "marja.publish": case "marja.disable": {
      if (!who.admin) throw new HttpError(403, "Only an administrator can do this.");
      const r = await get(), pub = body.action === "marja.publish", p = pub ? problem(r) : ""; if (p) throw new HttpError(400, p);
      // No reviewer is needed, but whoever publishes an unreviewed version confirms that it says what the source says.
      if (pub && ["draft", "review"].includes(r.state) && body.compared !== true) throw new HttpError(400, "Confirm that you compared it with the source.");
      const back = pub && ["superseded", "disabled"].includes(r.state);
      await log(pub ? (back ? "marja_rollback" : "marja_publish") : "marja_disable", pub ? { ...about(r), reviewed: Boolean(r.reviewed_at) } : about(r)); // written first: nothing goes live without a record
      must(await db.rpc(pub ? "publish_ruling" : "disable_ruling", { ruling: r.id }));
      if (pub) must(await db.from("marja_rulings").update({ published_by: who.id }).eq("id", r.id));
      return { ok: true };
    }
    case "marja.delete": {
      can("researcher"); const r = await get(); if (r.created_by !== who.id && !who.admin) throw new HttpError(403, "Only the person who wrote it, or an administrator, can delete it.");
      const gone = must(await db.from("marja_rulings").delete().eq("id", r.id).in("state", ["draft", "review"]).select("id")); if (!gone.length) throw new HttpError(400, "An approved version can't be deleted. Withdraw it instead.");
      await log("marja_delete_draft", about(r)); return { ok: true };
    }

    // The summaries the app already has, as drafts. Topics that have any version are left alone.
    case "marja.import": {
      can("researcher"); const id = text(body.marja, 40), rows = M.find(id) ? M.builtin(id, FA, AR) : [];
      const have = new Set(must(await db.from("marja_rulings").select("rule").eq("marja", id).limit(1000)).map((x) => x.rule));
      const add = rows.filter((x) => !have.has(x.rule)).map((x) => ({ ...x, version: 1, state: "draft", created_by: who.id, edited_by: who.id }));
      if (add.length) { must(await db.from("marja_rulings").insert(add)); await log("marja_import", { marja: id, count: add.length }); }
      return { added: add.length };
    }

    case "marja.saveMarja": {
      if (!who.admin) throw new HttpError(403, "Only an administrator can do this.");
      const f = body.fields || {}, id = text(f.id, 40).toLowerCase(); if (!/^[a-z0-9-]{2,40}$/.test(id)) throw new HttpError(400, "The id may have small letters, digits and dashes only.");
      const row = { id, status: text(f.status, 20), name_en: text(f.name_en, 200), name_fa: text(f.name_fa, 200), name_ar: text(f.name_ar, 200), short_en: text(f.short_en, 80), short_fa: text(f.short_fa, 80), alt_names: lines(f.alt_names), bio_en: text(f.bio_en, 2000), bio_fa: text(f.bio_fa, 2000), site: text(f.site, 300), office: text(f.office, 400), died_on: text(f.died_on, 10) || null, source_title: text(f.source_title, 200), source_url: text(f.source_url, 500), verified_on: text(f.verified_on, 10) || null, available: f.available !== false, updated_at: new Date().toISOString() };
      if (!["living", "deceased", "unverified"].includes(row.status)) throw new HttpError(400, "Choose a status."); if (row.name_en.length < 2) throw new HttpError(400, "Enter his name in English.");
      if ((row.site && !/^https:\/\//.test(row.site)) || (row.source_url && !/^https:\/\//.test(row.source_url))) throw new HttpError(400, "Web addresses must start with https://.");
      if (row.status !== "unverified" && !(row.source_url && row.verified_on)) throw new HttpError(400, "Give the source of these details and the day you checked it.");
      must(await db.from("maraji").upsert(row)); await log("marja_directory", { marja: id, status: row.status, available: row.available }); return { ok: true };
    }

    case "marja.setRole": {
      if (!who.admin) throw new HttpError(403, "Only an administrator can do this.");
      const role = text(body.role, 20); if (!["researcher", "reviewer", "editor", "translator"].includes(role)) throw new HttpError(400, "Choose a role.");
      const user = must(await db.auth.admin.getUserById(text(body.userId, 60)))?.user; if (!user) throw new HttpError(404, "User not found.");
      if (body.remove) must(await db.from("marja_roles").delete().eq("user_id", user.id).eq("role", role));
      else { const name = text(body.name, 120), qualification = text(body.qualification, 300); if (role === "reviewer" && !(name && qualification)) throw new HttpError(400, "For a reviewer, enter the person's name and qualification."); must(await db.from("marja_roles").upsert({ user_id: user.id, role, name, qualification })); }
      must(await db.from("audit_log").insert({ admin_id: who.id, admin_email: who.email, action: body.remove ? "marja_role_removed" : "marja_role_given", target_user_id: user.id, target_email: user.email, details: { role } })); return { ok: true };
    }
    case "marja.dropRequest": {
      if (!who.admin) throw new HttpError(403, "Only an administrator can do this.");
      must(await db.from("marja_requests").delete().eq("id", Number(body.id) || 0)); return { ok: true };
    }
    default: throw new HttpError(400, "Unknown action.");
  }
}
