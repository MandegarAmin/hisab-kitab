(function () {
  const HK = window.HK_I18N, U = (s) => HK.u(s), T = (s) => HK.plain(HK.t(s)); // U: shown as typed. T: for the browser's own dialogs
  const nf = new Intl.NumberFormat(HK.numbers, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const money = (v) => nf.format(+v || 0);
  const cfg = window.HISAB_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const el = (tag, props = {}, ...children) => {
    const node = document.createElement(tag);
    Object.assign(node, props);
    for (const c of children) node.append(c);
    return node;
  };
  const fmtDate = (s) => (s ? new Date(s).toLocaleString(HK.locale()) : "Never");
  const fmtDay = (s) => (s ? new Date(s).toLocaleDateString(HK.locale()) : "");

  if (!cfg.supabaseUrl || !window.supabase) {
    $("admin-gate").textContent = "Accounts aren't configured for this app.";
    return;
  }
  const client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
  let me = null;
  let users = [];

  function showError(msg) {
    $("admin-error").textContent = msg || "";
    $("admin-error").hidden = !msg;
  }

  async function api(action, params = {}) {
    const { data: { session } } = await client.auth.getSession();
    if (!session) throw new Error("You're signed out. Sign in from the main app first.");
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ action, ...params }),
    });
    let json = {};
    try { json = await res.json(); } catch (_) { /* non-JSON error */ }
    if (!res.ok) {
      const err = new Error(json.error || `Request failed (${res.status}).`);
      err.status = res.status;
      throw err;
    }
    return json.data;
  }

  async function run(fn) {
    showError("");
    try { return await fn(); } catch (err) { showError(err.message); return undefined; }
  }

  // ---------- Stats ----------
  async function loadStats() {
    const s = await api("stats");
    const tile = (label, value) => el("div", { className: "stat" },
      el("div", { className: "stat-value", textContent: String(value) }),
      el("div", { className: "stat-label", textContent: label }));
    $("stats").replaceChildren(
      tile("Users", s.users),
      tile("Active in last 7 days", s.activeLast7Days),
      tile("New in last 30 days", s.newLast30Days),
      tile("Unconfirmed emails", s.users - s.confirmed),
      tile("Disabled", s.banned),
      tile("Users with data", s.usersWithData),
      tile("Expenses logged", s.expenses),
      tile("Total spent (all users)", money(s.totalSpent)),
    );
  }

  // ---------- Users ----------
  async function loadUsers() {
    users = await api("listUsers");
    renderUsers();
  }

  function renderUsers() {
    const q = $("user-search").value.trim().toLowerCase();
    const tb = $("users");
    tb.replaceChildren();
    for (const u of users.filter((u) => !q || (u.email || "").toLowerCase().includes(q) || (u.name || "").toLowerCase().includes(q))) {
      const status = [];
      if (u.admin) status.push("Admin");
      if (u.banned) status.push("Disabled");
      if (!u.confirmed) status.push("Unconfirmed");
      if (!status.length) status.push("Active");

      const actions = el("td", { className: "actions" });
      const btn = (label, fn, cls = "small ghost") => {
        const b = el("button", { className: cls, textContent: label });
        b.addEventListener("click", fn);
        actions.append(b);
      };
      btn("View data", () => viewUser(u));
      btn("Reset password", () => confirmThen(`Send a password reset email to ${U(u.email)}?`,
        () => api("sendPasswordReset", { userId: u.id }), `Reset email sent to ${U(u.email)}.`));
      if (u.id !== me.id) {
        btn(u.banned ? "Enable" : "Disable", () => confirmThen(
          u.banned ? `Let ${U(u.email)} sign in again?` : `Disable ${U(u.email)}? They won't be able to sign in.`,
          () => api("setBanned", { userId: u.id, banned: !u.banned })));
        btn(u.admin ? "Remove admin" : "Make admin", () => confirmThen(
          u.admin ? `Remove admin rights from ${U(u.email)}?` : `Make ${U(u.email)} an admin? They will see all users' data.`,
          () => api("setAdmin", { userId: u.id, admin: !u.admin })));
        btn("Delete", () => confirmThen(
          `Permanently delete ${U(u.email)} and all their data? This can't be undone.`,
          () => api("deleteUser", { userId: u.id })), "small ghost danger");
      }

      tb.append(el("tr", {},
        el("td", {}, el("div", { className: "who" },
          u.avatar ? el("img", { className: "av", src: u.avatar, alt: "" }) : el("span", { className: "av", textContent: ((u.name || u.email || "?").trim()[0] || "?").toUpperCase() }),
          el("div", {}, el("div", { textContent: (u.name ? U(u.name) : "—") + (u.id === me.id ? " (you)" : "") }), el("div", { className: "hint", style: "margin:0", textContent: U(u.email) })))),
        el("td", { textContent: fmtDay(u.created_at) }),
        el("td", { textContent: fmtDate(u.last_sign_in_at) }),
        el("td", { className: "num", textContent: String(u.months) }),
        el("td", { className: "num", textContent: String(u.expenses) }),
        el("td", { textContent: u.last_activity ? fmtDate(u.last_activity) : "None" }),
        el("td", { textContent: status.join(" · ") }),
        actions));
    }
  }

  async function confirmThen(question, fn, doneMsg) {
    if (!confirm(T(question))) return;
    const ok = await run(async () => { await fn(); return true; });
    if (ok) {
      if (doneMsg) alert(T(doneMsg));
      await refreshAll();
    }
  }

  $("user-search").addEventListener("input", renderUsers);

  $("add-user-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("new-email").value.trim();
    const password = $("new-password").value;
    $("add-user-msg").textContent = "Adding…";
    const res = await run(() => api("createUser", { email, password: password || undefined }));
    if (res) {
      $("add-user-msg").textContent = password
        ? `Created ${U(res.email)}. Share the password with them privately.`
        : `Invite sent to ${U(res.email)}.`;
      $("new-email").value = "";
      $("new-password").value = "";
      await refreshAll();
    } else {
      $("add-user-msg").textContent = "";
    }
  });

  // ---------- View one user's data ----------
  async function viewUser(u) {
    const d = await run(() => api("viewUserData", { userId: u.id }));
    if (!d) return;
    $("viewer-title").textContent = `Data for ${U(d.name ? d.name + " (" + d.email + ")" : d.email)}`;
    $("viewer-summary").textContent = `${d.months.length} month(s) with data · ${d.openTasks} open task(s) · ${d.subscriptions} subscription(s) · last change ${d.lastUpdated ? fmtDate(d.lastUpdated) : "never"}`;
    $("viewer-months").replaceChildren(...(d.months.length ? d.months.map((m) => el("tr", {},
      el("td", { textContent: m.month }),
      el("td", { className: "num", textContent: money(m.income) }),
      el("td", { className: "num", textContent: money(m.spent) }),
      el("td", { className: "num " + (m.income - m.spent < 0 ? "neg" : ""), textContent: money(m.income - m.spent) }),
      el("td", { className: "num", textContent: String(m.expenses) }))) : [el("tr", {}, el("td", { className: "hint", colSpan: 5, textContent: "No data yet." }))]));
    $("viewer-latest-title").textContent = d.latestMonth ? `Expenses in ${d.latestMonth}` : "Expenses";
    $("viewer-expenses").replaceChildren(...d.latestExpenses.map((t) => el("tr", {},
      el("td", { textContent: t.date }),
      el("td", { textContent: U(t.cat) }),
      el("td", { textContent: U(t.desc) }),
      el("td", { textContent: U(t.pay) }),
      el("td", { className: "num", textContent: money(t.amt) }))));
    $("viewer-goals").replaceChildren(...(d.goals.length ? d.goals.map((g) => el("li", {},
      el("span", { textContent: g.name ? U(g.name) : "(unnamed)" }), el("span", { className: "zero", textContent: `target ${money(g.target)}` })))
      : [el("li", { className: "hint", textContent: "No goals." })]));
    $("viewer").hidden = false;
    $("viewer").scrollIntoView({ behavior: "smooth" });
    loadAudit().catch(() => {});
  }
  $("viewer-close").addEventListener("click", () => { $("viewer").hidden = true; });

  // ---------- Messages from the Contact us page ----------
  const TOPIC_LABELS = { question: "A question", problem: "Something isn't working", idea: "An idea", ruling: "A Khums or Zakat ruling", privacy: "My account or privacy", other: "Something else" };
  async function loadMessages() {
    const { missing, messages } = await api("contact.list");
    const open = messages.filter((m) => !m.done).length;
    $("msg-note").textContent = missing ? "To receive messages, run supabase/contact.sql once in the Supabase SQL Editor."
      : !messages.length ? "No messages yet." : open ? `Waiting for a reply: ${open}` : "Every message is marked as done.";
    $("messages").replaceChildren(...messages.map((m) => {
      const act = (label, fn, cls = "small ghost") => { const b = el("button", { className: cls, textContent: label }); b.addEventListener("click", fn); return b; };
      const change = (action, params) => run(async () => { await api(action, { id: m.id, ...params }); await loadMessages(); });
      return el("li", { className: m.done ? "done" : "" },
        el("div", {}, el("b", { textContent: U(m.name || m.email) })),
        el("div", { className: "hint", style: "margin:0", textContent: [U(m.email), TOPIC_LABELS[m.topic] || m.topic, fmtDate(m.at)].join(" · ") }),
        el("p", { className: "text", dir: "auto", textContent: U(m.message) }),
        el("div", { className: "acts" },
          el("a", { className: "ghost small button-like", textContent: "Reply by email", href: "mailto:" + encodeURIComponent(m.email) + "?subject=" + encodeURIComponent("Your message to Hisab-Kitab") }),
          act(m.done ? "Mark as open" : "Mark as done", () => change("contact.done", { done: !m.done })),
          act("Delete", () => { if (confirm(T("Delete this message? This can't be undone."))) change("contact.delete"); }, "small ghost danger")));
    }));
  }
  $("msg-refresh").addEventListener("click", () => run(loadMessages));

  // ---------- Activity log ----------
  const ACTION_LABELS = {
    create_user: "Created user", invite_user: "Invited user", delete_user: "Deleted user",
    disable_user: "Disabled user", enable_user: "Enabled user", send_password_reset: "Sent password reset",
    grant_admin: "Made admin", revoke_admin: "Removed admin", view_user_data: "Viewed data",
    delete_own_account: "Deleted own account", delete_message: "Deleted a message",
    marja_draft: "Wrote a ruling draft", marja_edit: "Edited a ruling draft", marja_submit: "Sent a ruling for review", marja_approve: "Approved a ruling", marja_return: "Returned a ruling",
    marja_publish: "Published a ruling", marja_disable: "Withdrew a ruling", marja_rollback: "Went back to an earlier ruling", marja_delete_draft: "Deleted a draft", marja_import: "Brought in summaries for review",
    marja_directory: "Changed the Maraji directory", marja_role_given: "Gave a rulings role", marja_role_removed: "Removed a rulings role",
  };
  async function loadAudit() {
    const rows = await api("auditLog");
    $("audit").replaceChildren(...rows.map((r) => el("tr", {},
      el("td", { textContent: fmtDate(r.at) }),
      el("td", { textContent: U(r.admin_email) }),
      el("td", { textContent: (ACTION_LABELS[r.action] || r.action) + (r.details && r.details.marja ? ": " + U([r.details.marja, r.details.rule, r.details.version && "v" + r.details.version].filter(Boolean).join(" ")) : r.details && r.details.role ? ": " + r.details.role : "") }),
      el("td", { textContent: U(r.target_email) }))));
    if (!rows.length) $("audit").append(el("tr", {}, el("td", { className: "hint", colSpan: 4, textContent: "No admin activity yet." })));
  }
  $("audit-refresh").addEventListener("click", () => run(loadAudit));

  const rulings = window.HK_ADMIN_MARJA({ api, run, el, $, users: () => users, after: () => me && me.admin && run(loadAudit) });
  async function refreshAll() {
    await run(() => Promise.all([loadStats(), loadUsers(), loadMessages(), loadAudit()]));
  }

  window.addEventListener("hk-lang", () => { if (me) { if (me.admin) refreshAll(); rulings.load(); } });

  // ---------- Start ----------
  (async () => {
    const { data: { session } } = await client.auth.getSession();
    if (!session) {
      $("admin-gate").textContent = "You're signed out. Sign in from the main app first.";
      return;
    }
    try {
      me = await api("me");
    } catch (err) {
      // Someone who only works on rulings sees just that part.
      const staff = err.status === 403 ? await api("marja.me").catch(() => null) : null;
      if (!staff) { $("admin-gate").textContent = err.status === 403 ? "This page is for admins only." : err.message; return; }
      me = { admin: false, email: staff.email };
      document.querySelectorAll("[data-admin]").forEach((n) => { n.hidden = true; });
      $("admin-who").textContent = `Signed in as ${U(me.email)}`;
      $("admin-gate").hidden = true;
      $("admin-main").hidden = false;
      await rulings.load();
      return;
    }
    $("admin-who").textContent = `Signed in as ${U(me.email)}`;
    $("admin-gate").hidden = true;
    $("admin-main").hidden = false;
    await refreshAll();
    await rulings.load();
  })();
})();
