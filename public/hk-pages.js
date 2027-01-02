// Three pages inside the app: Home (only while trying the app without an account), About us and
// Contact us (for everyone). index.html calls HK_PAGES once with what the pages share with the app.
window.HK_PAGES = function (app) {
  var S = app.S, $ = app.$, esc = app.esc, guest = !!window.HK_GUEST, HG = window.HKGuest;
  var cfg = window.HISAB_CONFIG || {}, U = window.HK_I18N.u, main = document.querySelector("main");
  var LAST = "month"; // the tab to go back to from About and Contact

  var ICO = {
    home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
    month: '<circle cx="12" cy="12" r="8"/><path d="M12 4v8l6 4"/>',
    year: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    goals: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
    todo: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5L7.5 11M3.5 18l1.5 1.5L7.5 17"/>',
    khums: '<path d="M12 3v18M5 7h14M8 21h8"/><path d="M5 7l-3 7a3.2 3.2 0 0 0 6 0zM19 7l-3 7a3.2 3.2 0 0 0 6 0z"/>',
    budgets: '<path d="M4 6h16M4 12h10M4 18h6"/><circle cx="18" cy="15" r="3"/>',
    about: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.2"/>',
    contact: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M4 7l8 6 8-6"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    book: '<path d="M12 6c-2-1.6-5-2-8-1.6v13.2c3-.4 6 0 8 1.6 2-1.6 5-2 8-1.6V4.4C17 4 14 4.4 12 6zM12 6v13"/>',
    out: '<path d="M12 4v10M8 10l4 4 4-4M5 19h14"/>',
  };
  var svg = function (n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICO[n] + "</svg>"; };

  /* ---------- places for the pages ---------- */
  (guest ? ["home", "about", "contact"] : ["about", "contact"]).forEach(function (v) {
    var s = document.createElement("section"); s.className = "view hkpg"; s.id = "v-" + v; main.appendChild(s);
  });
  var strip = null;
  if (guest) {
    var tabs = document.querySelector("nav.tabs");
    tabs.classList.add("hkg");
    tabs.insertAdjacentHTML("afterbegin", '<a href="#home" data-v="home">' + svg("home") + "Home</a>");
    tabs.insertAdjacentHTML("beforeend", '<a class="wide" href="#about" data-v="about">' + svg("about") + 'About us</a><a class="wide" href="#contact" data-v="contact">' + svg("contact") + "Contact us</a>");
    strip = document.createElement("div"); strip.className = "hkstrip"; main.insertBefore(strip, main.firstChild);
    // Cards that speak about an account say something else here.
    $("hk-acct").innerHTML = '<h2>Your trial</h2><div class="small">You are trying the app without an account. Your entries are kept only in this browser.</div>' +
      '<div class="row2"><a class="btn pri hkbtn" href="login.html#signup">Create an account</a><a class="btn hkbtn" href="#home">Trial options</a></div>';
    // Another tab of the same browser changed the trial: show that instead of overwriting it later.
    addEventListener("storage", function (e) { if (e.key === HG.DATA) location.reload(); });
  }

  /* ---------- the line above the other tabs ---------- */
  function paintStrip(view) {
    if (view !== "about" && view !== "contact") LAST = view;
    if (!strip) return;
    var ex = HG.hasExamples(S);
    strip.hidden = view === "home" || view === "about" || view === "contact";
    if (strip.dataset.ex === String(ex)) return;
    strip.dataset.ex = String(ex);
    strip.innerHTML = "<span>" + (ex ? "These are example numbers. Try anything you like." : "You are trying the app without an account.") + "</span>" +
      '<span class="r">' + (ex ? '<button type="button" class="linkb" data-g="own">Use my own numbers</button>' : "") + '<a class="linkb" href="login.html#signup">Create an account</a></span>';
  }

  /* ---------- Home ---------- */
  var CURS = [["", "No symbol"], ["$", "$"], ["€", "€"], ["£", "£"], ["C$", "C$"], ["A$", "A$"], ["؋", "؋"], ["﷼", "﷼"], ["Rs", "Rs"], ["₹", "₹"], ["AED", "AED"], ["SAR", "SAR"], ["IQD", "IQD"], ["KWD", "KWD"], ["TRY", "TRY"]];
  var TABS = [
    ["month", "Month", "Log what you spend and see where the month stands."],
    ["year", "Year", "Twelve months side by side, by category."],
    ["goals", "Goals", "Savings goals, an emergency fund, debts and net worth."],
    ["todo", "To-Do", "Bills, renewals and money habits, with reminders."],
    ["khums", "Khums & Zakat", "Choose your Marja and work out what is due, with sources."],
    ["budgets", "Budgets", "Set a limit for each category and see what is left."],
  ];
  var STEPS = [
    ["expense", "Add an expense", "add"],
    ["budget", "Set a budget", "#budgets"],
    ["goal", "Start a goal", "#goals"],
    ["todo", "Add or tick off a task", "#todo"],
  ];

  function nextBill() {
    var t = app.T(), now = app.today();
    return t.tasks.filter(function (x) { return !x.done && x.due && +x.amt > 0; }).map(function (x) { return { n: x.title, d: x.due, a: +x.amt }; })
      .concat(t.subs.filter(function (x) { return x.renew >= now; }).map(function (x) { return { n: x.name, d: x.renew, a: +x.amt }; }))
      .sort(function (a, b) { return a.d.localeCompare(b.d); })[0] || null;
  }
  function tile(label, value, sub) {
    return '<div class="card hktile"><div class="l">' + esc(label) + '</div><div class="v num">' + esc(value) + '</div><div class="small">' + esc(sub) + "</div></div>";
  }
  function bars(now) {
    var ms = [5, 4, 3, 2, 1, 0].map(function (b) { var k = app.addMonths(now, -b); return { k: k, v: app.calc(k).total }; });
    var max = Math.max.apply(null, ms.map(function (m) { return m.v; }));
    if (!max) return '<div class="empty">Your spending for the last six months will show here.</div>';
    return '<div class="hkbars">' + ms.map(function (m) {
      var tip = app.label(m.k) + " · " + app.money(m.v);
      return '<button type="button" data-g="month" data-k="' + m.k + '" aria-label="' + esc(tip) + '"><span class="tip num">' + esc(app.money(m.v)) + '</span><i style="--v:' + Math.max(0.01, m.v / max).toFixed(3) + '"></i><em>' + esc(app.label(m.k).slice(0, 3)) + "</em></button>";
    }).join("") + "</div>";
  }
  function tight(now) {
    var c = app.calc(now), rows = app.cats().map(function (n, i) { return { n: n, a: c.act[i], b: app.bud(n), col: app.col()[i] }; })
      .filter(function (x) { return x.b > 0; }).sort(function (x, y) { return y.a / y.b - x.a / x.b; }).slice(0, 4);
    if (!rows.length) return '<div class="empty">Set a budget and the categories closest to their limit will show here.</div>';
    return rows.map(function (x) {
      var over = x.a > x.b;
      return '<div class="hkmeter"><span class="n">' + esc(U(x.n)) + '</span><span class="num small">' + esc(app.money(x.a) + " / " + app.money(x.b)) + '</span><span class="bar"><span style="width:' + Math.min(100, x.a / x.b * 100).toFixed(1) + "%;background:" + (over ? "var(--bad)" : esc(x.col)) + '"></span></span>' + (over ? '<span class="pill p-bad">Over budget</span>' : "") + "</div>";
    }).join("");
  }
  function home() {
    var now = app.today().slice(0, 7), c = app.calc(now), ex = HG.hasExamples(S), did = HG.own(S), bud = app.cats().reduce(function (a, n) { return a + app.bud(n); }, 0);
    var bill = nextBill(), done = STEPS.filter(function (s) { return did[s[0]]; }).length, cur = HG.meta().cur || "";
    var any = HG.worthKeeping(S);
    $("v-home").innerHTML =
      '<div class="hkhero"><div><h1>' + (ex ? "Take a look around" : "Your own numbers") + "</h1><p>" +
        (ex ? "Every tab works, and it is filled with example numbers so you can see what it does. Change anything you like." : "Everything you enter here is yours. Create an account when you want to keep it and use it on other devices.") +
        '</p><div class="acts2"><button type="button" class="btn pri" data-g="' + (ex ? "own" : "add") + '">' + (ex ? "Use my own numbers" : "Add an expense") + '</button><a class="btn hkbtn" href="login.html#signup">Create an account</a></div></div>' +
        '<p class="hknote">' + svg("lock") + "<span>Your entries stay in this browser. We can't see them.</span></p></div>" +

      '<div class="hktiles">' +
        tile("Spent this month", app.money(c.total), bud ? app.pct(c.total / bud) + " of budget" : "No budgets set") +
        tile("Money left over", app.money(c.left), "Income minus spending") +
        tile("Savings rate", app.pct(c.rate), "Share of income you keep") +
        (bill ? tile("Next bill", app.money(bill.a), U(bill.n) + " · " + app.dueLabel(bill.d)) : tile("Next bill", "–", "Nothing due")) +
      "</div>" +

      '<div class="hk2"><div class="card"><h2>Spending, last six months</h2>' + bars(now) + '</div><div class="card"><h2>Closest to the limit</h2>' + tight(now) + "</div></div>" +

      '<div class="card"><div class="tothead"><h2>Try these</h2><span class="small num">' + done + " / " + STEPS.length + '</span></div><div class="hksteps">' + STEPS.map(function (s) {
        var on = did[s[0]], inner = '<i class="' + (on ? "on" : "") + '">' + (on ? svg("check") : "") + "</i><span>" + s[1] + "</span>" + (on ? '<span class="small">Done</span>' : '<b aria-hidden="true">›</b>');
        return s[2] === "add" ? '<button type="button" data-g="add">' + inner + "</button>" : '<a href="' + s[2] + '">' + inner + "</a>";
      }).join("") + "</div></div>" +

      '<h2 class="hkh">What is in the app</h2><div class="hkcards">' + TABS.map(function (t) {
        return '<a class="card" href="#' + t[0] + '"><i>' + svg(t[0]) + "</i><b>" + esc(t[1]) + "</b><span>" + esc(t[2]) + "</span></a>";
      }).join("") + "</div>" +

      '<div class="hk2"><div class="card"><h2>What an account adds</h2><ul class="hkticks">' +
        ["Your records on your phone and your computer", "Your records are safe if this browser is cleared", "A profile with your name, picture and currency", "What you entered here can move in with you"].map(function (x) { return "<li>" + svg("check") + "<span>" + x + "</span></li>"; }).join("") +
        '</ul><div class="row2"><a class="btn pri hkbtn" href="login.html#signup">Create an account</a><a class="btn hkbtn" href="login.html">Sign in</a></div></div>' +
      '<div class="card"><h2>Trial options</h2><label class="hkf">Currency symbol<select id="hkcur">' + CURS.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (x[0] === cur ? " selected" : "") + ">" + esc(x[1]) + "</option>"; }).join("") + "</select></label>" +
        '<div class="row2">' + (ex ? '<button type="button" class="btn" data-g="own">Use my own numbers</button>' : any ? "" : '<button type="button" class="btn" data-g="examples">Show example numbers</button>') +
        '<button type="button" class="btn dan" data-g="end">End the trial…</button></div>' +
        '<div class="delbox" id="hkend" hidden><div>This removes everything you entered in this browser.</div><div class="r"><button type="button" class="btn dan" data-g="erase">Erase and leave</button><button type="button" class="btn" data-g="stay">Cancel</button></div></div>' +
        '<p class="small">On a shared computer, end the trial when you finish. After 30 days without a visit, your entries are erased the next time the app opens.</p></div></div>' +

      foot();
  }
  function foot() {
    return '<nav class="hkfoot" aria-label="More"><a href="#about">About us</a><a href="#contact">Contact us</a></nav>';
  }

  // Swap what the app holds without replacing the object the other tabs point at.
  function load(next) { Object.keys(S).forEach(function (k) { delete S[k]; }); Object.assign(S, next); app.cache(); app.render(); }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-g]"); if (!b || !guest) return;
    var g = b.dataset.g;
    if (g === "own") { var had = JSON.parse(JSON.stringify(S)); load(HG.ownOnly(S)); app.toast("Example numbers removed", function () { load(had); }); scrollTo(0, 0); }
    else if (g === "examples") { var s = HG.sample(); s.settings.cats = S.settings.cats; s.settings.lang = S.settings.lang; load(s); scrollTo(0, 0); }
    else if (g === "add") app.addExpense();
    else if (g === "month") { app.setMonth(b.dataset.k); location.hash = "month"; }
    else if (g === "end") { $("hkend").hidden = false; $("hkend").scrollIntoView({ block: "nearest" }); }
    else if (g === "stay") $("hkend").hidden = true;
    else if (g === "erase") { HG.erase(); location.replace("login.html"); }
  });
  document.addEventListener("change", function (e) {
    if (e.target.id !== "hkcur") return;
    HG.setMeta({ cur: e.target.value }); window.HK_CUR = e.target.value; app.render(); $("hkcur").focus();
  });

  /* ---------- About us ---------- */
  function head(title, lead) {
    return (guest ? "" : '<a class="linkb hkback" href="#' + LAST + '">Back to the app</a>') + '<header class="hkhead"><h1>' + title + "</h1><p>" + lead + "</p></header>";
  }
  function about() {
    var point = function (i, t, d) { return '<div class="card hkpoint"><i>' + svg(i) + "</i><h2>" + t + "</h2><p>" + d + "</p></div>"; };
    $("v-about").innerHTML = head("About us", "Hisab-Kitab is a calm place to keep your accounts: what comes in, what goes out, what you owe and what you are saving for.") +
      '<div class="card hkname"><div><b lang="fa" dir="rtl">حساب</b><span>Hisab: reckoning</span></div><div><b lang="fa" dir="rtl">کتاب</b><span>Kitab: book</span></div><p>Together they are the everyday words for keeping accounts. We built the app for households that want one clear book for daily spending, long-term goals and religious dues.</p></div>' +
      '<h2 class="hkh">What we hold ourselves to</h2><div class="hkpoints">' +
        point("lock", "Your records are private", "Other users can't see your records. The app administrator can open an account's records to help with a problem, and every time is written in a log.") +
        point("khums", "Rulings come with their source", "Khums and Zakat follow the Marja you choose, and each ruling points to where it was published. Where we found no ruling, the app says so. It gives information, not a fatwa.") +
        point("about", "Honest numbers", "A price you typed is shown as yours and a market price as a market price. The app doesn't guess one and call it the other.") +
        point("out", "You can always leave", "Download everything saved in your account, or delete the account and its records, from Manage account. There are no ads and no trackers.") +
      "</div>" +
      '<div class="card hkcta"><div><h2>' + (guest ? "Like what you see?" : "Something we could do better?") + "</h2><p>" + (guest ? "An account keeps your records and lets you open them on any device." : "Tell us what is missing, wrong or hard to use.") + '</p></div><div class="row2">' +
        (guest ? '<a class="btn pri hkbtn" href="login.html#signup">Create an account</a>' : "") + '<a class="btn hkbtn' + (guest ? "" : " pri") + '" href="#contact">Contact us</a></div></div>';
  }

  /* ---------- Contact us ---------- */
  var TOPICS = [["question", "A question"], ["problem", "Something isn't working"], ["idea", "An idea"], ["ruling", "A Khums or Zakat ruling"], ["privacy", "My account or privacy"], ["other", "Something else"]];
  var FAQ = [
    ["Where are my trial entries kept?", "Only in this browser. Create an account and sign in here, and the app offers to move them in."],
    ["I forgot my password.", "On the sign-in page, type your email and choose Forgot password. A reset link is sent to you."],
    ["How do I delete my account?", "Open the menu at the top, choose Manage account, then Delete my account. It removes your records for good."],
    ["Can the app give me a fatwa?", "No. It shows published rulings and does the arithmetic. For your own case, ask the office of your Marja."],
  ];
  function contact() {
    var box = $("v-contact");
    if (box.firstChild) { var k = box.querySelector(".hkback"); if (k) k.href = "#" + LAST; return; } // keep what is being typed
    var d = cfg.contact || {}, mail = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(d.email || "") ? d.email : "", tel = String(d.phone || "").trim();
    box.innerHTML = head("Contact us", "Ask a question, report a problem or suggest an idea. We reply by email.") +
      '<div class="hk2 hkcontact"><form class="card" id="hkform" novalidate>' +
        '<label class="hkf">What is it about?<select id="hkc-topic">' + TOPICS.map(function (t) { return '<option value="' + t[0] + '">' + t[1] + "</option>"; }).join("") + "</select></label>" +
        '<div class="hkrow"><label class="hkf">Your name (optional)<input id="hkc-name" maxlength="80" autocomplete="name"></label>' +
        '<label class="hkf">Your email<input id="hkc-email" type="email" dir="ltr" maxlength="200" autocomplete="email" required value="' + esc(window.HK_EMAIL || "") + '"></label></div>' +
        '<label class="hkf">Your message<textarea id="hkc-msg" maxlength="3000" rows="7" required aria-describedby="hkc-hint"></textarea></label>' +
        '<p class="small" id="hkc-hint">Please leave out passwords and bank or card numbers.</p>' +
        '<label class="hkhp" aria-hidden="true">Website<input id="hkc-web" tabindex="-1" autocomplete="off"></label>' +
        '<div class="err" id="hkc-err" role="alert"></div><button type="submit" class="btn pri" id="hkc-go">Send message</button></form>' +
      '<div class="hkside">' + (mail || tel ? '<div class="card"><h2>Reach us directly</h2>' + (mail ? '<p><a dir="ltr" href="mailto:' + esc(mail) + '">' + esc(mail) + "</a></p>" : "") + (tel ? '<p><a dir="ltr" href="tel:' + esc(tel.replace(/[^\d+]/g, "")) + '">' + esc(tel) + "</a></p>" : "") + "</div>" : "") +
        '<div class="card"><h2>Quick answers</h2>' + FAQ.map(function (q) { return "<details><summary>" + q[0] + "</summary><p>" + q[1] + "</p></details>"; }).join("") + "</div></div></div>";
    $("hkform").onsubmit = send;
  }
  async function send(e) {
    e.preventDefault();
    var err = $("hkc-err"), go = $("hkc-go"), email = $("hkc-email").value.trim(), msg = $("hkc-msg").value.trim();
    var bad = function (id, t) { err.textContent = t; $(id).setAttribute("aria-invalid", "true"); $(id).focus(); };
    ["hkc-email", "hkc-msg"].forEach(function (id) { $(id).removeAttribute("aria-invalid"); }); err.textContent = "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad("hkc-email", "Enter a valid email address, so we can reply.");
    if (msg.length < 10) return bad("hkc-msg", "Write a little more, so we can help.");
    go.disabled = true;
    try {
      var r = await fetch("/api/contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ topic: $("hkc-topic").value, name: $("hkc-name").value.trim(), email: email, message: msg, website: $("hkc-web").value }) });
      var j = {}; try { j = await r.json(); } catch (x) { /* not JSON */ }
      if (!r.ok) { err.textContent = j.error || "Couldn't send your message. Please try again later."; return; }
      var f = $("hkform");
      f.innerHTML = '<div class="hksent" tabindex="-1" role="status"><i>' + svg("check") + "</i><h2>Message sent</h2><p>Thank you. We'll reply to your email.</p></div>";
      f.onsubmit = null; f.firstChild.focus();
    } catch (x) { err.textContent = "Couldn't connect. Check your internet and try again."; }
    finally { go.disabled = false; }
  }

  return {
    views: guest ? ["home", "about", "contact"] : ["about", "contact"],
    start: guest ? "home" : "month",
    strip: paintStrip,
    render: function (v) { ({ home: home, about: about, contact: contact })[v](); },
  };
};
