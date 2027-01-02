// Trying the app without an account.
//
// A visitor gets the whole app, with example numbers to look at, and nothing they type leaves the
// browser: no database client is created and the app keeps its data in this browser's localStorage,
// under the account name "guest". Load this file in <head> before hk-cloud.js, which decides
// whether the page belongs to an account, to a visitor, or to the sign-in page.
//
//   "hk-guest"            { active, at, cur }   trying now? last visit, currency symbol
//   "mexp2027-v1:guest"   the app's data, in the same shape as an account's copy on this device
//
// Every example entry has an id that starts with "ex-", so the examples can be taken out again
// without touching what the visitor added, and only the visitor's own entries reach an account.
(function () {
  var META = "hk-guest", UID = "guest", DATA = "mexp2027-v1:" + UID, KEEP_DAYS = 30;
  var memory = null; // the details when storage is blocked: the trial lasts until the page closes

  function read(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function meta() { var m = read(META) || memory; return m && typeof m === "object" ? m : {}; }
  function setMeta(change) { memory = Object.assign({}, meta(), change); write(META, memory); }

  function erase() {
    memory = null;
    try {
      Object.keys(localStorage).forEach(function (k) { if (k === META || k.indexOf(DATA) === 0) localStorage.removeItem(k); });
      localStorage.removeItem("hk-calc"); // the calculator's history
    } catch (e) { /* storage blocked: nothing was kept */ }
  }
  // Money details shouldn't stay for ever on a computer that may be shared.
  (function () { var at = meta().at; if (at && Date.now() - at > KEEP_DAYS * 864e5) erase(); })();

  /* ---------- example numbers ---------- */
  var two = function (n) { return String(n).padStart(2, "0"); };
  var dayOf = function (d) { return d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate()); };
  var BUDGETS = { Groceries: 450, Gas: 120, Car: 130, Restaurant: 120, "Clothing/Gifts/Body & Face Hygiene": 120, Entertainment: 60, "Housing & Accessories": 1200, Utilities: 160, Gym: 35, "Health Care": 60, "Sadaqa & Infaq": 100, "Unexpected Expenses": 100, Saving: 500 };
  var SPEND = [ // category, description, amount, day of a 28-day month, payment, how much it varies
    ["Housing & Accessories", "Rent", 1150, 1, "Bank Transfer", 0],
    ["Groceries", "Weekly groceries", 98.4, 3, "Debit Card", 1],
    ["Gas", "Fuel", 46, 5, "Debit Card", 1],
    ["Gym", "Gym membership", 35, 6, "Credit Card", 0],
    ["Utilities", "Electricity and water", 94, 8, "Bank Transfer", 1],
    ["Groceries", "Weekly groceries", 104.75, 10, "Debit Card", 1],
    ["Restaurant", "Dinner with family", 68.5, 12, "Credit Card", 1],
    ["Saving", "Monthly saving", 450, 13, "Bank Transfer", 0],
    ["Utilities", "Internet", 45, 14, "Credit Card", 0],
    ["Car", "Car insurance", 110, 15, "Bank Transfer", 0],
    ["Groceries", "Weekly groceries", 91.2, 17, "Debit Card", 1],
    ["Sadaqa & Infaq", "Charity", 80, 18, "Cash", 0],
    ["Entertainment", "Cinema", 32, 20, "Credit Card", 1],
    ["Gas", "Fuel", 49.5, 21, "Debit Card", 1],
    ["Clothing/Gifts/Body & Face Hygiene", "Birthday gift", 74, 22, "Credit Card", 1],
    ["Restaurant", "Lunch with friends", 57, 24, "Credit Card", 1],
    ["Groceries", "Weekly groceries", 112.3, 25, "Debit Card", 1],
    ["Health Care", "Pharmacy", 24.6, 26, "Cash", 1],
  ];
  var VARY = [1, 0.93, 1.16, 0.88, 1.07, 0.97];

  // Six months up to today. Early in a month its days are squeezed into the ones that have passed.
  function sample(now) {
    now = now || new Date();
    var today = dayOf(now), y = now.getFullYear(), m = now.getMonth();
    var month = function (back) { return dayOf(new Date(y, m - back, 1)).slice(0, 7); };
    var later = function (n) { return dayOf(new Date(y, m, now.getDate() + n)); };
    var S = { settings: { budgets: Object.assign({}, BUDGETS), pay: ["Cash", "Debit Card", "Credit Card", "Bank Transfer", "Mobile Pay", "Other"], presetsCleared: true }, months: {} };
    for (var b = 5; b >= 0; b--) {
      var k = month(b), f = VARY[b], last = b ? 28 : Math.min(28, now.getDate());
      var tx = SPEND.map(function (s, i) {
        var t = { id: "ex-" + k + "-" + two(i), cat: s[0], date: k + "-" + two(Math.max(1, Math.ceil(s[3] * last / 28))), desc: s[1], amt: Math.round(s[2] * (s[5] ? f : 1) * 100) / 100, pay: s[4], note: "" };
        if (s[0] === "Saving") t.goal = "ex-safety";
        return t;
      });
      if (b === 2) tx.push({ id: "ex-" + k + "-x", cat: "Unexpected Expenses", date: k + "-19", desc: "Phone repair", amt: 139, pay: "Credit Card", note: "" });
      S.months[k] = { inc: 3600, oth: b % 3 === 1 ? 250 : 0, tx: tx };
    }
    S.goals = {
      goals: [
        { id: "ex-safety", name: "Emergency fund", target: 9000, start: 2400, date: month(-9), color: "#ff4f00", kind: "ef", created: month(5), contrib: [] },
        { id: "ex-trip", name: "Family trip", target: 2400, start: 300, date: month(-7), color: "#0284c7", kind: "", created: month(5),
          contrib: [3, 2, 1].map(function (b) { return { id: "ex-c" + b, date: month(b) + "-27", amt: 220, note: "" }; }) },
      ],
      debts: [{ id: "ex-car", name: "Car loan", bal: 5200, rate: 5.9, min: 0, term: 26 }],
      nw: {},
    };
    for (var n = 5; n >= 0; n--) S.goals.nw[month(n)] = {
      a: [{ n: "Bank account", v: 6100 - n * 240 }, { n: "Car", v: 8200 }],
      l: [{ n: "Car loan", v: 5200 + n * 185 }],
    };
    S.todo = {
      tasks: [
        { id: "ex-t1", title: "Pay the electricity bill", due: later(3), repeat: "m", prio: "h", amt: 94, cat: "Utilities", log: true, note: "", done: false, doneAt: "" },
        { id: "ex-t2", title: "Compare car insurance prices", due: later(9), repeat: "", prio: "m", amt: 0, cat: "", log: false, note: "", done: false, doneAt: "" },
        { id: "ex-t3", title: "Call the bank about fees", due: today, repeat: "", prio: "l", amt: 0, cat: "", log: false, note: "", done: false, doneAt: "" },
      ],
      subs: [
        { id: "ex-s1", name: "Music", amt: 10.99, cycle: "m", renew: later(6), trial: "", cat: "Entertainment" },
        { id: "ex-s2", name: "Cloud storage", amt: 29.99, cycle: "y", renew: later(48), trial: "", cat: "Utilities" },
      ],
      wish: [{ id: "ex-w1", name: "New headphones", price: 120, added: later(-9), status: "", decided: "", sent: false }],
      setaside: [{ id: "ex-a1", name: "Car service", amt: 360, due: later(150), cat: "Car", saved: 120, months: {} }],
    };
    return S;
  }

  // The examples are saved in English and shown in the chosen language, like the built-in categories.
  function translateExamples() {
    var saved = window.HK_STRINGS && window.HK_STRINGS.SAVED; if (!saved) return;
    var s = sample(), add = function (x) { if (saved.indexOf(x) < 0) saved.push(x); };
    SPEND.forEach(function (x) { add(x[1]); }); add("Phone repair");
    s.goals.goals.concat(s.goals.debts, s.todo.subs, s.todo.wish, s.todo.setaside).forEach(function (x) { add(x.name); });
    s.todo.tasks.forEach(function (x) { add(x.title); });
  }

  /* ---------- telling the examples from the visitor's own entries ---------- */
  var isEx = function (x) { return !!x && /^ex-/.test(String(x.id)); };
  var list = function (o, k) { return o && Array.isArray(o[k]) ? o[k] : []; };
  function hasExamples(S) {
    return Object.keys(S.months || {}).some(function (k) { return list(S.months[k], "tx").some(isEx); }) ||
      list(S.goals, "goals").concat(list(S.goals, "debts"), list(S.todo, "tasks"), list(S.todo, "subs"), list(S.todo, "wish"), list(S.todo, "setaside")).some(isEx);
  }
  // A copy without the examples. What the visitor added or changed stays.
  function ownOnly(S) {
    var o = JSON.parse(JSON.stringify(S || {})), had = hasExamples(o), titles = {};
    o.months = o.months || {}; o.settings = o.settings || {};
    if (!had) return o;
    sample().todo.tasks.forEach(function (t) { titles[t.title] = 1; });
    Object.keys(o.months).forEach(function (k) {
      var m = o.months[k] || {}, ex = list(m, "tx").some(isEx);
      m.tx = list(m, "tx").filter(function (t) { return !isEx(t) && !(t.note === "From To-Do" && titles[t.desc]); });
      if (ex) { if (+m.inc === 3600) m.inc = 0; if (+m.oth === 250) m.oth = 0; }
      m.tx.forEach(function (t) { if (/^ex-/.test(t.goal || "")) delete t.goal; });
      if (!m.tx.length && !+m.inc && !+m.oth) delete o.months[k];
    });
    var b = o.settings.budgets || {};
    Object.keys(b).forEach(function (c) { if (b[c] === BUDGETS[c]) b[c] = 0; });
    if (o.goals) {
      ["goals", "debts"].forEach(function (k) { o.goals[k] = list(o.goals, k).filter(function (x) { return !isEx(x); }); });
      Object.keys(o.goals.nw || {}).forEach(function (k) {
        var a = o.goals.nw[k] && list(o.goals.nw[k], "a");
        if (a && a.length === 2 && a[0].n === "Bank account" && a[1].n === "Car" && +a[1].v === 8200) delete o.goals.nw[k];
      });
    }
    if (o.todo) {
      ["tasks", "subs", "wish", "setaside"].forEach(function (k) { o.todo[k] = list(o.todo, k).filter(function (x) { return !isEx(x); }); });
      o.todo.history = list(o.todo, "history").filter(function (h) { return !titles[h.title]; });
    }
    return o;
  }
  function filled(o) { return !!o && typeof o === "object" && Object.keys(o).some(function (k) { return Array.isArray(o[k]) ? o[k].length : o[k] && typeof o[k] === "object" && Object.keys(o[k]).length; }); }
  // What the visitor has done themselves, for the "Try these" list and to know if there is anything to keep.
  function own(S) {
    var o = ownOnly(S), b = o.settings.budgets || {};
    return {
      expense: Object.keys(o.months).some(function (k) { return list(o.months[k], "tx").length; }),
      income: Object.keys(o.months).some(function (k) { return +o.months[k].inc || +o.months[k].oth; }),
      budget: Object.keys(b).some(function (c) { return +b[c] > 0; }),
      goal: list(o.goals, "goals").length + list(o.goals, "debts").length > 0 || filled(o.goals && { nw: o.goals.nw }),
      todo: list(S.todo, "history").length + list(o.todo, "tasks").length + list(o.todo, "subs").length + list(o.todo, "wish").length + list(o.todo, "setaside").length > 0,
      khums: filled(o.khums),
    };
  }
  // Ticking an example task is worth a tick on the list, but leaves nothing to keep.
  function worthKeeping(S) { var o = ownOnly(S), w = own(o); return Object.keys(w).some(function (k) { return w[k]; }); }

  /* ---------- starting, and moving to an account ---------- */
  // True when this page should open as a trial. askedFor: the visitor just pressed "Try it".
  function begin(askedFor) {
    if (!askedFor && !meta().active) return false;
    setMeta({ active: true, at: Date.now() });
    if (!read(DATA)) write(DATA, sample());
    translateExamples();
    return true;
  }
  // Someone signed in. Keep the entries for the offer below, but stop opening the trial, or a
  // signed-out account holder would land on example numbers instead of the sign-in page.
  function pause() { if (meta().active) setMeta({ active: false }); }

  // The trial's own entries as rows for the "documents" table, all saved in one request.
  function rows(S, userId) {
    var o = ownOnly(S), at = new Date().toISOString(), out = [];
    var add = function (key, data) { out.push({ user_id: userId, key: key, data: data, updated_at: at }); };
    add("settings", o.settings);
    if (o.goals) add("goals", o.goals);
    if (o.todo) add("todo", o.todo);
    if (filled(o.khums)) add("khums", o.khums);
    Object.keys(o.months).forEach(function (k) { if (/^\d{4}-(0[1-9]|1[0-2])$/.test(k)) add("m-" + k, o.months[k]); });
    return out;
  }
  // Only an account with nothing in it yet is offered the entries, so a trial can't overwrite real records.
  function accountIsNew(docs) {
    return docs.every(function (d) {
      if (d.key === "profile") return true;
      if (d.key !== "settings") return false;
      var b = (d.data && d.data.budgets) || {};
      return !Object.keys(b).some(function (c) { return +b[c] > 0; });
    });
  }

  async function offer(client, user) {
    var S = read(DATA);
    if (!S || !worthKeeping(S)) { if (S) erase(); return; }
    var r = await client.from("documents").select("key,data").eq("user_id", user.id);
    if (r.error || !accountIsNew(r.data)) return;
    var box = document.createElement("div");
    box.className = "scrim show"; box.id = "hkmove";
    box.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="hkmove-t"><div class="grab"></div>' +
      '<h2 id="hkmove-t">Keep what you entered?</h2>' +
      "<p>You tried the app in this browser before signing in. Your own entries can move into this account. The example numbers stay behind.</p>" +
      '<p class="small">If someone else tried the app on this computer, choose Start empty.</p>' +
      '<div class="err" role="alert"></div>' +
      '<div class="acts"><button type="button" class="btn" data-m="no">Start empty</button><button type="button" class="btn pri" data-m="yes">Keep my entries</button></div></div>';
    document.body.appendChild(box);
    box.querySelector('[data-m="yes"]').focus();
    box.onclick = async function (e) {
      var b = e.target.closest("[data-m]"); if (!b) return;
      if (b.dataset.m === "no") { erase(); box.remove(); return; }
      b.disabled = true; box.querySelector(".err").textContent = "";
      var res;
      try { res = await client.from("documents").upsert(rows(S, user.id), { onConflict: "user_id,key" }); } catch (err) { res = { error: err }; }
      if (res.error) { b.disabled = false; box.querySelector(".err").textContent = "Couldn't move your entries. They are still in this browser. Please try again."; return; }
      var cur = meta().cur;
      if (cur && !(user.user_metadata || {}).currency) try { await client.auth.updateUser({ data: { currency: cur } }); } catch (err) { /* can be set in Manage account */ }
      write("mexp2027-v1:" + user.id, ownOnly(S));
      erase();
      location.reload();
    };
  }

  window.HKGuest = {
    UID: UID, DATA: DATA, KEEP_DAYS: KEEP_DAYS,
    meta: meta, setMeta: setMeta, begin: begin, pause: pause, erase: erase, offer: offer,
    sample: sample, hasExamples: hasExamples, ownOnly: ownOnly, own: own, worthKeeping: worthKeeping, rows: rows, accountIsNew: accountIsNew,
  };
})();
