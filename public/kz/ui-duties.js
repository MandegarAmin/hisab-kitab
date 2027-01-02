// Khums & Zakat, second half of the page: the overview, market prices, kaffarah, fidya, radd al-mazalim, vows and charity.
// ui.js calls this once and passes its helpers in `u`. Figures come from duties.js and prices.js, rulings from rules.js.
window.HK_KZ_DUTIES = function (u) {
  "use strict";
  var C = u.C, J = u.J, E = C.E, R = C.R, D = C.D, P = window.KZ_PRICES; // always the selected Marja's, see marja.js
  var app = u.app, S = app.S, esc = app.esc, t = u.t, th = u.th, amt = u.amt, dig = u.dig, ltr = u.ltr, day = u.day, K = u.K, F = u.F, note = u.note, btn = u.btn, tile = u.tile, sec = u.sec, pill = u.pill, rules = u.rules, idA = u.idA, YN = u.YN, opts = u.opts;
  var busy = false, tried = 0, failed = [], giftYear = null;
  var nowIso = function () { return new Date().toISOString(); };
  // The extra text on a line, skipping the empty parts.
  var join = function (l) { return l.filter(Boolean).join(" "); };

  /* ---------- wording ---------- */
  var KAF = { ramadan: "Broke a Ramadan fast on purpose", qada: "Broke a Ramadan make-up fast after noon", vow: "Broke a vow", oath: "Broke an oath", covenant: "Broke a covenant with God", itikaf: "Ended an obligatory i'tikaf by intercourse", disavow: "Broke an oath that disowned God or the religion", grave: "Killing, abortion or zihar" };
  var FID = { old: "Old age", thirst: "An illness that causes severe thirst", preg: "Close to giving birth", nurse: "Breastfeeding", ill: "An illness that lasted until the next Ramadan", other: "Another excuse that lasted until the next Ramadan, such as travel", delay: "I could have made them up, but didn't before the next Ramadan" };
  // Shorter names for a saved item, where the choice in the form is a whole sentence.
  var SHORT = { ill: "Illness until the next Ramadan", other: "Another excuse until the next Ramadan", delay: "Days not made up before the next Ramadan", known: "The owner is known", few: "One of a few people", unknown: "The owner isn't known" };
  function typeName(list, i) { var k = i.kind || i.owner; return t((list === "fid" || list === "radd") && SHORT[k] || LISTS[list][0][k] || ""); }
  var OWN = { known: "Yes, I know who it is", few: "It's one of a few people", unknown: "No" };
  var VOW = { vow: "Vow (nadhr)", oath: "Oath (qasam)", covenant: "Covenant ('ahd)" };
  var WHAT = { money: "Give money", fast: "Fast", prayer: "Pray", other: "Something else" };
  var LISTS = { kaf: [KAF, function (i) { return D.kaffarah(i); }], fid: [FID, function (i) { return D.fidya(i); }], radd: [OWN, function (i) { return D.radd(i); }], nadhr: [VOW, function (i) { return D.vow(i); }] };
  var UNIT = { people: ["{0} person still to feed", "{0} people still to feed"], garments: ["{0} garment still to give", "{0} garments still to give"], days: ["{0} day of fasting left", "{0} days of fasting left"], portions: ["{0} portion of food left", "{0} portions of food left"] };
  var DONE = { people: "How many people did you feed?", garments: "How many garments did you give?", days: "How many days did you fast?", portions: "How many portions did you give?" };
  function unitLeft(r, n) { var x = UNIT[r.unit]; return x ? t(x[n === 1 ? 0 : 1], dig(n)) : ""; }
  function title(list, i) { return i.name || (list === "radd" ? t("Money or property owed") : typeName(list, i) || t("Item")); }
  function pays(kind, test) { var k = K().pay, ok = {}; k.forEach(function (p) { if (!p.voids && p.for === kind && (!test || test(p))) ok[p.id] = 1; }); return k.filter(function (p) { return ok[p.id] || ok[p.voids]; }); }
  /* ---------- when the Marja changes ---------- */
  // Something already paid towards keeps the result it had: i.fz = {m: Marja, rv: version, at, r: result}. "Work it out again" adds a
  // copy (cp = the first one's id) under the current Marja. The first stays as a record, and its payments count for the copy.
  var newer = function (list, i) { return K()[list].some(function (x) { return x.cp === i.id; }); };
  function chain(list, i) { var o = {}, l = K()[list]; while (i && !o[i.id]) { o[i.id] = 1; var up = i.cp; i = up && l.find(function (x) { return x.id === up; }); } return o; }
  // Zakat on coins, animals and goods comes round each year, so it only keeps its old result for the year that was paid.
  function zpays(i) { var crop = E.CROPS.indexOf(i.kind) >= 0, from = E.addDays(app.today(), -353), ids = chain("zakat", i); return pays("zakat", function (p) { return ids[p.ref] && (crop || p.date >= from); }); }
  function held(list, i) { return i.fz && (list !== "zakat" || newer(list, i) || zpays(i).length) ? i.fz : null; }
  function freeze(who) {
    var at = nowIso(), set = function (i, r) { if (r.due && !r.withheld) i.fz = { m: who, rv: R.VERSION, at: at, r: JSON.parse(JSON.stringify(r)), refs: r.rules.map(function (x) { var q = R.get(x); return { id: x, no: q.no, url: q.url, v: q.at || q.checked }; }) }; };
    Object.keys(LISTS).forEach(function (l) { K()[l].forEach(function (i) { if (!i.fz && pays(l, function (p) { return p.ref === i.id; }).some(function (p) { return !p.voids; })) set(i, LISTS[l][1](i)); }); });
    K().zakat.forEach(function (i) { if (!held("zakat", i) && zpays(i).some(function (p) { return !p.voids; })) set(i, E.zakatItem(i)); });
  }
  function again(list, i) { return !newer(list, i) && C.module(list) ? btn("again", "Work it out again with my current Marja", "sbtn", idA(i.id) + ' data-list="' + list + '"') : ""; }
  function item(list, i) { var z = held(list, i), r = z ? z.r : LISTS[list][1](i), ids = chain(list, i); return { i: i, r: r, held: z, old: newer(list, i), p: D.progress(r, carried(i, r, pays(list, function (p) { return ids[p.ref]; }))) }; }
  // A count made under the earlier result only carries over when it counts the same thing (people fed can't become days fasted).
  function carried(i, r, l) { return l.map(function (p) { if (p.ref === i.id || !p.n || p.unit === r.unit) return p; p = Object.assign({}, p); delete p.n; return p; }); }
  function items(list) { return K()[list].map(function (i) { return item(list, i); }); }
  // Zakat comes round every lunar year, so a payment counts for one item for one lunar year. A harvest is paid once.
  function zakatItem(z) { return { i: z.item, r: z.res, old: newer("zakat", z.item), p: D.progress(z.res, zpays(z.item)) }; }

  /* ---------- the overview ---------- */
  var RANK = { confirmed: 0, conditional: 1, consult: 2, unverified: 3 };
  function worst(l) { return l.reduce(function (a, s) { return RANK[s] > RANK[a] ? s : a; }, "confirmed"); }
  function ledger(m0) {
    var k = K(), td = app.today(), rows = [];
    function row(id, name, law) { var o = { id: id, name: name, law: law, now: 0, later: 0, unpriced: 0, ask: 0, wh: 0, paid: E.paid(k.pay, function (p) { return p.for === id || (id === "khums" && p.for === "past"); }), st: [], say: [], nv: law === "due" && !C.module(id) }; if (o.nv) o.st.push("unverified"); rows.push(o); return o; }
    function put(o, x) {
      if (x.old) return; if (x.r.withheld) o.wh++; if (x.r.open) { o.ask++; o.st.push(x.r.status); } if (!x.r.due || x.p.done) return; o.st.push(x.r.status);
      if (x.p.moneyLeft == null) { o.unpriced++; if (x.p.unitsLeft && !x.r.open) o.say.push(unitLeft(x.r, x.p.unitsLeft)); } else { if (x.r.hold) o.later = E.plusN(o.later, x.p.moneyLeft); else o.now = E.plusN(o.now, x.p.moneyLeft); if (x.p.unitsLeft) o.say.push(unitLeft(x.r, x.p.unitsLeft)); }
      if (x.r.hold) o.say.push(t("Part of this can't be paid yet: see the details."));
    }
    var kh = row("khums", "Khums", "due"), last = {};
    k.snaps.slice().sort(function (a, b) { return String(a.at).localeCompare(String(b.at)); }).forEach(function (s) { last[s.key] = s; });
    Object.keys(last).forEach(function (key) { var s = last[key], left = E.minusN(s.khums, E.paid(k.pay, function (p) { return p.for === "khums" && p.year === key; })); if (!(left > 0)) return; kh.st.push(s.status); if (!s.due || s.due <= td) kh.now = E.plusN(kh.now, left); else kh.later = E.plusN(kh.later, left); });
    if (m0.p.job && !last[m0.y.key] && m0.left > 0) { kh.st.push(m0.res.status); if (m0.y.loose) kh.now = E.plusN(kh.now, m0.left); else { kh.later = E.plusN(kh.later, m0.left); kh.say.push(t("This year's khums so far, due on {0}.", day(m0.y.due))); } }
    if (m0.res.withheld && !last[m0.y.key] && !kh.nv) { kh.ask++; kh.st.push("unverified"); }
    if (!m0.p.job && m0.left > 0) { kh.ask++; kh.st.push("conditional"); } // the khums section asks its first questions before it shows a figure
    kh.now = E.plusN(kh.now, m0.pastLeft); if (m0.pastLeft > 0) kh.st.push("conditional");
    if (m0.past.uncertain) { kh.ask += m0.past.uncertain; kh.st.push("consult"); }
    var z = row("zakat", "Zakat", "due"); m0.zakat.forEach(function (x) { put(z, zakatItem(x)); });
    var loose = E.paid(k.pay, function (p) { return p.for === "zakat" && !p.ref; }); if (loose > 0 && m0.zakat.length) z.say.push(t("{0} paid isn't linked to an item, so it isn't taken off.", amt(loose)));
    var f = row("fitra", "Zakat al-Fitra", "due"), fy = u.fitraYear(td); if (Object.keys(k.fitra).length) { put(f, { r: m0.fitra, p: D.progress(m0.fitra, pays("fitra", function (p) { return p.year === fy; })) }); f.say.push(t("For Eid {0}.", dig(fy))); }
    [["kaf", "Kaffarah"], ["fid", "Fidya"], ["radd", "Radd al-Mazalim"], ["nadhr", "Vows and oaths"]].forEach(function (x) { var o = row(x[0], x[1], "due"); items(x[0]).forEach(function (i) { put(o, i); if (x[0] === "nadhr" && i.r.breach && !K().kaf.some(function (q) { return q.from === i.i.id; })) { o.ask++; o.st.push("conditional"); } }); });
    var g = row("sadaqa", "Recommended charity", "gift"), c = D.charity(gifts(), td.slice(0, 4)); g.paid = c.total;
    return { rows: rows, sum: D.overview(rows) };
  }
  // Saved figures whose rulings changed after they were saved.
  function stale() {
    var k = K(), last = {}, out = []; k.snaps.slice().sort(function (a, b) { return String(a.at).localeCompare(String(b.at)); }).forEach(function (s) { last[s.key] = s; });
    Object.keys(last).forEach(function (key) { if ((last[key].marja || J.SISTANI) !== C.id) return; var s = last[key], ids = (s.rules || ["KH-INCOME", "KH-LIVING", "KH-SPLIT", "KH-DEBT"]).concat.apply(s.rules || ["KH-INCOME", "KH-LIVING", "KH-SPLIT", "KH-DEBT"], (s.items || []).map(function (i) { return i.rules || []; }));
      if (R.affected(s.rulesVersion, ids).length) out.push(t("Khums saved on {0}", day(String(s.at).slice(0, 10)))); });
    Object.keys(LISTS).forEach(function (l) { k[l].forEach(function (i) { if (i.rv && !i.fz && (i.m || J.SISTANI) === C.id && R.affected(i.rv, LISTS[l][1](i).rules).length) out.push(title(l, i)); }); });
    return out;
  }
  function changeNote() {
    var k = K(), since = !C.id ? "" : k.seen || k.snaps.map(function (s) { return String(s.rulesVersion || ""); }).sort()[0]; if (!since) return "";
    var ch = R.changes(since), old = stale(); if (!ch.length && !old.length) return "";
    return '<div class="kznote' + (old.length ? " warn" : "") + '"><b>' + t("The rulings in this app were updated.") + "</b>" + (ch.length ? "<ul>" + ch.map(function (h) { return "<li>" + esc(h.topic ? t(h.text, J.TOPICS[h.topic][u.fa() ? "fa" : "en"]) : t(h.text)) + "</li>"; }).join("") + "</ul>" : "") +
      "<div>" + (old.length ? t("These may have changed. Check them and save again: {0}.", esc(old.join(t(", ")))) : t("None of your saved figures are affected.")) + "</div>" + (ch.length ? '<div class="kzbtns" style="margin-top:8px">' + btn("seen", "Got it", "btn") + "</div>" : "") + "</div>";
  }
  function secOverview(m0) {
    var l = ledger(m0), h = sec("over", "All my obligations", "همهٔ تکالیف مالی", "Each one is separate, with its own rules. The order here is not an order of importance or payment."), s = l.sum;
    h += '<div class="card kzcard">' + (C.id ? "" : u.bare()) + changeNote() + '<div class="res">' + tile("Owed now, where the amount is known", amt(s.now), 1) + tile("Not due or on hold", amt(s.later)) + tile("Paid, all time", amt(s.paid)) + tile("Without an amount in money", s.unpriced) + "</div><div>" + l.rows.map(function (r) {
      var used = r.now || r.later || r.unpriced || r.ask || r.paid, gift = r.law === "gift";
      return '<div class="kzrow"><span class="t">' + t(r.name) + '</span><span class="v num">' + (gift ? amt(r.paid) : r.now ? amt(r.now) : r.nv ? "–" : r.unpriced ? t("Not in money") : amt(0)) + '</span><span class="w">' + (gift ? t("Given this year. This is never owed.") : r.nv && !r.now && !r.later ? t(C.id ? "Not worked out: no verified ruling for your Marja yet." : "Not worked out: choose your Marja first.") + (r.paid ? " " + t("Paid so far: {0}.", amt(r.paid)) : "") : !used ? t("Nothing entered or owed.") : join([r.later ? t("Not due or on hold: {0}.", amt(r.later)) : "", r.say.map(function (x) { return /[.۔:]$/.test(x) ? x : x + "."; }).join(" "), r.ask ? t(r.ask === 1 ? "{0} item needs an answer." : "{0} items need an answer.", dig(r.ask)) : "", r.paid ? t("Paid so far: {0}.", amt(r.paid)) : ""])) + '</span><span class="b"><span class="pill ' + (gift ? "p-none" : "p-ok") + '">' + t(gift ? "Recommended" : "Obligatory") + "</span>" + (!gift && r.st.length && C.id ? pill(worst(r.st)) : "") + '<button type="button" class="sbtn" data-act="nav" data-to="kz-' + ({ sadaqa: "sadaqa" }[r.id] || r.id) + '">' + t("Open") + "</button></span></div>"; }).join("") + "</div>" +
      th('<div class="small">The total leaves out charity, and anything that has no price yet or still needs an answer. Some amounts rest on an obligatory precaution: each one says so.</div>') + "</div>";
    return h + "</section>";
  }

  /* ---------- market prices ---------- */
  var KINDS = { gold: "Gold", silver: "Silver", fx: "Currency", crypto: "Cryptocurrency", property: "Property or land", stock: "Business stock", other: "Something else" };
  var mainCode = function () { return P.code(K().watch.cur); };
  function price(v) { var n = +v.price, o = n >= 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumSignificantDigits: 6 }; return ltr((v.cur || window.HK_CUR || "") + (v.cur || window.HK_CUR ? " " : "") + n.toLocaleString("en-US", o)); }
  function vname(v) { return v.kind === "gold" || v.kind === "silver" ? t("{0}, 1 gram pure", t(KINDS[v.kind])) : v.kind === "fx" || v.kind === "crypto" ? ltr("1 " + esc(v.code)) : esc(v.name); }
  function stamp(v) { var d = new Date(v.at); if (v.auto && !v.past && v.kind !== "fx" || /T(?!00:00:00)/.test(v.at)) return day(app.localDay(d)) + ", " + ltr(("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2)); return day(String(v.at).slice(0, 10)); }
  var qpill = function (v) { return '<span class="pill ' + (v.q === "live" ? "p-ok" : v.q === "seen" ? "p-none" : "p-warn") + '">' + t(v.past && v.q === "live" ? "Past market price" : P.QUALITY[v.q]) + "</span>"; };
  function source(v) { return v.url ? '<a href="' + esc(v.url) + '" target="_blank" rel="noopener" style="color:inherit">' + esc(v.src) + "</a>" : esc(v.src || ""); }
  function guide(metal) { var g = P.groups(K().vals.filter(function (v) { return !v.past && v.q !== "est"; })).find(function (x) { return x.last.kind === metal; }); return g ? t("Pure metal was {0} a gram on {1}. Coins usually cost more, so enter the coin price.", price(g.last), day(String(g.last.at).slice(0, 10))) : ""; }
  function secPrices() {
    var k = K(), w = k.watch, set = !!mainCode(), gs = P.groups(k.vals), h = sec("prices", "Market prices", "قیمت‌های بازار", "Prices for gold, silver, currencies, property and more, each with its source and date. A price never changes your figures until you choose to use it.", btn("price", "+ Add", "btn pri"));
    h += '<div class="card kzcard">';
    if (!set) h += th('<div class="small">Choose your main currency and what to follow, then get live prices.</div>');
    h += '<div class="kzbtns">' + (set ? '<button type="button" class="btn pri" data-act="fetch"' + (busy ? " disabled" : "") + ">" + t(busy ? "Getting prices…" : "Get live prices") + "</button>" : "") + btn("watch", set ? "What to follow" : "Set up live prices", set ? "btn" : "btn pri") + (set ? btn("pastprice", "Look up a past price") : "") + "</div>";
    if (failed.length) h += '<div class="kznote warn" role="status">' + failed.map(function (f) { return esc(f.hand ? t("{0}: free sources only carry the official rate for the rial, so enter this one yourself.", t(KINDS[f.what] || f.what)) : t("{0}: no answer from the source. The last price is kept.", t(KINDS[f.what] || f.what))); }).join("<br>") + "</div>";
    if (!gs.length) h += th('<div class="small">No prices yet.</div>');
    else h += "<div>" + gs.map(function (g) { var v = g.last, old = P.ageDays(v, nowIso()), key = v.id;
      return '<div class="kzrow"><span class="t">' + vname(v) + '</span><span class="v num">' + price(v) + '</span><span class="w">' + stamp(v) + (v.src ? " · " + source(v) : "") + (v.orig ? " · " + t("from {0}", ltr(esc(v.orig.cur + " " + Number(v.orig.price).toLocaleString("en-US") + (v.orig.unit === "oz" ? " / oz" : "")))) + (v.orig.cur !== v.cur ? " × " + ltr(esc(String(v.orig.rate))) : "") : "") + (old > 30 ? ' <b style="color:var(--ink)">' + t("{0} days old.", dig(old)) + "</b>" : "") + "</span>" +
        '<span class="b">' + qpill(v) + btn("useprice", v.kind === "fx" ? "Use as my exchange rate" : "Use for an asset", "sbtn", idA(v.id)) + (v.auto ? "" : btn("price", "Edit", "sbtn", idA(v.id))) + "</span>" + (g.all.length > 1 ? '<span class="w">' + u.details("ph-" + (v.kind + "-" + (v.code || v.name || "")).replace(/[^\w-]/g, "_"), t("Price history ({0})", dig(g.all.length)), '<table class="kztab nw"><tbody>' + g.all.slice(0, 60).map(function (x) { return "<tr><td>" + stamp(x) + ' <span class="small">' + t(x.past && x.q === "live" ? "Past market price" : P.QUALITY[x.q]) + (x.src ? " · " + esc(x.src) : "") + '</span></td><td class="num">' + price(x) + "</td></tr>"; }).join("") + "</tbody></table>") + "</span>" : "") + "</div>"; }).join("") + "</div>";
    if (Object.keys(R.BASIS).length && C.id) h += u.details("basis", "Which value does the ruling use?", '<div class="small">' + t("Today's market price isn't always the right one. It depends on where the money came from and what the thing is for.") + "</div>" + Object.keys(R.BASIS).map(function (x) { var b = R.BASIS[x]; return '<div class="kzrule"><b>' + t(b[0]) + "</b><div>" + t(b[1]) + "</div><div>" + rules(b[2]) + "</div></div>"; }).join(""));
    return h + th('<div class="small">Live prices come from free public services. They only receive currency and metal codes, never your amounts. They are a guide, so check important figures with a dealer or your bank.</div>') + "</div></section>";
  }
  async function getPrices(quiet) {
    var w = K().watch; if (busy || !mainCode()) return; busy = true; tried = Date.now(); if (!quiet) u.render();
    var r; try { r = await P.latest({ cur: w.cur, gold: w.gold, silver: w.silver, fx: P.codes(w.fx), crypto: P.codes(w.crypto) }, { fetch: window.fetch.bind(window), now: nowIso }); } catch (e) { r = { records: [], failed: [{ what: "other" }] }; }
    busy = false; failed = r.failed;
    if (r.records.length) { K().vals = P.merge(K().vals, r.records, app.gid); u.save(); } u.render(); if (!quiet && r.records.length) app.toast(t("Prices updated"));
  }
  function auto() { var w = K().watch; if (!w.auto || !mainCode() || busy || Date.now() - tried < 36e5) return; var l = P.newest(K().vals.filter(function (v) { return v.auto && !v.past; }))[0]; if (l && Date.now() - Date.parse(l.got || l.at) < 36e5) return; tried = Date.now(); setTimeout(function () { getPrices(true); }, 0); }

  /* ---------- kaffarah, fidya, radd al-mazalim, vows ---------- */
  function dutyRows(list, extra) {
    return "<div>" + items(list).map(function (x) { var i = x.i, r = x.r, p = x.p, left = r.due && !p.done && !x.old;
      var v = x.old ? t("Replaced") : r.due ? (p.done ? t("Done") : p.moneyLeft != null ? amt(p.moneyLeft) : t("Owed")) : r.breach ? t("Broken") : r.open ? "–" : r.later ? t("Not yet") : t("Nothing owed");
      return '<div class="kzrow"><span class="t">' + esc(title(list, i)) + '</span><span class="v num">' + v + '</span><span class="w">' + join([i.name && list !== "radd" ? typeName(list, i) + "." : "", r.give && r.due ? '<b style="color:var(--ink)">' + t("Owed: {0}.", esc(t(r.give))) + "</b>" : "", esc(t(r.why)), r.formula ? '<span class="num">' + u.fml(r.formula) + ".</span>" : "", r.needs.length ? '<b style="color:var(--ink)">' + esc(r.needs.map(function (n) { return t(n); }).join(" ")) + "</b>" : "", x.old ? t("Worked out again below. Kept as a record.") : "", left && p.unitsLeft && p.n ? unitLeft(r, p.unitsLeft) + "." : "", p.paid ? t("Paid so far: {0}.", amt(p.paid)) : "", i.by ? t("By {0}.", day(i.by)) : ""]) +
        (i.note ? "<br>" + esc(i.note) : "") + '</span><span class="b">' + pill(r.status) + (r.hold && left ? '<span class="pill p-bad">' + t("Don't give it yet") + "</span>" : "") + (x.held ? u.savedBy(x.held.m) + again(list, i) : btn(list, r.open && r.status !== "consult" && !r.withheld ? "Answer" : "Edit", "sbtn", idA(i.id))) + (left && !r.hold ? btn("pay", "Record", "sbtn", ' data-for="' + list + '" data-ref="' + esc(i.id) + '"') : "") + (extra && !x.old ? extra(x) : "") + rules(r.rules, x.held && x.held.m) + "</span></div>"; }).join("") + "</div>";
  }
  function secDuty(list, id, en, pers, desc, none, foot, ids, extra) { var on = C.module(list), h = sec(id, en, pers, desc, on ? btn(list, "+ Add", "btn pri") : ""); if (!on) { h += u.bar(list); if (!K()[list].length) return h + "</section>"; } if (C.id !== J.SISTANI) foot = ""; // the note below the list is al-Sistani's
    return h + '<div class="card kzcard">' + (K()[list].length ? dutyRows(list, extra) : '<div class="small">' + t(none) + "</div>") + (foot ? '<div class="small">' + t(foot) + "</div>" : "") + "<div>" + rules(ids) + "</div></div></section>"; }
  function secKaf() { return secDuty("kaf", "kaf", "Kaffarah", "کفّاره", "For a fast broken on purpose, or a broken oath, vow or covenant.", "Nothing here.", "The amount in money is only what the food or clothes would cost. Money handed over doesn't count by itself: food or clothes must reach the person.", ["KF-FOOD", "KF-MONEY", "KF-WHO", "KF-TIME", "KF-UNABLE", "KF-MOURN"]); }
  function secFid() { return secDuty("fid", "fid", "Fidya", "فدیه", "Food for days of Ramadan you couldn't fast, or didn't make up in time.", "Nothing here.", "One mudd of food (about 750 g) for each day, handed over to a poor person. It doesn't grow if you are late.", ["FD-FOOD", "FD-ONCE", "KF-MONEY", "KF-WHO"]); }
  function secRadd() { return secDuty("radd", "radd", "Radd al-Mazalim", "ردّ مظالم", "Money or property that belongs to someone else: taken, damaged or never returned.", "Nothing here.", "If you know the owner, it goes back to them. Giving it to the poor needs permission from the office or an authorised representative first.", ["RM-WHAT", "RM-ABSENT", "RM-UNKNOWN", "RM-MIXED", "RM-WHO"]); }
  function secNadhr() { return secDuty("nadhr", "nadhr", "Vows and oaths", "نذر، قسم و عهد", "Keep track of what you promised God. Each one is checked for whether it is binding.", "No vows yet.", "", ["ND-FORM", "ND-MERIT", "ND-CONSENT", "ND-FULFIL", "ND-DOUBT"], function (x) {
    var i = x.i, tid = "kz-v-" + i.id; return (x.r.breach && !K().kaf.some(function (q) { return q.from === i.id; }) ? btn("kaf", "Add the kaffarah", "sbtn", ' data-from="' + esc(i.id) + '" data-kind="' + x.r.breach + '"') : "") + (i.by && i.by >= app.today() && x.r.valid === "yes" && !x.p.done && !x.r.breach && !app.T().tasks.some(function (q) { return q.id === tid; }) ? btn("vowtask", "Add to To-Do", "sbtn", idA(i.id)) : ""); }); }

  /* ---------- recommended charity ---------- */
  // Charity recorded here, the weekly Sadaqa from To-Do, and other gifts in the Month tab that the person ticks.
  function monthGifts() { var gc = app.roleCat("giving"), linked = {}, o = []; if (!gc) return o; K().pay.forEach(function (p) { if (p.log) linked[p.log.id] = 1; });
    Object.keys(S.months).forEach(function (m) { ((S.months[m] || {}).tx || []).forEach(function (x) { if (x.cat === gc && !linked[x.id] && !x.goal && +x.amt > 0) o.push({ id: x.id, date: x.date, amt: +x.amt, to: x.desc, month: true, on: x.desc === "Weekly Sadaqa" ? K().giv[x.id] !== 0 : K().giv[x.id] === 1 }); }); }); return o; }
  function gifts() { var gone = {}; K().pay.forEach(function (p) { if (p.voids) gone[p.voids] = 1; }); return K().pay.filter(function (p) { return p.for === "sadaqa" && !p.voids && !gone[p.id]; }).concat(monthGifts().filter(function (g) { return g.on; })); }
  function secSadaqa() {
    var y = giftYear || app.today().slice(0, 4), all = gifts(), c = D.charity(all, y), ask = monthGifts().filter(function (g) { return !g.on && g.date.slice(0, 4) === y; }), top = Math.max.apply(null, c.months.concat(1)), h = sec("sadaqa", "Recommended charity", "صدقات مستحبی", "Voluntary giving. This is a record of what you gave, never something you owe.", btn("pay", "+ Record", "btn pri", ' data-for="sadaqa"'));
    h += '<div class="card kzcard"><div class="kzyr">' + btn("gprev", "‹", "btn", ' aria-label="' + t("Previous year") + '"') + '<div style="flex:1;text-align:center"><b>' + dig(y) + "</b></div>" + btn("gnext", "›", "btn", ' aria-label="' + t("Next year") + '"' + (y >= app.today().slice(0, 4) ? " disabled" : "")) + '</div><div class="res">' + tile("Given this year", amt(c.total), 1) + tile("Months with a gift", c.months.filter(function (v) { return v > 0; }).length) + "</div>";
    if (c.total > 0) h += '<div class="kzbars">' + c.months.map(function (v, n) { return v > 0 ? '<div class="bkrow"><b>' + u.monthName(y + "-" + ("0" + (n + 1)).slice(-2)) + '</b><b class="num">' + amt(v) + '</b><div class="bktrack"><span style="width:' + (v / top * 100).toFixed(1) + '%;background:var(--sc)"></span></div></div>' : ""; }).join("") + "</div>"; else h += '<div class="small">' + t("Nothing recorded for {0}.", dig(y)) + "</div>";
    var mine = all.filter(function (g) { return String(g.date).slice(0, 4) === y; }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    if (mine.length) h += u.details("gifts", t("All gifts in {0} ({1})", dig(y), dig(mine.length)), '<table class="kztab nw"><tbody>' + mine.map(function (g) { return "<tr><td>" + day(g.date) + (g.to ? " · " + esc(g.to === "Weekly Sadaqa" ? t(g.to) : g.to) : "") + (g.month ? ' <span class="small">' + t("from the Month tab") + "</span> " + btn("gift", "Leave out", "sbtn", idA(g.id)) : "") + '</td><td class="num">' + amt(+g.amt) + "</td></tr>"; }).join("") + "</tbody></table>");
    if (ask.length) h += u.details("giftask", t("Other giving in the Month tab ({0})", dig(ask.length)), '<div class="small">' + t("Add the ones that were voluntary charity. Leave out khums, zakat and other obligations.") + '</div><table class="kztab nw"><tbody>' + ask.slice(0, 60).map(function (g) { return "<tr><td>" + day(g.date) + (g.to ? " · " + esc(g.to) : "") + " " + btn("gift", "Count it", "sbtn", idA(g.id)) + '</td><td class="num">' + amt(g.amt) + "</td></tr>"; }).join("") + "</tbody></table>");
    if (c.years.length > 1) h += u.details("gyears", "Each year", '<table class="kztab"><tbody>' + c.years.map(function (x) { return "<tr><td>" + dig(x.year) + '</td><td class="num">' + amt(x.total) + "</td></tr>"; }).join("") + "</tbody></table>");
    return h + "<div>" + rules(c.rules) + "</div></div></section>";
  }

  /* ---------- report ---------- */
  function reportRows(m0) { var nv = t("No ruling found"); return ledger(m0).rows.filter(function (r) { return ["kaf", "fid", "radd", "nadhr", "sadaqa"].indexOf(r.id) >= 0; }).map(function (r) { return r.law === "gift" ? [t("Recommended charity given in {0}", dig(app.today().slice(0, 4))), amt(r.paid)] : [t("{0}: still to pay", t(r.name)), r.nv && !r.now ? nv : r.now || !r.unpriced ? amt(r.now) + (r.unpriced ? " " + t("and {0} without a price", dig(r.unpriced)) : "") + (r.wh ? " " + t("and {0} not verified", dig(r.wh)) : "") : t("{0} without a price", dig(r.unpriced))]; }); }
  function paidByYear() {
    var names = [["khums", "Khums"], ["zakat", "Zakat"], ["fitra", "Zakat al-Fitra"], ["kaf", "Kaffarah"], ["fid", "Fidya"], ["radd", "Radd al-Mazalim"], ["nadhr", "Vows and oaths"], ["sadaqa", "Recommended charity"]], ys = {}, gone = {}; K().pay.forEach(function (p) { if (p.voids) gone[p.voids] = 1; });
    K().pay.filter(function (p) { return !p.voids && !gone[p.id] && p.for !== "sadaqa"; }).concat(gifts().map(function (g) { return { for: "sadaqa", date: g.date, amt: g.amt }; })).forEach(function (p) { var y = String(p.date).slice(0, 4), k = p.for === "past" ? "khums" : p.for; ys[y] = ys[y] || {}; ys[y][k] = E.plusN(ys[y][k] || 0, p.amt || 0); });
    return Object.keys(ys).sort().reverse().map(function (y) { return { year: y, rows: names.filter(function (n) { return ys[y][n[0]] > 0; }).map(function (n) { return [t(n[1]), amt(ys[y][n[0]])]; }) }; }).filter(function (y) { return y.rows.length; });
  }
  function yearsCard() { var l = paidByYear(); return l.length ? '<div class="card kzcard"><h3>' + t("Paid in each calendar year") + "</h3>" + l.map(function (y, n) { return '<details data-k="py' + y.year + '"' + (n === 0 || u.isOpen("py" + y.year) ? " open" : "") + "><summary>" + dig(y.year) + '</summary><table class="kztab"><tbody>' + y.rows.map(function (r) { return "<tr><td>" + r[0] + '</td><td class="num">' + r[1] + "</td></tr>"; }).join("") + "</tbody></table></details>"; }).join("") + "</div>" : ""; }
  function csvRows() {
    var o = [[], ["Obligation", "Type", "Result", "Still to pay", "Still to do", "Status", "Reason", "Rulings", "Sources", "Marja al-Taqlid", "Rulings version"].map(function (x) { return t(x); })];
    Object.keys(LISTS).forEach(function (l) { items(l).forEach(function (x) { var who = x.held ? x.held.m : C.id, Q = C.of(who).R; o.push([title(l, x.i), typeName(l, x.i), x.old ? t("Replaced") : x.r.withheld ? t("No ruling found") : x.p.done ? t("Done") : x.r.due ? t("Owed") : t("Nothing owed"), x.old || x.p.moneyLeft == null ? "" : x.p.moneyLeft, x.old || x.p.unitsLeft == null ? "" : unitLeft(x.r, x.p.unitsLeft), t(u.STATUS[x.r.status][0]), t(x.r.why), x.r.rules.join(" "), x.r.rules.map(function (i) { return (Q.get(i) || {}).url || ""; }).join(" "), u.name(who), x.held ? x.held.rv : Q.VERSION]); }); });
    return o.concat([[], ["Price", "Date", "Amount", "Currency", "Source", "Status"].map(function (x) { return t(x); })], P.newest(K().vals).map(function (v) { return [v.name || (v.unit === "g" ? t("{0}, 1 gram pure", t(KINDS[v.kind])) : v.code), v.at, v.price, v.cur || "", v.src || "", t(v.past && v.q === "live" ? "Past market price" : P.QUALITY[v.q])]; }));
  }

  /* ---------- forms ---------- */
  var has = function (list, id) { return K().pay.some(function (p) { return p.ref === id; }) ? null : u.remover(list, id); };
  function save(list, id, d) { d.rv = R.VERSION; d.m = C.id; var o = id && u.find(list, id); if (o && o.from) d.from = o.from; if (o && o.cp) d.cp = o.cp; u.upsert(list, id, d); }
  var perKg = function (d) { return F("price", "amt", "Price of 1 kg of the food where you live", { ph: "Optional" }); };
  var when = function (d) { var s = app.localDay(new Date(d)); return s; };
  var FORMS = {
    kaf: function (id, b) { var i = id ? u.find("kaf", id) : null, pre = !id && b && b.dataset.from ? { kind: b.dataset.kind, n: 1, from: b.dataset.from, name: (u.find("nadhr", b.dataset.from) || {}).name || "" } : {};
      u.openForm({ title: i ? "Edit kaffarah" : "Add a kaffarah", d: Object.assign({}, pre, i), del: has("kaf", id), fields: function (d) { var k = R.DUTIES.kaf[d.kind], ram = d.kind === "ramadan", none = ram && (d.act === "excuse" || d.act === "other" || d.knew === "sure");
        return [F("kind", "sel", "What happened?", { opts: opts(KAF) }),
          d.kind === "grave" && note("Speak to the office. The app doesn't work these out.", "warn"),
          ram && F("act", "sel", "How was the fast broken?", { opts: [["main", "Eating, drinking, intercourse, masturbation, or staying in janabah until dawn"], ["blood", "Staying without ghusl after menstruation or childbirth bleeding until dawn"], ["other", "Vomiting on purpose, or a false statement about God, the Prophet or the Imams"], ["excuse", "I had a valid excuse, or was forced"]] }),
          ram && d.act && d.act !== "excuse" && d.act !== "other" && F("knew", "sel", "Did you know it breaks the fast?", { opts: [["knew", "Yes"], ["doubt", "I suspected it, but didn't check"], ["sure", "No, I was sure it didn't"]] }),
          k && !k.consult && !none && F("n", "num", ram || d.kind === "qada" ? "How many days?" : "How many times?", ram ? (C.ok(["KF-ONEDAY"]) ? { hint: E.opt("KF-ONEDAY", "repeat") === "yes" ? "Several acts on one day count once. Each intercourse or masturbation counts separately." : E.opt("KF-ONEDAY", "repeat") ? "Several acts on one day count once. Intercourse counts each time, by precaution." : "Several acts on one day count once." } : {}) : C.id === J.SISTANI && d.kind === "vow" || d.kind === "oath" || d.kind === "covenant" ? { hint: "If you promised it as one single commitment, the first break ends it, so enter 1." } : {}),
          ram && !none && d.act === "main" && F("haram", "sel", "Was it broken with something forbidden in itself?", { opts: YN }),
          ram && !none && d.act === "main" && F("forced", "num", "Days a husband forced his fasting wife into intercourse", { ph: "0" }),
          k && !k.consult && !none && F("way", "sel", "What can you do?", { opts: [k.feed && ["feed", t("Feed {0} poor people", dig(k.feed))], k.clothe && ["clothe", t("Clothe {0} poor people", dig(k.clothe))], k.fast && ["fast", t("Fast two months in a row")], ["none", t(E.opt("KF-" + d.kind.toUpperCase(), "then") === "free" ? "Neither, I'll fast" : k.free ? "I can't do either" : k.clothe ? "I can't do either of these" : "I can't do this")]].filter(Boolean), raw: true, hint: k.then && E.opt("KF-" + d.kind.toUpperCase(), "then") !== "free" ? "Fasting is only allowed if you can't do this." : "" }),
          k && d.way === "none" && k.then && F("three", "sel", k.then === 3 ? "Can you fast three days instead?" : t("Can you fast {0} days instead?", dig(k.then)), { opts: YN }), k && d.way === "none" && k.rest === "eighteen" && F("eighteen", "sel", "Can you fast eighteen days instead?", { opts: YN }),
          k && !none && d.way === "feed" && (E.opt("KF-FOOD", "meal") === "yes" ? F("each", "amt", "Price of one meal", { ph: "Optional" }) : perKg(d)), k && !none && d.way === "clothe" && F("each", "amt", "Price of one garment", { ph: "Optional" }),
          F("name", "text", "Name", { ph: "Optional, e.g. Ramadan 2024" }), F("note", "text", "Note", { ph: "Optional", max: 200 })]; },
        save: function (d) { if (!d.kind) return "Choose what happened."; if (pre.from) d.from = pre.from; save("kaf", id, d); } }); },
    fid: function (id) { var i = id ? u.find("fid", id) : null;
      u.openForm({ title: i ? "Edit fidya" : "Add fidya", d: Object.assign({}, i), del: has("fid", id), fields: function (d) { var k = d.kind, late = k === "ill" || k === "other" || k === "delay";
        return [F("kind", "sel", "Why were the days missed, or not made up?", { opts: opts(FID) }), k && F("n", "num", "How many days?", { hint: late ? "Add each Ramadan separately." : "" }),
          (k === "old" || k === "thirst") && F("hard", "sel", "How hard was fasting?", { opts: [["hard", "Possible, but extremely hard"], ["cant", "Not possible at all"], ["no", "Not extremely hard"]] }),
          (k === "preg" || k === "nurse") && F("harm", "sel", "Would fasting have harmed you or the child?", { opts: YN }), k === "preg" && F("near", "sel", "Were you close to giving birth?", { opts: YN }),
          k === "nurse" && F("only", "sel", "Was breastfeeding the only way to feed the child?", { opts: [["yes", "Yes"], ["no", "No, there was formula or another nurse"]] }),
          late && F("passed", "sel", "Has the next Ramadan arrived since?", { opts: YN }),
          k === "delay" && F("late", "sel", "What happened?", { opts: [["left", "I had an excuse at first, and then left it on purpose"], ["new", "A new excuse came before I made them up"], ["noexcuse", "I missed the fasts without any excuse"], ["unaware", "I didn't know I had to make them up, and wasn't at fault"]] }),
          k && perKg(d), F("name", "text", "Name", { ph: "Optional, e.g. Ramadan 2024" }), F("note", "text", "Note", { ph: "Optional", max: 200 })]; },
        save: function (d) { if (!d.kind) return "Choose why the days were missed."; save("fid", id, d); } }); },
    radd: function (id) { var i = id ? u.find("radd", id) : null;
      u.openForm({ title: i ? "Edit" : "Add money or property owed", d: Object.assign({}, i), del: has("radd", id), fields: function (d) { var un = d.owner === "unknown", away = un || (d.owner === "known" && d.reach === "no");
        return [F("name", "text", "What is it?", { ph: "e.g. A broken window, unpaid wages" }), F("owner", "sel", "Do you know who the owner is?", { opts: opts(OWN), hint: "If they have died, it belongs to their heirs." }),
          d.owner === "known" && F("reach", "sel", "Can you reach them or their heirs?", { opts: YN }), d.owner && d.owner !== "few" && F("sure", "sel", "Do you know the amount?", { opts: YN }),
          un && d.sure === "no" && F("mixed", "sel", "Is it mixed into your own money, with no idea if it is more or less than a fifth?", { opts: YN }), un && d.sure === "no" && d.mixed === "yes" && F("total", "amt", "The whole mixed amount"),
          d.owner && !(un && d.sure === "no") && F("amt", "amt", d.sure === "no" ? "The least you are sure of" : "Amount or value"),
          un && d.sure === "yes" && F("thing", "sel", "Do you still have the thing itself?", { opts: YN }),
          away && !(un && d.sure === "no") && F("hope", "sel", "Is there still real hope of finding the owner?", { opts: YN }), away && !(un && d.sure === "no") && d.hope === "no" && (E.own || E.opt(un ? (d.thing === "yes" ? "RM-FOUND" : "RM-UNKNOWN") : "RM-ABSENT", "perm") !== "no") && F("perm", "sel", "Do you have permission from the office or a representative to give it away?", { opts: YN }),
          F("note", "text", "Note", { ph: "Optional", max: 300 })]; },
        save: function (d) { if (!d.name) return "Say what it is."; if (!d.owner) return "Say whether you know the owner."; save("radd", id, d); } }); },
    nadhr: function (id) { var i = id ? u.find("nadhr", id) : null;
      u.openForm({ title: i ? "Edit promise" : "Add a vow, oath or covenant", d: Object.assign({}, i), del: has("nadhr", id), fields: function (d) { var k = d.kind, vow = k === "vow";
        return [F("name", "text", "What did you promise?", { ph: "e.g. Give to the poor if I recover" }), F("kind", "sel", "Which kind is it?", { opts: opts(VOW), hint: "“For God, I must…” is a vow. “By God, I will…” is an oath. “I promise God…” is a covenant." }),
          k && F("said", "sel", "How did you say it?", { opts: [["god", "Aloud, and by the name of God"]].concat(vow ? [["oh", "Aloud, as “O God, I must…” or “I vowed to God…”"]] : [], [["noname", "Aloud, without the name of God"], ["heart", "Only in my heart"]]) }),
          k && F("self", "sel", "Were you an adult, free, and did you mean it?", { opts: YN }),
          k && F("merit", "sel", vow ? "Is it something religiously good, or did you mean a good religious purpose by it?" : "Is it good, or at least in your interest, and not wrong or discouraged?", { opts: YN }),
          k && F("able", "sel", "Can you do it?", { opts: [["yes", "Yes"], ["later", "I could, but have since become unable"], ["no", "No, it was never possible without extreme hardship or harm"]] }),
          k && F("consent", "sel", "Does any of these apply?", { none: "None of these", opts: [["forbid", "My parent forbade it"], ["rights", vow ? "I'm a wife, it conflicts with my husband's marital rights, and he didn't agree" : "I'm a wife and my husband forbade it"]].concat(vow ? [["own", "I'm a wife, it uses my own property for something other than charity, hajj, zakat, parents or relatives, and my husband didn't agree"]] : []) }),
          k && F("cond", "sel", "Did it depend on something happening?", { opts: [["none", "No"], ["met", "Yes, and it happened"], ["wait", "Yes, and it hasn't happened yet"]] }),
          k && F("what", "sel", "What is it?", { opts: opts(WHAT) }), d.what === "money" && F("sure", "sel", "Do you remember the amount?", { opts: [["yes", "Yes"], ["no", "Not exactly"], ["none", "I didn't name an amount"]] }),
          d.what === "money" && d.sure !== "none" && F("amt", "amt", d.sure === "no" ? "The smallest amount you are sure of" : "Amount"), d.what === "money" && F("to", "text", "Who or what is it for?", { ph: "e.g. the poor, a shrine, a mosque" }),
          d.what === "fast" && F("days", "num", "How many days?"), d.what === "fast" && d.able === "later" && vow && perKg(d), F("by", "date", "Do it by", { hint: "Leave empty if you named no time. Then do it without neglecting it." }),
          k && F("state", "sel", "How is it going?", { none: "Still to do, or part done", opts: [["slip", "I forgot, or was forced, and missed it"], ["broke", "I broke it on purpose"]] }), F("note", "text", "Note", { ph: "Optional", max: 300 })]; },
        save: function (d) { if (!d.name) return "Say what you promised."; if (!d.kind) return "Choose which kind it is."; save("nadhr", id, d); } }); },
    watch: function () { var w = K().watch;
      u.openForm({ title: "Live prices", d: Object.assign({ gold: true, silver: true }, w), fields: function () { return [F("cur", "text", "Your main currency code", { ph: "e.g. USD, EUR, AFN", max: 5, hint: "The currency you use everywhere else in the app." }), F("gold", "chk", "Gold"), F("silver", "chk", "Silver"), F("fx", "text", "Currencies", { ph: "e.g. EUR, AFN, GBP" }), F("crypto", "text", "Cryptocurrencies", { ph: "e.g. BTC, ETH" }), F("auto", "chk", "Get new prices when I open this tab, at most once an hour"), note("For the rial and toman, free sources only carry the official rate. Enter those prices yourself.")]; },
        save: function (d) { d.cur = P.code(d.cur); if (d.cur.length !== 3) return "Enter a three-letter currency code."; d.fx = P.codes(d.fx).filter(function (c) { return c !== d.cur; }).join(", "); d.crypto = P.codes(d.crypto).join(", "); if (!d.gold) delete d.gold; if (!d.silver) delete d.silver; K().watch = d; failed = []; } }); },
    price: function (id) { var v = id ? u.find("vals", id) : null; if (v && v.auto) return;
      u.openForm({ title: v ? "Edit price" : "Add a price", d: v ? Object.assign({}, v, { date: when(v.at) }) : { date: app.today(), cur: mainCode() }, del: u.remover("vals", id), fields: function (d) { var k = d.kind, metal = k === "gold" || k === "silver", named = k === "property" || k === "stock" || k === "other";
        return [F("kind", "sel", "What is it?", { opts: opts(KINDS) }), (k === "fx" || k === "crypto") && F("code", "text", "Code", { ph: k === "fx" ? "e.g. USD" : "e.g. BTC", max: 10 }), named && F("name", "text", "Name", { ph: k === "stock" ? "e.g. Shop stock" : "e.g. Flat in the city" }),
          F("price", "num", metal ? "Price of 1 gram of pure metal" : named ? "Value of the whole thing" : "Price of one"), F("cur", "text", "Currency code", { max: 5, ph: "e.g. USD, EUR, AFN" }), F("q", "sel", "Where does the price come from?", { opts: [["seen", "A source: dealer, bank, valuer, website"], ["est", "My own estimate"]] }), d.q === "seen" && F("src", "text", "Which source?", { ph: "e.g. valuer's report, bazaar price" }), F("date", "date", "Date of the price"),
          d.q === "est" && note("An estimate is never shown as a market price, and figures that use it stay conditional.")]; },
        save: function (d) { var n = { kind: d.kind, code: P.code(d.code), name: d.name || "", price: Number(d.price), cur: P.code(d.cur), q: d.q || "", src: d.q === "seen" ? d.src || "" : "", at: (d.date || "") + "T00:00:00.000Z", unit: d.kind === "gold" || d.kind === "silver" ? "g" : d.kind === "fx" || d.kind === "crypto" ? "one" : "all", auto: false };
          var e = P.check(n, nowIso()); if (e) return e; if (!n.cur) return "Enter the currency code."; Object.keys(n).forEach(function (x) { if (n[x] === "") delete n[x]; }); u.upsert("vals", id, n); } }); },
    pastprice: function () {
      u.openForm({ title: "Look up a past price", ok: "Look up", d: { kind: "fx" }, fields: function (d) { return [F("kind", "sel", "What is it?", { opts: [["fx", "Currency"], ["crypto", "Cryptocurrency"]] }), F("code", "text", "Code", { ph: d.kind === "crypto" ? "e.g. BTC" : "e.g. USD", max: 10 }), F("date", "date", "Date"), note("Past rates cover about 30 major currencies, not the Afghani or rial. For past gold and silver prices, add the price yourself with its source.")]; },
        save: function (d) { var c = P.code(d.code); if (!d.kind || !c) return "Enter a code, such as USD or BTC."; if (!d.date) return "Enter the date."; if (d.date >= app.today()) return "Choose a date before today.";
          P.past(d.kind, c, mainCode(), d.date, { fetch: window.fetch.bind(window) }).then(function (v) { K().vals = P.merge(K().vals, [v], app.gid); failed = []; u.done("Price added"); }, function (e) { failed = [{ what: c, hand: e.message === "by hand" }]; u.render(); }); } }); },
    useprice: function (id) { var v = u.find("vals", id); if (!v) return; var main = mainCode(), home = !v.cur || v.cur === main;
      if (v.kind === "fx") { if (!home) { app.toast(t("This price isn't in your main currency.")); return; }
        K().rates = K().rates.filter(function (r) { return !(r.code === v.code && r.date === String(v.at).slice(0, 10)); }); K().rates.push({ id: app.gid(), code: v.code, rate: String(v.price), date: String(v.at).slice(0, 10), source: v.src || t(P.QUALITY[v.q]) }); u.done("Exchange rate saved"); return; }
      var metal = v.kind === "gold" || v.kind === "silver", y = u.span(), as = u.assets(y);
      u.openForm({ title: "Use for an asset", d: metal ? { pure: "1" } : {}, fields: function (d) { var a = as.find(function (x) { return x.id === d.asset; }), b = a && C.id === J.SISTANI && P.basis(a), tot = total(d);
        return [note(t("{0}: {1}. {2}.", vname(v), price(v), t(P.QUALITY[v.q]))), F("asset", "sel", "Which asset?", { raw: true, opts: as.map(function (x) { return [x.id, x.name || t("Unnamed")]; }), hint: as.length ? "" : "Add it under My assets first." }),
          v.unit !== "all" && F("qty", "num", metal ? "Weight in grams" : "How many?"), metal && F("pure", "sel", "Purity", { raw: true, opts: [["1", t("Pure (24 karat)")], ["0.9167", t("{0} karat", dig(22))], ["0.875", t("{0} karat", dig(21))], ["0.75", t("{0} karat", dig(18))], ["0.5833", t("{0} karat", dig(14))], ["0.925", t("Sterling silver (925)")]] }),
          b && note("<b>" + t(b.title) + ".</b> " + t(b.text), b.key === "date" || b.key === "rise" || b.key === "share" ? "" : "warn"), b && ["date", "rise", "share"].indexOf(b.key) >= 0 && !y.loose && String(v.at).slice(0, 10) !== y.due && note(t("The ruling asks for the value on your khums date, {0}. This price is from {1}, so update it then.", day(y.due), day(String(v.at).slice(0, 10)))),
          a && a.nw && note("This also changes the value in Net worth, in Goals.")]; },
        save: function (d) { var a = u.find("assets", d.asset); if (!a) return "Choose an asset."; if (v.unit !== "all" && !(E.dec(d.qty) > 0n)) return "Enter how much you have."; if (metal && !d.pure) return "Choose the purity."; var tot = total(d);
          if (a.nw) { if (!home) return "This price isn't in your main currency."; if (!u.setNetWorth(a.nw, tot, y)) return "It's no longer in Net worth."; } else { a.value = tot; if (home) delete a.cur; else { if (!K().rates.some(function (r) { return r.code === v.cur; })) return t("Add an exchange rate for {0} first.", v.cur); a.cur = v.cur; } }
          a.val = { q: v.q, at: v.at, price: v.price, cur: v.cur || "", src: v.src || "", qty: d.qty || "", pure: metal ? d.pure : "", total: tot }; if (v.past) a.val.past = true; } });
      function total(d) { return v.unit === "all" ? E.num(E.dec(v.price)) : E.num(E.mul(E.mul(E.dec(v.price), E.dec(d.qty || 0)), E.dec(metal ? d.pure || 0 : 1))); } }
  };
  var ACT = {
    again: function (id, b) { var l = b.dataset.list, i = u.find(l, id); if (!i || !i.fz || newer(l, i)) return; var c = JSON.parse(JSON.stringify(i)); delete c.fz; c.id = app.gid(); c.cp = i.id; c.m = C.id; c.rv = R.VERSION; K()[l].push(c); u.done("Worked out again. The earlier figure is kept."); },
    fetch: function () { getPrices(false); }, seen: function () { K().seen = R.VERSION; u.save(); u.render(); },
    gprev: function () { giftYear = String(+(giftYear || app.today().slice(0, 4)) - 1); u.render(); }, gnext: function () { var n = String(+(giftYear || app.today().slice(0, 4)) + 1); if (n <= app.today().slice(0, 4)) giftYear = n; u.render(); },
    gift: function (id) { var g = monthGifts().find(function (x) { return x.id === id; }); if (!g) return; K().giv[id] = g.on ? 0 : 1; u.save(); u.render(); },
    vowtask: function (id) { var i = u.find("nadhr", id); if (!i) return; app.T().tasks.push({ id: "kz-v-" + id, title: i.name, due: i.by, repeat: "", prio: "h", amt: 0, cat: "", log: false, note: "From Khums & Zakat", done: false, doneAt: "" }); app.save("todo"); u.render(); app.toast(t("Added to your To-Do list")); }
  };
  // For the payment form: what a payment of this kind can be linked to, and what it counts.
  function payTargets(kind, m) { return kind === "zakat" ? m.zakat.filter(function (z) { return z.res.due && !newer("zakat", z.item); }).map(function (z) { var x = zakatItem(z); return { id: z.item.id, label: u.zname(z.item), r: x.r, p: x.p, held: z.held }; }) : LISTS[kind] ? items(kind).filter(function (x) { return x.r.due && !x.old; }).map(function (x) { return { id: x.i.id, label: title(kind, x.i), r: x.r, p: x.p, held: x.held }; }) : []; }
  function valNote(a) { return a.val ? t("{0} on {1}{2}.", t(a.val.past && a.val.q === "live" ? "Past market price" : P.QUALITY[a.val.q]), day(String(a.val.at).slice(0, 10)), a.val.src ? t(", ") + esc(a.val.src) : "") + " " : ""; }
  function refName(p) { var l = LISTS[p.for] && u.find(p.for, p.ref); if (l) return title(p.for, l); var z = p.for === "zakat" && u.find("zakat", p.ref); return z ? u.zname(z) : ""; }
  function countText(p, unit) { return p.n && unit ? t({ people: "{0} fed", garments: "{0} garments", days: "{0} days fasted", portions: "{0} portions" }[unit], dig(p.n)) : p.full ? t("Complete") : ""; }
  return { overview: secOverview, prices: secPrices, kaf: secKaf, fid: secFid, radd: secRadd, nadhr: secNadhr, sadaqa: secSadaqa, FORMS: FORMS, ACT: ACT, reportRows: reportRows, yearsCard: yearsCard, csvRows: csvRows, payTargets: payTargets, DONE: DONE, unitLeft: unitLeft, guide: guide, valNote: valNote, refName: refName, held: held, freeze: freeze, again: again, newer: newer, countText: countText, auto: auto };
};
