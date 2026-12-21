// Admin API logic. Runs only on the server (a Cloudflare Pages Function) with the
// Supabase service-role key. Every request must carry a signed-in user's
// access token, and that user must be listed in public.admins.

const BAN_FOREVER = "876000h"; // ~100 years
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const must = ({ data, error }) => {
  if (error) throw new HttpError(500, error.message);
  return data;
};

async function allAuthUsers(db) {
  const users = [];
  for (let page = 1; page < 100; page++) {
    const data = must(await db.auth.admin.listUsers({ page, perPage: 1000 }));
    users.push(...data.users);
    if (data.users.length < 1000) break;
  }
  return users;
}

async function getAuthUser(db, userId) {
  const data = must(await db.auth.admin.getUserById(userId));
  if (!data?.user) throw new HttpError(404, "User not found.");
  return data.user;
}

const isBanned = (u) => Boolean(u.banned_until && new Date(u.banned_until) > new Date());

const summarize = (u, admins, usage) => {
  const m = usage.byUser[u.id] || {};
  return {
    id: u.id,
    email: u.email,
    name: (u.user_metadata && u.user_metadata.full_name) || "",
    created_at: u.created_at,
    last_sign_in_at: u.last_sign_in_at ?? null,
    confirmed: Boolean(u.email_confirmed_at || u.confirmed_at),
    banned: isBanned(u),
    admin: admins.has(u.id),
    months: m.months || 0,
    expenses: m.expenses || 0,
    last_activity: m.last || null,
    avatar: m.avatar || "",
  };
};

const num = (v) => (Number.isFinite(+v) ? +v : 0);

// Sum up a month document: { inc, oth, tx: [{ amt, ... }] }
export function monthSummary(key, data) {
  const tx = Array.isArray(data?.tx) ? data.tx : [];
  return {
    month: key.slice(2),
    income: num(data?.inc) + num(data?.oth),
    spent: tx.reduce((a, t) => a + num(t?.amt), 0),
    expenses: tx.length,
  };
}

async function usageCounts(db) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const page = must(await db.from("documents").select("user_id,key,data,updated_at").range(from, from + 999));
    rows.push(...page);
    if (page.length < 1000) break;
  }
  const usage = { byUser: {}, totalExpenses: 0, totalSpent: 0, totalMonths: 0 };
  for (const r of rows) {
    const u = (usage.byUser[r.user_id] ||= { months: 0, expenses: 0, last: null });
    if (!u.last || r.updated_at > u.last) u.last = r.updated_at;
    if (r.key === "profile") {
      const av = r.data && r.data.avatar;
      if (typeof av === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(av)) u.avatar = av;
      continue;
    }
    if (r.key.startsWith("m-")) {
      const s = monthSummary(r.key, r.data);
      if (s.expenses || s.income) { u.months++; usage.totalMonths++; }
      u.expenses += s.expenses;
      usage.totalExpenses += s.expenses;
      usage.totalSpent += s.spent;
    }
  }
  return usage;
}

async function adminIds(db) {
  return new Set(must(await db.from("admins").select("user_id")).map((r) => r.user_id));
}

async function audit(db, admin, action, target, details) {
  // Logging must not silently fail: if it can't be written, the action errors.
  must(await db.from("audit_log").insert({
    admin_id: admin.id, admin_email: admin.email, action,
    target_user_id: target?.id ?? null, target_email: target?.email ?? null,
    details: details ?? null,
  }));
}

// Authenticate the caller (any signed-in user).
export async function requireUser(db, authHeader) {
  const token = (authHeader || "").replace(/^Bearer\s+/i, "");
  if (!token) throw new HttpError(401, "Not signed in.");
  const { data, error } = await db.auth.getUser(token);
  if (error || !data?.user) throw new HttpError(401, "Your session has expired. Sign in again.");
  return data.user;
}

// A signed-in user deletes their own account and all its data.
// The last remaining admin can't, so the app always keeps one admin.
export async function deleteSelf(db, user) {
  const admins = await adminIds(db);
  if (admins.has(user.id) && admins.size <= 1) {
    throw new HttpError(400, "You're the only admin. Make someone else an admin before deleting your account.");
  }
  await audit(db, { id: user.id, email: user.email }, "delete_own_account", user);
  must(await db.auth.admin.deleteUser(user.id));
  return { ok: true };
}

// Authenticate the caller and confirm they are an admin.
export async function requireAdmin(db, authHeader) {
  const user = await requireUser(db, authHeader);
  const row = must(await db.from("admins").select("user_id").eq("user_id", user.id).maybeSingle());
  if (!row) throw new HttpError(403, "Admins only.");
  return { id: user.id, email: user.email };
}

export async function handleAction(db, admin, body, { siteUrl } = {}) {
  const action = body?.action;
  const notSelf = (id, what) => {
    if (id === admin.id) throw new HttpError(400, `You can't ${what} your own account.`);
  };
  const needId = () => {
    if (typeof body.userId !== "string" || !body.userId) throw new HttpError(400, "Missing userId.");
    return body.userId;
  };

  switch (action) {
    case "me":
      return { admin: true, id: admin.id, email: admin.email };

    case "stats": {
      const [users, counts] = await Promise.all([allAuthUsers(db), usageCounts(db)]);
      const weekAgo = Date.now() - 7 * 864e5;
      const monthAgo = Date.now() - 30 * 864e5;
      return {
        users: users.length,
        confirmed: users.filter((u) => u.email_confirmed_at || u.confirmed_at).length,
        banned: users.filter(isBanned).length,
        activeLast7Days: users.filter((u) => u.last_sign_in_at && Date.parse(u.last_sign_in_at) > weekAgo).length,
        newLast30Days: users.filter((u) => Date.parse(u.created_at) > monthAgo).length,
        expenses: counts.totalExpenses,
        totalSpent: Math.round(counts.totalSpent * 100) / 100,
        usersWithData: Object.keys(counts.byUser).length,
      };
    }

    case "listUsers": {
      const [users, admins, counts] = await Promise.all([allAuthUsers(db), adminIds(db), usageCounts(db)]);
      return users
        .map((u) => summarize(u, admins, counts))
        .sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
    }

    case "createUser": {
      const email = String(body.email || "").trim().toLowerCase();
      if (!EMAIL_RE.test(email)) throw new HttpError(400, "Enter a valid email address.");
      let user;
      if (body.password) {
        if (String(body.password).length < 6) throw new HttpError(400, "Password must be at least 6 characters.");
        user = must(await db.auth.admin.createUser({ email, password: String(body.password), email_confirm: true })).user;
      } else {
        user = must(await db.auth.admin.inviteUserByEmail(email, siteUrl ? { redirectTo: siteUrl } : undefined)).user;
      }
      await audit(db, admin, body.password ? "create_user" : "invite_user", user);
      return { id: user.id, email: user.email };
    }

    case "deleteUser": {
      const id = needId();
      notSelf(id, "delete");
      const target = await getAuthUser(db, id);
      // Log first so the record exists even though the user's rows cascade away.
      await audit(db, admin, "delete_user", target);
      must(await db.auth.admin.deleteUser(id));
      return { ok: true };
    }

    case "setBanned": {
      const id = needId();
      notSelf(id, "disable");
      const target = await getAuthUser(db, id);
      const banned = Boolean(body.banned);
      must(await db.auth.admin.updateUserById(id, { ban_duration: banned ? BAN_FOREVER : "none" }));
      await audit(db, admin, banned ? "disable_user" : "enable_user", target);
      return { ok: true };
    }

    case "sendPasswordReset": {
      const target = await getAuthUser(db, needId());
      must(await db.auth.resetPasswordForEmail(target.email, siteUrl ? { redirectTo: siteUrl } : undefined));
      await audit(db, admin, "send_password_reset", target);
      return { ok: true };
    }

    case "setAdmin": {
      const id = needId();
      const target = await getAuthUser(db, id);
      if (body.admin) {
        must(await db.from("admins").upsert({ user_id: id }));
      } else {
        notSelf(id, "remove admin rights from");
        must(await db.from("admins").delete().eq("user_id", id));
      }
      await audit(db, admin, body.admin ? "grant_admin" : "revoke_admin", target);
      return { ok: true };
    }

    case "viewUserData": {
      const id = needId();
      const target = await getAuthUser(db, id);
      const docs = must(await db.from("documents").select("key,data,updated_at").eq("user_id", id));
      await audit(db, admin, "view_user_data", target);
      const byKey = Object.fromEntries(docs.map((d) => [d.key, d.data]));
      const months = docs.filter((d) => d.key.startsWith("m-")).map((d) => monthSummary(d.key, d.data))
        .filter((m) => m.expenses || m.income)
        .sort((a, b) => b.month.localeCompare(a.month));
      const latest = months[0] ? byKey["m-" + months[0].month] : null;
      const goals = byKey.goals || {};
      const todo = byKey.todo || {};
      return {
        email: target.email,
        name: target.user_metadata?.full_name || "",
        dob: target.user_metadata?.dob || "",
        months,
        latestMonth: months[0]?.month || null,
        latestExpenses: (latest?.tx || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)))
          .map((t) => ({ date: t.date, cat: t.cat, desc: t.desc, amt: num(t.amt), pay: t.pay || "" })),
        goals: (Array.isArray(goals.goals) ? goals.goals : []).map((g) => ({ name: g.name, target: num(g.target) })),
        openTasks: (Array.isArray(todo.tasks) ? todo.tasks : []).filter((t) => !t.done).length,
        subscriptions: (Array.isArray(todo.subs) ? todo.subs : []).length,
        lastUpdated: docs.reduce((a, d) => (!a || d.updated_at > a ? d.updated_at : a), null),
      };
    }

    case "auditLog":
      return must(await db.from("audit_log").select("*").order("at", { ascending: false }).limit(200));

    default:
      throw new HttpError(400, "Unknown action.");
  }
}
