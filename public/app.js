(function () {
  const { equalShares, balances, settle, toCents, fromCents } = window.Split;
  const { LocalStore, SupabaseStore } = window.Store;
  const cfg = window.HISAB_CONFIG || {};

  const $ = (id) => document.getElementById(id);
  const el = (tag, props = {}, ...children) => {
    const node = document.createElement(tag);
    Object.assign(node, props);
    for (const c of children) node.append(c);
    return node;
  };
  const today = () => new Date().toISOString().slice(0, 10);

  let store = null;
  let state = { currency: "Rs", people: [], expenses: [] };

  const nameOf = (id) => state.people.find((p) => p.id === id)?.name ?? "(removed)";
  const money = (c) => `${state.currency} ${fromCents(c)}`;

  function showError(msg) {
    $("app-error").textContent = msg || "";
    $("app-error").hidden = !msg;
  }

  // Run a store action, then reload and re-render. Errors are shown, not thrown.
  async function act(fn) {
    showError("");
    try {
      await fn();
      state = await store.load();
      render();
      return true;
    } catch (err) {
      showError(err.message || String(err));
      return false;
    }
  }

  // ---------- Startup: local mode or Supabase accounts ----------
  const cloud = Boolean(cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase);
  let client = null;

  function showApp(on) {
    $("app").hidden = !on;
    $("top-actions").hidden = !on;
    $("auth").hidden = on || !cloud;
  }

  async function startLocal() {
    store = LocalStore(window.localStorage);
    $("mode-banner").textContent = "Local mode: no accounts are set up, so data is saved only in this browser.";
    $("mode-banner").hidden = false;
    $("footer").textContent = "Data is stored only in this browser. Use Export to back it up.";
    showApp(true);
    state = await store.load();
    render();
  }

  async function startCloud() {
    client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
    $("footer").textContent = "Your data is saved to your account. Other users can't see it; the app administrator can view it for support.";
    client.auth.onAuthStateChange((event, session) => {
      // Defer so we don't call Supabase from inside the auth callback.
      setTimeout(() => onSession(event, session), 0);
    });
    const { data } = await client.auth.getSession();
    onSession("INITIAL", data.session);
  }

  let currentUser = null;
  async function onSession(event, session) {
    if (event === "PASSWORD_RECOVERY") {
      showApp(false);
      $("auth").hidden = true;
      $("reset-pw").hidden = false;
      return;
    }
    const user = session?.user ?? null;
    if (user?.id === currentUser?.id && event !== "INITIAL") return;
    currentUser = user;
    if (!user) {
      store = null;
      $("admin-link").hidden = true;
      state = { currency: "Rs", people: [], expenses: [] };
      showApp(false);
      return;
    }
    store = SupabaseStore(client, user.id);
    $("account").textContent = user.email;
    $("signout-btn").hidden = false;
    $("reset-pw").hidden = true;
    showApp(true);
    await act(async () => {});
    const { data: adminRow } = await client.from("admins").select("user_id").eq("user_id", user.id).maybeSingle();
    $("admin-link").hidden = !adminRow;
  }

  // ---------- Auth forms ----------
  let signingUp = false;
  function setAuthMode(up) {
    signingUp = up;
    $("auth-title").textContent = up ? "Create an account" : "Sign in";
    $("auth-submit").textContent = up ? "Create account" : "Sign in";
    $("auth-toggle").textContent = up ? "Already have an account? Sign in" : "New here? Create an account";
    $("auth-password").autocomplete = up ? "new-password" : "current-password";
    $("auth-msg").textContent = "";
  }
  $("auth-toggle").addEventListener("click", (e) => { e.preventDefault(); setAuthMode(!signingUp); });

  const redirectTo = () => window.location.origin + window.location.pathname;

  $("auth-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("auth-email").value.trim();
    const password = $("auth-password").value;
    const msg = $("auth-msg");
    msg.textContent = signingUp ? "Creating account…" : "Signing in…";
    const res = signingUp
      ? await client.auth.signUp({ email, password, options: { emailRedirectTo: redirectTo() } })
      : await client.auth.signInWithPassword({ email, password });
    if (res.error) { msg.textContent = res.error.message; return; }
    if (signingUp && !res.data.session) {
      setAuthMode(false);
      msg.textContent = "Check your email for a confirmation link, then sign in.";
    } else {
      msg.textContent = "";
      $("auth-password").value = "";
    }
  });

  $("auth-forgot").addEventListener("click", async (e) => {
    e.preventDefault();
    const email = $("auth-email").value.trim();
    if (!email) { $("auth-msg").textContent = "Type your email above first."; return; }
    const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: redirectTo() });
    $("auth-msg").textContent = error ? error.message : "If that email has an account, a reset link is on its way.";
  });

  $("reset-pw-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const { error } = await client.auth.updateUser({ password: $("new-password").value });
    if (error) { $("reset-pw-msg").textContent = error.message; return; }
    $("new-password").value = "";
    const { data } = await client.auth.getSession();
    currentUser = null;
    onSession("INITIAL", data.session);
  });

  $("signout-btn").addEventListener("click", async () => {
    await client.auth.signOut();
  });

  // Pick up changes made on another device when the tab regains focus.
  window.addEventListener("focus", () => { if (store && store.mode === "cloud") act(async () => {}); });

  // ---------- People ----------
  $("person-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const name = $("person-name").value.trim();
    if (!name) return;
    if (state.people.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      showError(`${name} is already in the list.`);
      return;
    }
    if (await act(() => store.addPerson(name))) $("person-name").value = "";
  });

  function removePerson(id) {
    const used = state.expenses.some((e) => e.payer === id || id in e.shares);
    if (used) {
      showError(`${nameOf(id)} is part of recorded expenses and can't be removed.`);
      return;
    }
    act(() => store.removePerson(id));
  }

  // ---------- Expense form ----------
  $("exp-mode").addEventListener("change", renderSplitList);
  $("exp-amount").addEventListener("input", updateSplitHint);

  function renderSplitList() {
    const mode = $("exp-mode").value;
    const list = $("split-list");
    list.replaceChildren();
    for (const p of state.people) {
      const row = el("label", { className: "split-row" });
      if (mode === "equal") {
        row.append(el("input", { type: "checkbox", checked: true, value: p.id, className: "split-check" }), ` ${p.name}`);
      } else {
        const input = el("input", { type: "number", step: "0.01", min: "0", placeholder: "0.00", className: "split-amt" });
        input.dataset.id = p.id;
        row.append(el("span", { textContent: p.name }), input);
      }
      list.append(row);
    }
    list.querySelectorAll("input").forEach((i) => i.addEventListener("input", updateSplitHint));
    updateSplitHint();
  }

  function updateSplitHint() {
    const hint = $("split-hint");
    const total = toCents($("exp-amount").value);
    if ($("exp-mode").value === "equal") {
      const n = document.querySelectorAll(".split-check:checked").length;
      hint.textContent = n && total > 0 ? `${money(Math.floor(total / n))} each (${n} people)` : "";
    } else {
      let sum = 0;
      document.querySelectorAll(".split-amt").forEach((i) => (sum += toCents(i.value || 0) || 0));
      const left = (total || 0) - sum;
      hint.textContent = `Assigned ${money(sum)}, ${left === 0 ? "all assigned" : `${money(left)} left`}`;
    }
  }

  $("expense-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const err = $("expense-error");
    err.textContent = "";
    const desc = $("exp-desc").value.trim();
    const amount = toCents($("exp-amount").value);
    const payer = $("exp-payer").value;
    const date = $("exp-date").value || today();
    if (!desc || !(amount > 0) || !payer) {
      err.textContent = "Fill in a description, a positive amount and who paid.";
      return;
    }
    let shares = {};
    if ($("exp-mode").value === "equal") {
      const ids = [...document.querySelectorAll(".split-check:checked")].map((c) => c.value);
      if (!ids.length) { err.textContent = "Pick at least one person to split with."; return; }
      shares = equalShares(amount, ids);
    } else {
      let sum = 0;
      document.querySelectorAll(".split-amt").forEach((i) => {
        const c = toCents(i.value || 0);
        if (c > 0) { shares[i.dataset.id] = c; sum += c; }
      });
      if (sum !== amount) {
        err.textContent = `Split amounts add up to ${money(sum)}, but the expense is ${money(amount)}.`;
        return;
      }
    }
    const ok = await act(() => store.addExpense({ kind: "expense", desc, amount, payer, date, shares }));
    if (ok) { $("exp-desc").value = ""; $("exp-amount").value = ""; updateSplitHint(); }
  });

  // ---------- Settlements ----------
  function recordSettlement(t) {
    act(() => store.addExpense({
      kind: "settlement",
      desc: `${nameOf(t.from)} paid ${nameOf(t.to)}`,
      amount: t.amount, payer: t.from, date: today(),
      shares: { [t.to]: t.amount },
    }));
  }

  // ---------- Top bar ----------
  $("currency").addEventListener("change", (e) => {
    act(() => store.setCurrency(e.target.value.trim() || "Rs"));
  });

  $("export-btn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = el("a", { href: URL.createObjectURL(blob), download: `hisab-kitab-${today()}.json` });
    a.click();
    URL.revokeObjectURL(a.href);
  });

  $("import-file").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    let data;
    try { data = JSON.parse(await file.text()); } catch (_) {
      showError("That file isn't a valid Hisab-Kitab export.");
      return;
    }
    act(() => store.importAll(data));
  });

  $("reset-btn").addEventListener("click", () => {
    if (confirm("Delete all your people and expenses? This can't be undone.")) act(() => store.reset());
  });

  // ---------- Render ----------
  function render() {
    $("currency").value = state.currency;

    const pl = $("people-list");
    pl.replaceChildren();
    for (const p of state.people) {
      const btn = el("button", { className: "chip-x", title: `Remove ${p.name}`, textContent: "×" });
      btn.addEventListener("click", () => removePerson(p.id));
      pl.append(el("li", { className: "chip" }, el("span", { textContent: p.name }), btn));
    }

    const payer = $("exp-payer");
    const prev = payer.value;
    payer.replaceChildren(...state.people.map((p) => el("option", { value: p.id, textContent: p.name })));
    if (state.people.some((p) => p.id === prev)) payer.value = prev;
    if (!$("exp-date").value) $("exp-date").value = today();
    renderSplitList();

    const bal = balances(state.people, state.expenses);
    const bl = $("balances");
    bl.replaceChildren();
    for (const p of state.people) {
      const v = bal[p.id] || 0;
      const cls = v > 0 ? "pos" : v < 0 ? "neg" : "zero";
      const label = v > 0 ? "gets back" : v < 0 ? "owes" : "settled";
      bl.append(el("li", {},
        el("span", { textContent: p.name }),
        el("span", { className: cls, textContent: v === 0 ? label : `${label} ${money(Math.abs(v))}` })));
    }
    if (!state.people.length) bl.append(el("li", { className: "hint", textContent: "Add people to get started." }));

    const sl = $("settlements");
    sl.replaceChildren();
    const txs = settle(bal);
    for (const t of txs) {
      const btn = el("button", { className: "small", textContent: "Mark paid" });
      btn.addEventListener("click", () => recordSettlement(t));
      sl.append(el("li", {},
        el("span", { textContent: `${nameOf(t.from)} → ${nameOf(t.to)}: ${money(t.amount)}` }), btn));
    }
    if (!txs.length) sl.append(el("li", { className: "hint", textContent: "Everyone is square." }));

    const hb = $("history");
    hb.replaceChildren();
    const sorted = [...state.expenses].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    for (const e of sorted) {
      const split = Object.entries(e.shares).map(([id, c]) => `${nameOf(id)} ${fromCents(c)}`).join(", ");
      const del = el("button", { className: "small ghost", textContent: "Delete" });
      del.addEventListener("click", () => act(() => store.removeExpense(e.id)));
      hb.append(el("tr", { className: e.kind === "settlement" ? "settlement" : "" },
        el("td", { textContent: e.date }),
        el("td", { textContent: e.desc }),
        el("td", { textContent: nameOf(e.payer) }),
        el("td", { className: "num", textContent: money(e.amount) }),
        el("td", { className: "split-cell", textContent: split }),
        el("td", {}, del)));
    }
    $("history-empty").hidden = state.expenses.length > 0;
  }

  (cloud ? startCloud() : startLocal()).catch((err) => showError(err.message || String(err)));
})();
