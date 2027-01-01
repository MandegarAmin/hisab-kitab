// Khums & Zakat, the Marja part of the page: choosing, the directory, coverage, comparing, following another jurist on a
// precaution, finding a ruling, and the labels that say whose rulings a figure follows. ui.js calls this once.
window.HK_KZ_MARJA = function (u) {
  "use strict";
  var app = u.app, esc = app.esc, C = u.C, J = u.J, M = u.M, t = u.t, th = u.th, dig = u.dig, day = u.day, K = u.K, F = u.F, note = u.note, btn = u.btn, idA = u.idA, query = "";
  var nowIso = function () { return new Date().toISOString(); };
  var full = function (m) { return m ? m[u.fa() ? "fa" : "en"] : ""; }, short = function (m) { return m ? m.short[u.fa() ? 1 : 0] : ""; };
  function name(id) { return full(J.find(id)) || t("No Marja chosen"); }
  var STAT = { living: ["Living", "p-ok"], deceased: ["Deceased", "p-none"], unverified: ["Under review", "p-warn"] }, CPILL = { full: "p-ok", part: "p-warn", wait: "p-none", none: "p-none" };
  function stat(m) { var s = STAT[m.status]; return '<span class="pill ' + s[1] + '">' + t(s[0]) + "</span>"; }
  function cover(s) { return '<span class="pill ' + CPILL[s] + '">' + t(J.COVER[s]) + "</span>"; }
  // Figures from before this choice existed were all worked out with Ayatollah al-Sistani's rulings.
  function used() { var k = K(); return ["snaps", "pay", "assets", "zakat", "kaf", "fid", "radd", "nadhr", "past"].some(function (n) { return k[n].length; }) || !!k.profile.job || Object.keys(k.fitra).length > 0; }
  var asked = function () { return C.id || C.unsure; };

  /* ---------- labels ---------- */
  function line() { return C.id ? t("Calculations based on the jurisprudential rulings of {0}", name(C.id)) : t("No Marja chosen"); }
  function basis() { var R = C.R; return '<div class="kzbasis"><b>' + esc(line()) + "</b>" + (C.id ? '<div class="small">' + t("Rulings version {0}.", dig(String(R.VERSION || "–").slice(0, 10))) + " " + t("Anything saved or paid under another Marja says so.") + "</div>" : "") + "</div>"; }
  function suffix(id) { return id && id !== C.id ? " · " + short(J.find(id)) : ""; }
  function chip(id) { var m = J.find(id || J.SISTANI); return m ? '<span class="pill p-none">' + esc(t("Rulings of {0}", short(m))) + "</span>" : ""; }
  function savedBy(id, kind) { var m = J.find(id || J.SISTANI); if (!m) return ""; if (!kind) return chip(m.id); return '<div class="small">' + esc(t("Worked out with the rulings of {0}.", full(m))) + (m.id !== C.id ? " " + t("This saved figure stays as it was. To use your current Marja, save a new calculation.") : "") + "</div>"; }
  function csvHead() { return [[t("Marja al-Taqlid"), name(C.id)], [t("Rulings version"), C.R.VERSION || ""], [line()]]; }
  function payMarja(d, x, m) { var s = d.for === "khums" ? m.snap && (m.snap.marja || J.SISTANI) : d.for === "fitra" ? m.fitraHeld && m.fitraHeld.m : x && x.held && x.held.m; return s || C.id || J.SISTANI; }

  /* ---------- "not verified" messages ---------- */
  var office = function (m) { return m && m.site ? '<a class="btn" href="' + esc(m.site) + '" target="_blank" rel="noopener">' + t("Official website") + "</a>" : ""; };
  function bare() { return '<div class="kznote warn">' + t(C.id ? "This ruling has not yet been verified for your selected Marja al-Taqlid. Please consult the official office of your Marja." : "Choose your Marja al-Taqlid first. Nothing is worked out until then.") + "</div>"; }
  function bar(mod) { return '<div class="card kzcard">' + bare() + '<div class="kzbtns">' + (C.id ? office(C.me) + btn("nav", "See what is covered", "btn", ' data-to="kz-marja"') : btn("marja", "Choose my Marja", "btn pri")) + "</div>" + (C.id ? '<div class="small">' + t("You can still keep and record payments here. No other scholar's ruling is used in its place.") + "</div>" : "") + "</div>"; }

  /* ---------- the section ---------- */
  function sec() {
    var h = u.sec("marja", "My Marja al-Taqlid", "مرجع تقلید من", "Every calculation in this tab follows the Marja you choose here. Your choice is kept with your private entries and isn't shown to other users.", C.id ? btn("marja", "Change", "secb") : "");
    if (!C.id) {
      var old = used() && !C.unsure;
      h += '<div class="card kzcard">' + (C.unsure ? '<b>' + t("You haven't chosen a Marja yet.") + "</b>" + guidance() : "<b>" + t(old ? "Is Ayatollah al-Sistani your Marja?" : "Who is your Marja al-Taqlid?") + '</b><div class="small">' + t(old ? "So far this tab used his rulings for everyone. What you saved stays, marked with his name. Confirm once, or choose someone else." : "Khums, zakat and the other duties differ between scholars, so nothing is worked out until you choose.") + "</div>") +
        '<div class="kzbtns">' + (old ? btn("marjayes", "Yes, I follow him", "btn pri") : "") + btn("marja", old ? "Choose someone else" : "Choose my Marja", old ? "btn" : "btn pri") + (C.unsure ? "" : btn("marjaunsure", "I'm not sure")) + "</div></div>";
      return h + "</section>";
    }
    var m = C.me, c = J.coverage(m.id);
    h += '<div class="card kzcard"><div class="kzhead"><div><div class="kzname">' + esc(full(m)) + "</div>" + (u.fa() ? "" : '<div class="kzfa" lang="fa" dir="rtl" style="white-space:normal">' + esc(m.fa) + "</div>") + "</div>" + cover(c.status) + "</div>";
    h += '<div class="small">' + esc(line()) + ". " + (c.calc ? t("Rulings version {0}.", dig(String(C.R.VERSION || "–").slice(0, 10))) : "") + "</div>";
    if (!c.calc) h += '<div class="kznote warn">' + t("The app has no verified rulings from him yet, so it doesn't work anything out. Your entries and payments are kept. Please ask his office.") + "</div>";
    else if (c.unchecked) h += '<div class="small">' + t("These summaries have not all been checked by a scholar yet. Each one links to its official source.") + "</div>";
    if (m.status === "deceased") h += '<div class="kznote">' + t("He has died. Whether you may go on following him, and in what, is decided by a living Marja. Ask the office of one.") + "</div>";
    if (failed) h += '<div class="kznote warn">' + t("The latest rulings couldn't be loaded, so the ones built into the app are in use. Check your connection.") + "</div>";
    h += u.details("mcov", "What is covered", covTable(c));
    var rf = C.refs, l = Object.keys(rf); if (l.length) h += u.details("mref", t("Points where you follow someone else ({0})", dig(l.length)), l.map(function (r) { var ok = C.R.refs[r]; return '<div class="kzrow"><span class="t">' + esc(topic(r)) + '</span><span class="v">' + esc(short(J.find(rf[r]))) + '</span><span class="w">' + t(ok ? "His verified ruling is used for this one point." : "The app has no verified ruling from him on this, so figures still keep to your own Marja's precaution. Ask his office.") + '</span><span class="b">' + btn("referoff", "Stop", "sbtn", idA(r)) + "</span></div>"; }).join(""));
    var log = K().mlog.slice().reverse(); if (log.length > 1 || (log[0] && log[0].from)) h += u.details("mlog", "Earlier choices", "<div>" + log.map(function (x) { return '<div class="small">' + day(String(x.at).slice(0, 10)) + ": " + esc(x.to ? name(x.to) : t("Not sure")) + "</div>"; }).join("") + '</div><div class="small">' + t("What you saved or paid under an earlier choice keeps that Marja's name and result.") + "</div>");
    h += '<div class="kzbtns">' + office(m) + btn("compare", "Compare rulings") + btn("refer", "Follow someone else on a precaution") + "</div>";
    return h + '<div class="small">' + t("The app doesn't say who is most learned, and choosing here doesn't make following someone religiously valid. That is between you and the scholars you ask.") + "</div></div></section>";
  }
  var topic = function (id) { var x = J.TOPICS[id]; return x ? x[u.fa() ? "fa" : "en"] : id; };
  function covTable(c) { return '<table class="kztab"><tbody>' + c.modules.map(function (m) { return "<tr><td>" + t(m.name) + '<div class="small">' + (m.has ? t("{0} of {1} main topics", dig(m.has), dig(m.need)) + (m.human < m.has ? ", " + t("{0} checked by a reviewer", dig(m.human)) : "") : m.drafts ? t(m.drafts === 1 ? "{0} draft waiting for a reviewer" : "{0} drafts waiting for a reviewer", dig(m.drafts)) : t("Nothing yet")) + "</div></td><td>" + cover(m.status) + "</td></tr>"; }).join("") + "</tbody></table>"; }
  function guidance() { return '<div class="small">' + t("Muslims who follow a Marja usually find one by asking two trustworthy people who can judge scholarship, or through what is widely known among scholars. Ask a scholar you trust. The app can't choose for you.") + "</div>"; }

  /* ---------- directory ---------- */
  function rowsFor(q) {
    var l = J.search(q); if (!l.length) return '<div class="small">' + t("No one found. Try another spelling, or ask for him to be added.") + "</div>";
    return l.map(function (m) { return '<div class="kzrow"><span class="t">' + esc(full(m)) + '</span><span class="v">' + (m.id === C.id ? '<span class="pill p-ok">' + t("Your Marja") + "</span>" : "") + '</span><span class="b">' + stat(m) + (J.canChoose(m) ? cover(J.coverage(m.id).status) : "") + btn("marjaview", J.canChoose(m) ? "View" : "Details", "sbtn", idA(m.id)) + "</span></div>"; }).join("");
  }
  var html = function (h) { return { t: "html", html: h }; };
  function profile(m) {
    var c = J.coverage(m.id), langs = C.of(m.id).R.LIST.concat(J.drafts(m.id)).map(function (r) { return r.lang || "fa"; }).filter(function (x, n, a) { return a.indexOf(x) === n; }), L = { fa: "Persian", en: "English", ar: "Arabic", ur: "Urdu" };
    var rows = [["Status", t(STAT[m.status][0]) + (m.died ? ", " + day(m.died) : "")], ["Official website", m.site ? '<a href="' + esc(m.site) + '" target="_blank" rel="noopener" style="color:inherit"><bdi>' + esc(m.site.replace(/^https:\/\/(www\.)?|\/$/g, "")) + "</bdi></a>" : t("Not confirmed yet")], ["Office", m.office ? esc(m.office) : ""], ["Languages read for this app", langs.map(function (x) { return t(L[x] || x); }).join(t(", "))], ["Details last checked", m.checked ? day(m.checked) : "–"], ["Details from", m.src.map(function (s) { return '<a href="' + esc(s[1]) + '" target="_blank" rel="noopener" style="color:inherit"><bdi>' + esc(s[0]) + "</bdi></a>"; }).join("<br>")]];
    return '<div class="kzcard"><div><div class="kzname">' + esc(full(m)) + '</div><div class="small">' + [m.en, m.fa, m.ar].filter(function (x) { return x && x !== full(m); }).map(function (x) { return "<bdi>" + esc(x) + "</bdi>"; }).join("<br>") + "</div></div><div>" + stat(m) + " " + (J.canChoose(m) ? cover(c.status) : "") + "</div>" + (m.bio[0] ? "<div>" + esc(m.bio[u.fa() ? 1 : 0] || m.bio[0]) + "</div>" : "") +
      '<table class="kztab"><tbody>' + rows.filter(function (r) { return r[1]; }).map(function (r) { return "<tr><td>" + t(r[0]) + "</td><td>" + r[1] + "</td></tr>"; }).join("") + "</tbody></table>" + (J.canChoose(m) ? covTable(c) : "") + "</div>";
  }
  // Everything that must keep its old result is set aside first, worked out with the rulings it was made with.
  function choose(id) {
    var k = K(), was = C.id || (used() ? J.SISTANI : ""); if (was && was !== id) C.as(was, function () { u.keep(was); M.freeze(was); });
    if (k.marja.id !== id || !id) k.mlog.push({ id: app.gid(), from: C.id, to: id, at: nowIso() });
    k.marja = id ? { id: id, at: nowIso() } : { unsure: 1, at: nowIso() };
    k.seen = C.R.VERSION || nowIso().slice(0, 10);
  }
  var FORMS = {
    marja: function () {
      u.openForm({ title: "Choose your Marja al-Taqlid", d: {}, live: function (d) { var b = document.getElementById("kzdir"); if (b) b.innerHTML = rowsFor(d.q || ""); }, fields: function (d) { return [F("q", "text", "Search by name", { ph: "English, فارسی or العربية" }), html('<div id="kzdir">' + rowsFor(d.q || "") + "</div>"), html('<div class="small" style="margin:10px 0">' + t("Listed by name, not by rank. “Under review” means we haven't confirmed his details yet.") + '</div><div class="kzbtns" style="margin-bottom:12px">' + btn("askmarja", "Ask for someone to be added") + (C.unsure ? "" : btn("marjaunsure", "I'm not sure")) + "</div>")]; } });
    },
    marjaview: function (id) {
      var m = J.find(id); if (!m) return; var can = J.canChoose(m) && id !== C.id, c = J.coverage(id), was = C.id || (used() ? J.SISTANI : "");
      u.openForm({ title: "Marja al-Taqlid", ok: "Follow his rulings here", said: "Your Marja is saved", d: {}, fields: function (d) { return [html(profile(m)),
        !J.canChoose(m) && note("He can't be chosen until his details and sources are confirmed. You can ask for that.", "warn"), !J.canChoose(m) && html('<div class="kzbtns" style="margin-bottom:12px">' + btn("askmarja", "Ask for him to be added", "btn", idA(id)) + "</div>"),
        can && !c.calc && note("The app has no verified rulings from him yet. If you choose him, nothing is worked out until there are. No other scholar's rulings are used instead.", "warn"),
        can && m.status === "deceased" && F("before", "sel", "Did you already follow him before he died?", { opts: u.YN }),
        can && d.before === "yes" && note("Going on with a Marja who has died has conditions, and a living Marja decides them. Ask the office of one.", "warn"),
        can && d.before === "no" && note("Scholars generally require someone new to following a Marja to begin with a living one, so the app won't set him for you. Ask a scholar you trust.", "warn"),
        can && was && was !== id && note("Saved calculations and anything you have already paid towards stay exactly as they are, with their own Marja's name. Unpaid, unsaved figures are worked out again. Whether earlier payments need anything more is a question for his office.")]; },
        save: can && function (d) { if (m.status === "deceased" && d.before !== "yes") return d.before ? "The app can't set him as a new choice." : "Answer the question above."; choose(id); } });
    },
    askmarja: function (id) { var m = id && J.find(id);
      u.openForm({ title: "Ask for a Marja to be added", ok: "Send", d: { who: m ? m.en : "" }, fields: function () { return [F("who", "text", "His name", { max: 80 }), note("Only the name is sent, without your account or anything else about you.")]; }, save: function (d) { if (!d.who || d.who.length < 3) return "Enter his name.";
        var db = window.HK_SUPABASE; if (!db) return "You need to be signed in to send this.";
        db.rpc("request_marja", { who: d.who }).then(function (r) { app.toast(t(r && r.error ? "Couldn't send it. Please try again later." : "Thank you. Your request was sent.")); }, function () { app.toast(t("Couldn't send it. Please try again later.")); }); } }); },
    compare: function (id) {
      u.openForm({ title: "Compare rulings", d: { topic: id || "" }, fields: function (d) { var ids = {}; J.DRAFTS.forEach(function (x) { ids[x.rule] = 1; }); J.dir().forEach(function (m) { if (m.id !== J.SISTANI) C.of(m.id).R.LIST.forEach(function (r) { ids[r.id] = 1; }); });
        var opts = Object.keys(J.TOPICS).filter(function (x) { return ids[x]; }).map(function (x) { return [x, topic(x)]; });
        return [note("For learning only. Nothing here changes whose rulings you follow. The list has the topics where the app has something from more than one scholar."), F("topic", "sel", "Topic", { raw: true, opts: opts })].concat(d.topic ? J.compare(d.topic).sort(function (a, b) { return (a.r ? 0 : 1) - (b.r ? 0 : 1); }).map(function (x) {
          var P = { verified: ["Verified by a reviewer", "p-ok"], unchecked: ["Not checked by a scholar yet", "p-warn"], draft: ["Draft, not verified", "p-warn"], none: ["No verified ruling in the app", "p-none"] }[x.state];
          return html('<div class="kzrow"><span class="t">' + esc(full(x.marja)) + (x.marja.id === C.id ? ' <span class="small">' + t("Your Marja") + "</span>" : "") + '</span><span class="v"></span>' + (x.r ? '<span class="w" style="color:var(--ink)">' + esc(text(x.r)) + "</span>" : "") + '<span class="b"><span class="pill ' + P[1] + '">' + t(P[0]) + "</span>" + (x.r ? '<span class="pill p-none">' + t(C.R.CLASSES[x.r.cls].en) + '</span><a class="small" href="' + esc(x.r.url) + '" target="_blank" rel="noopener">' + t("Read the official text") + "</a>" : "") + "</span></div>"); }) : []); } });
    },
    refer: function (id) {
      u.openForm({ title: "Follow someone else on a precaution", d: { rule: id || "" }, fields: function (d) { var l = C.R.LIST.filter(function (r) { return r.cls === "wajib" && !C.refs[r.id]; }), r = d.rule && C.R.get(d.rule), to = d.to && J.find(d.to);
        return [note("Where your Marja gives an obligatory precaution instead of a ruling, many scholars let you act on the precaution or follow the next most learned jurist on that one point. Ask the office whether it applies to you."),
          !l.length && note("There is no such point among the rulings the app has from your Marja.", "warn"), l.length && F("rule", "sel", "Which point?", { raw: true, opts: l.map(function (x) { return [x.id, topic(x.id)]; }) }), r && html('<div class="kznote">' + esc(text(r)) + " " + rulesBtn(r.id) + "</div>"),
          r && F("to", "sel", "Who do you follow on this point?", { raw: true, opts: J.dir().filter(function (m) { return J.canChoose(m) && m.status === "living" && m.id !== C.id; }).map(function (m) { return [m.id, full(m)]; }) }),
          to && note(C.of(to.id).R.permits(d.rule) ? "His verified ruling will be used for this one point only. Everything else stays with your Marja." : "The app has no verified ruling from him on this. Your choice is noted, figures keep to your own Marja's precaution, and his office can tell you his ruling.", "warn"),
          to && F("sure", "chk", "I have checked that I may follow him on this point")]; },
        save: C.R.LIST.some(function (r) { return r.cls === "wajib"; }) && function (d) { if (!d.rule) return "Choose the point."; if (!d.to) return "Choose who you follow on it."; if (!d.sure) return "Tick the box once you have checked."; u.keep(C.id); M.freeze(C.id); K().refer.push({ id: app.gid(), rule: d.rule, to: d.to, from: C.id, at: nowIso() }); }, said: "Saved" });
    }
  };
  var rulesBtn = function (id) { return u.rules([id]); };
  // A ruling's own summary in the language on screen.
  function text(r) { return u.fa() ? (r.fx || window.KZ_FA.RULES[r.id]).plain : r.plain; }

  /* ---------- finding a ruling ---------- */
  function rulesTop() { if (!C.id) return bar(); return '<div class="card kzcard"><label class="fld" style="margin:0">' + t("Search the rulings of {0}", esc(short(C.me))) + '<input id="kzrq" autocomplete="off" maxlength="80" placeholder="' + esc(t("e.g. inheritance, fitra, 2288")) + '" value="' + esc(query) + '"></label><div id="kzrr">' + results() + "</div>" + (C.R.LIST.length ? "" : bare()) + draftList() + "</div>"; }
  function draftList() { var d = J.drafts(C.id); return d.length ? u.details("mdrafts", t("Drafts waiting for a reviewer ({0})", dig(d.length)), '<div class="kznote warn">' + t("Read from his official source, but not verified. The calculator never uses them.") + "</div>" + d.map(function (r) { return '<div class="kzrule">' + u.ruleHtml(r) + "</div>"; }).join("")) : ""; }
  function results() {
    if (!query.trim()) return ""; var l = J.searchRulings(C.id, query, { drafts: true, text: function (r) { return r.fx ? "" : window.KZ_FA.RULES[r.id].plain; } });
    return !l.length ? '<div class="small">' + t("Nothing found among his rulings. Please ask his office.") + "</div>" : '<div class="small">' + t(l.length === 1 ? "{0} ruling found" : "{0} rulings found", dig(l.length)) + "</div>" + l.slice(0, 12).map(function (r) { return '<div class="kzrule">' + u.ruleHtml(r) + "</div>"; }).join("");
  }
  function find(q) { query = String(q || "").slice(0, 80); var b = document.getElementById("kzrr"); if (b) b.innerHTML = results(); }

  /* ---------- rulings and scholars added in the admin page ---------- */
  // Read again at most every ten minutes, so a published or withdrawn ruling takes effect without reloading the app.
  // Only public rows are asked for: the request never says whom the person follows.
  var last = 0, failed = false;
  async function all(db, table, cols, states) { var o = []; for (var n = 0; n < 20; n++) { var q = db.from(table).select(cols); if (states) q = q.in("state", states); var r = await q.order("id").range(n * 1000, n * 1000 + 999); if (r.error) throw r.error; o = o.concat(r.data); if (r.data.length < 1000) break; } return o; }
  async function load() {
    var db = window.HK_SUPABASE; if (!db || Date.now() - last < 6e5) return; last = Date.now(); var was = failed;
    try { var r = await Promise.all([all(db, "maraji", "*"), all(db, "marja_rulings", "id,marja,rule,version,state,published_at,ruling_no,url,source_title,source_title_fa,lang,verified_on,cls,summary_en,summary_fa,summary_ar,conditions,exceptions,precaution,conditions_fa,exceptions_fa,precaution_fa,params,method,change_note,reviewed_at", ["published", "disabled"])]); failed = false; if (r[0].length || r[1].length || was) { J.setRemote({ maraji: r[0], rulings: r[1] }); u.render(); } }
    catch (e) { failed = !/^(42P01|PGRST205)$/.test(e && e.code); if (failed !== was) u.render(); } // the tables may not have been created yet
  }

  var ACT = {
    marjayes: function () { choose(J.SISTANI); u.done("Your Marja is saved"); },
    marjaunsure: function () { u.closeForm(); choose(""); u.done(); },
    referoff: function (id) { u.keep(C.id); M.freeze(C.id); K().refer.forEach(function (r) { if (r.rule === id && r.from === C.id && !r.off) r.off = nowIso(); }); u.done("Saved"); }
  };
  return { sec: sec, bar: bar, bare: bare, name: name, chip: chip, savedBy: savedBy, suffix: suffix, line: line, basis: basis, csvHead: csvHead, payMarja: payMarja, rulesTop: rulesTop, find: find, load: load, FORMS: FORMS, ACT: ACT };
};
