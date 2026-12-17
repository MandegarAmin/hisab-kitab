// Storage backends. Both expose the same async API and return plain state:
//   { currency, people: [{id, name}], expenses: [{id, kind, desc, amount, payer, date, shares}] }
(function (root) {
  const LOCAL_KEY = "hisab-kitab:v1";
  const uid = () => Math.random().toString(36).slice(2, 10);

  function normalize(s) {
    s = s || {};
    return {
      currency: typeof s.currency === "string" && s.currency ? s.currency : "Rs",
      people: Array.isArray(s.people) ? s.people : [],
      expenses: Array.isArray(s.expenses) ? s.expenses : [],
    };
  }

  // ---------- Local: browser localStorage, no accounts ----------
  function LocalStore(storage) {
    let state = normalize(null);
    const persist = () => storage.setItem(LOCAL_KEY, JSON.stringify(state));
    return {
      mode: "local",
      async load() {
        try { state = normalize(JSON.parse(storage.getItem(LOCAL_KEY))); } catch (_) { state = normalize(null); }
        return state;
      },
      async addPerson(name) { state.people.push({ id: uid(), name }); persist(); },
      async removePerson(id) { state.people = state.people.filter((p) => p.id !== id); persist(); },
      async addExpense(e) { state.expenses.push({ ...e, id: uid() }); persist(); },
      async removeExpense(id) { state.expenses = state.expenses.filter((e) => e.id !== id); persist(); },
      async setCurrency(c) { state.currency = c; persist(); },
      async importAll(data) { state = normalize(data); persist(); },
      async reset() { state = { currency: state.currency, people: [], expenses: [] }; persist(); },
    };
  }

  // ---------- Supabase: per-user rows protected by Row Level Security ----------
  function SupabaseStore(client, userId) {
    const check = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
    const fromRow = (r) => ({
      id: r.id, kind: r.kind, desc: r.description, amount: Number(r.amount),
      payer: r.payer, date: r.date, shares: r.shares,
    });
    const toRow = (e) => ({
      kind: e.kind || "expense", description: e.desc, amount: e.amount,
      payer: e.payer, date: e.date, shares: e.shares,
    });

    return {
      mode: "cloud",
      async load() {
        const [people, expenses, settings] = await Promise.all([
          client.from("people").select("id,name").order("created_at"),
          client.from("expenses").select("*").order("date", { ascending: false }).order("created_at", { ascending: false }),
          client.from("settings").select("currency").maybeSingle(),
        ]);
        return normalize({
          currency: check(settings)?.currency,
          people: check(people),
          expenses: check(expenses).map(fromRow),
        });
      },
      async addPerson(name) { check(await client.from("people").insert({ name })); },
      async removePerson(id) { check(await client.from("people").delete().eq("id", id)); },
      async addExpense(e) { check(await client.from("expenses").insert(toRow(e))); },
      async removeExpense(id) { check(await client.from("expenses").delete().eq("id", id)); },
      async setCurrency(currency) {
        check(await client.from("settings").upsert({ user_id: userId, currency }));
      },
      // Import an exported JSON file: people get new database ids, so remap references.
      async importAll(data) {
        const src = normalize(data);
        const current = await this.load();
        const idMap = {};
        for (const p of current.people) idMap["name:" + p.name.toLowerCase()] = p.id;
        const toInsert = src.people.filter((p) => !idMap["name:" + p.name.toLowerCase()]);
        if (toInsert.length) {
          const rows = check(await client.from("people").insert(toInsert.map((p) => ({ name: p.name }))).select("id,name"));
          for (const r of rows) idMap["name:" + r.name.toLowerCase()] = r.id;
        }
        for (const p of src.people) idMap[p.id] = idMap["name:" + p.name.toLowerCase()];
        const exps = src.expenses
          .filter((e) => idMap[e.payer])
          .map((e) => {
            const shares = {};
            for (const [k, v] of Object.entries(e.shares || {})) if (idMap[k]) shares[idMap[k]] = v;
            return toRow({ ...e, payer: idMap[e.payer], shares });
          });
        if (exps.length) check(await client.from("expenses").insert(exps));
        if (data && data.currency) await this.setCurrency(src.currency);
      },
      async reset() {
        check(await client.from("expenses").delete().eq("user_id", userId));
        check(await client.from("people").delete().eq("user_id", userId));
      },
    };
  }

  const api = { LocalStore, SupabaseStore, normalize };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Store = api;
})(this);
