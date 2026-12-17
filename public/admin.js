(function () {
  const { balances, fromCents } = window.Split;
  const cfg = window.HISAB_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const el = (tag, props = {}, ...children) => {
    const node = document.createElement(tag);
    Object.assign(node, props);
    for (const c of children) node.append(c);
    return node;
  };
  const fmtDate = (s) => (s ? new Date(s).toLocaleString() : "Never");
  const fmtDay = (s) => (s ? new Date(s).toLocaleDateString() : "");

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
    const res = await fetch("/.netlify/functions/admin", {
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
      tile("Expenses logged", s.expenses),
      tile("Total spent (all users)", fromCents(s.totalExpenseAmount)),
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
    for (const u of users.filter((u) => !q || (u.email || "").toLowerCase().includes(q))) {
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
      btn("Reset password", () => confirmThen(`Send a password reset email to ${u.email}?`,
        () => api("sendPasswordReset", { userId: u.id }), `Reset email sent to ${u.email}.`));
      if (u.id !== me.id) {
        btn(u.banned ? "Enable" : "Disable", () => confirmThen(
          u.banned ? `Let ${u.email} sign in again?` : `Disable ${u.email}? They won't be able to sign in.`,
          () => api("setBanned", { userId: u.id, banned: !u.banned })));
        btn(u.admin ? "Remove admin" : "Make admin", () => confirmThen(
          u.admin ? `Remove admin rights from ${u.email}?` : `Make ${u.email} an admin? They will see all users' data.`,
          () => api("setAdmin", { userId: u.id, admin: !u.admin })));
        btn("Delete", () => confirmThen(
          `Permanently delete ${u.email} and all their data? This can't be undone.`,
          () => api("deleteUser", { userId: u.id })), "small ghost danger");
      }

      tb.append(el("tr", {},
        el("td", { textContent: u.email + (u.id === me.id ? " (you)" : "") }),
        el("td", { textContent: fmtDay(u.created_at) }),
        el("td", { textContent: fmtDate(u.last_sign_in_at) }),
        el("td", { className: "num", textContent: String(u.people) }),
        el("td", { className: "num", textContent: String(u.expenses) }),
        el("td", { textContent: status.join(", ") }),
        actions));
    }
  }

  async function confirmThen(question, fn, doneMsg) {
    if (!confirm(question)) return;
    const ok = await run(async () => { await fn(); return true; });
    if (ok) {
      if (doneMsg) alert(doneMsg);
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
        ? `Created ${res.email}. Share the password with them privately.`
        : `Invite sent to ${res.email}.`;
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
    const nameOf = (id) => d.people.find((p) => p.id === id)?.name ?? "(removed)";
    const money = (c) => `${d.currency} ${fromCents(c)}`;
    $("viewer-title").textContent = `Data for ${d.email}`;
    const bal = balances(d.people, d.expenses);
    $("viewer-balances").replaceChildren(...(d.people.length ? d.people.map((p) => {
      const v = bal[p.id] || 0;
      const label = v > 0 ? `gets back ${money(v)}` : v < 0 ? `owes ${money(-v)}` : "settled";
      return el("li", {}, el("span", { textContent: p.name }),
        el("span", { className: v > 0 ? "pos" : v < 0 ? "neg" : "zero", textContent: label }));
    }) : [el("li", { className: "hint", textContent: "No people yet." })]));
    $("viewer-expenses").replaceChildren(...d.expenses.map((e) => el("tr", { className: e.kind === "settlement" ? "settlement" : "" },
      el("td", { textContent: e.date }),
      el("td", { textContent: e.desc }),
      el("td", { textContent: nameOf(e.payer) }),
      el("td", { className: "num", textContent: money(e.amount) }),
      el("td", { className: "split-cell", textContent: Object.entries(e.shares).map(([id, c]) => `${nameOf(id)} ${fromCents(c)}`).join(", ") }))));
    $("viewer").hidden = false;
    $("viewer").scrollIntoView({ behavior: "smooth" });
    loadAudit().catch(() => {});
  }
  $("viewer-close").addEventListener("click", () => { $("viewer").hidden = true; });

  // ---------- Activity log ----------
  const ACTION_LABELS = {
    create_user: "Created user", invite_user: "Invited user", delete_user: "Deleted user",
    disable_user: "Disabled user", enable_user: "Enabled user", send_password_reset: "Sent password reset",
    grant_admin: "Made admin", revoke_admin: "Removed admin", view_user_data: "Viewed data",
  };
  async function loadAudit() {
    const rows = await api("auditLog");
    $("audit").replaceChildren(...rows.map((r) => el("tr", {},
      el("td", { textContent: fmtDate(r.at) }),
      el("td", { textContent: r.admin_email || "" }),
      el("td", { textContent: ACTION_LABELS[r.action] || r.action }),
      el("td", { textContent: r.target_email || "" }))));
    if (!rows.length) $("audit").append(el("tr", {}, el("td", { className: "hint", colSpan: 4, textContent: "No admin activity yet." })));
  }
  $("audit-refresh").addEventListener("click", () => run(loadAudit));

  async function refreshAll() {
    await run(() => Promise.all([loadStats(), loadUsers(), loadAudit()]));
  }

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
      $("admin-gate").textContent = err.status === 403 ? "This page is for admins only." : err.message;
      return;
    }
    $("admin-who").textContent = `Signed in as ${me.email}`;
    $("admin-gate").hidden = true;
    $("admin-main").hidden = false;
    await refreshAll();
  })();
})();
