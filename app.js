(function () {
  const { equalShares, balances, settle, toCents, fromCents } = window.Split;
  const KEY = "hisab-kitab:v1";

  const $ = (id) => document.getElementById(id);
  const el = (tag, props = {}, ...children) => {
    const node = document.createElement(tag);
    Object.assign(node, props);
    for (const c of children) node.append(c);
    return node;
  };
  const uid = () => Math.random().toString(36).slice(2, 10);
  const today = () => new Date().toISOString().slice(0, 10);

  let state = load();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return normalize(JSON.parse(raw));
    } catch (_) { /* fall through */ }
    return { currency: "Rs", people: [], expenses: [] };
  }

  function normalize(s) {
    return {
      currency: typeof s.currency === "string" ? s.currency : "Rs",
      people: Array.isArray(s.people) ? s.people : [],
      expenses: Array.isArray(s.expenses) ? s.expenses : [],
    };
  }

  function save() {
    localStorage.setItem(KEY, JSON.stringify(state));
    render();
  }

  const nameOf = (id) => state.people.find((p) => p.id === id)?.name ?? "(removed)";
  const money = (c) => `${state.currency} ${fromCents(c)}`;

  // ---------- People ----------
  $("person-form").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const name = $("person-name").value.trim();
    if (!name) return;
    if (state.people.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      alertInline(`${name} is already in the list.`);
      return;
    }
    state.people.push({ id: uid(), name });
    $("person-name").value = "";
    save();
  });

  function removePerson(id) {
    const used = state.expenses.some((e) => e.payer === id || id in e.shares);
    if (used) {
      alertInline(`${nameOf(id)} is part of recorded expenses and can't be removed.`);
      return;
    }
    state.people = state.people.filter((p) => p.id !== id);
    save();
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
        row.append(
          el("span", { textContent: p.name }),
          el("input", { type: "number", step: "0.01", min: "0", placeholder: "0.00", className: "split-amt" })
        );
        row.lastChild.dataset.id = p.id;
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

  $("expense-form").addEventListener("submit", (ev) => {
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
    state.expenses.push({ id: uid(), kind: "expense", desc, amount, payer, date, shares });
    $("exp-desc").value = "";
    $("exp-amount").value = "";
    save();
  });

  // ---------- Settlements ----------
  function recordSettlement(t) {
    state.expenses.push({
      id: uid(), kind: "settlement",
      desc: `${nameOf(t.from)} paid ${nameOf(t.to)}`,
      amount: t.amount, payer: t.from, date: today(),
      shares: { [t.to]: t.amount },
    });
    save();
  }

  function removeExpense(id) {
    state.expenses = state.expenses.filter((e) => e.id !== id);
    save();
  }

  // ---------- Top bar ----------
  $("currency").addEventListener("change", (e) => {
    state.currency = e.target.value.trim() || "Rs";
    save();
  });

  $("export-btn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = el("a", { href: URL.createObjectURL(blob), download: `hisab-kitab-${today()}.json` });
    a.click();
    URL.revokeObjectURL(a.href);
  });

  $("import-file").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      state = normalize(JSON.parse(await file.text()));
      save();
    } catch (_) {
      alertInline("That file isn't a valid Hisab-Kitab export.");
    }
    e.target.value = "";
  });

  $("reset-btn").addEventListener("click", () => {
    if (confirm("Delete all people and expenses from this browser?")) {
      state = { currency: state.currency, people: [], expenses: [] };
      save();
    }
  });

  function alertInline(msg) {
    $("expense-error").textContent = msg;
  }

  // ---------- Render ----------
  function render() {
    $("currency").value = state.currency;

    // People chips
    const pl = $("people-list");
    pl.replaceChildren();
    for (const p of state.people) {
      const btn = el("button", { className: "chip-x", title: `Remove ${p.name}`, textContent: "×" });
      btn.addEventListener("click", () => removePerson(p.id));
      pl.append(el("li", { className: "chip" }, el("span", { textContent: p.name }), btn));
    }

    // Payer select
    const payer = $("exp-payer");
    const prev = payer.value;
    payer.replaceChildren(...state.people.map((p) => el("option", { value: p.id, textContent: p.name })));
    if (state.people.some((p) => p.id === prev)) payer.value = prev;
    if (!$("exp-date").value) $("exp-date").value = today();
    renderSplitList();

    // Balances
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

    // Settle up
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

    // History
    const hb = $("history");
    hb.replaceChildren();
    const sorted = [...state.expenses].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    for (const e of sorted) {
      const split = Object.entries(e.shares).map(([id, c]) => `${nameOf(id)} ${fromCents(c)}`).join(", ");
      const del = el("button", { className: "small ghost", textContent: "Delete" });
      del.addEventListener("click", () => removeExpense(e.id));
      const tr = el("tr", { className: e.kind === "settlement" ? "settlement" : "" },
        el("td", { textContent: e.date }),
        el("td", { textContent: e.desc }),
        el("td", { textContent: nameOf(e.payer) }),
        el("td", { className: "num", textContent: money(e.amount) }),
        el("td", { className: "split-cell", textContent: split }),
        el("td", {}, del));
      hb.append(tr);
    }
    $("history-empty").hidden = state.expenses.length > 0;
  }

  render();
})();
