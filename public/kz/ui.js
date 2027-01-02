// Khums & Zakat: the page. Reads the app's own data (months, goals, net worth, debts, to-do) through `app`,
// asks engine.js for every figure and rules.js for every ruling. No religious rule is decided in this file.
// Everything the person enters here is one document, "khums": see docs/khums-zakat.md for its shape.
window.HK_KZ = function (app) {
  "use strict";
  // E and R always belong to the selected Marja al-Taqlid: see marja.js. No other file picks one.
  var J = window.KZ_MARJA, C = J.context(function () { return K(); }), E = C.E, R = C.R, S = app.S, $ = app.$, esc = app.esc, money = app.money;
  var yearShift = 0, form = null, open = new Set(), syncOk = true;

  /* ---------- language ---------- */
  // The language is the app's (i18n/i18n.js). Entries, saved calculations and engine results stay in English inside and are
  // translated when shown. t() looks a text up in fa.js or ar-ui.js; {0}, {1} are filled in after the translation.
  var HK = window.HK_I18N, BOOK = { fa: window.KZ_FA, ar: window.KZ_AR_UI }, lang = function () { return HK.lang; }, rtl = function () { return lang() !== "en"; }, fa = function () { return lang() === "fa"; }, DIGS = { fa: "۰۱۲۳۴۵۶۷۸۹", ar: "٠١٢٣٤٥٦٧٨٩" };
  // The title of a ruling or topic, and the name of a Marja, in the language on screen.
  var titleOf = function (r) { return lang() === "fa" ? r.fa : lang() === "ar" ? BOOK.ar.title(r.id) || r.fa : r.en; };
  var nameOf = function (m) { return !m ? "" : lang() === "fa" ? m.fa : lang() === "ar" ? m.ar || m.fa : m.en; };
  // A ruling's own summary with its conditions. What an administrator added may have no Arabic yet: then it stays as written.
  function wordsOf(r) {
    if (lang() === "en") return r; if (lang() === "fa") return r.fx || BOOK.fa.RULES[r.id];
    return { plain: r.ar || t(r.plain), cond: (r.cond || []).map(one), exc: (r.exc || []).map(one), prec: r.prec ? t(r.prec) : "", rec: r.rec ? t(r.rec) : "" };
  }
  function t(s) {
    var a = [].slice.call(arguments, 1), o = rtl() ? BOOK[lang()].t(s, dig) : String(s);
    return a.length ? o.replace(/\{(\d)\}/g, function (_, i) { return a[i]; }) : o;
  }
  // The same for a fixed piece of HTML: every text between tags is looked up by itself.
  function th(h) { return rtl() ? h.replace(/(^|>)([^<>]+)(?=<|$)/g, function (_, g, x) { var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(x); return g + m[1] + (m[2] ? t(m[2]) : "") + m[3]; }) : h; }
  // Where a ruling stands in its source, such as "Khums, 128, 130–131" or "Questions 64, 66".
  var PLACE = [["His office's notice on fitra and kaffarah", "اطلاعیهٔ دفتر ایشان دربارهٔ فطره و کفاره", "إعلان مكتبه في الفطرة والكفّارة"], ["His office's notice on fitra", "اطلاعیهٔ دفتر ایشان دربارهٔ فطره", "إعلان مكتبه في الفطرة"],
    ["Who may leave the fast", "کسانی که روزه بر آنان واجب نیست", "من يجوز له ترك الصوم"], ["What zakat applies to", "آنچه زکات به آن تعلق می‌گیرد", "ما تجب فيه الزكاة"], ["General conditions", "شرایط عمومی", "الشروط العامة"], ["Business goods", "مال‌التجاره", "مال التجارة"],
    ["Zakat answers: crops", "پاسخ‌های زکات: غلات", "أجوبة الزكاة: الغلات"], ["Zakat answers: coins", "پاسخ‌های زکات: سکه", "أجوبة الزكاة: المسكوكات"], ["Zakat answers: fitra", "پاسخ‌های زکات: فطره", "أجوبة الزكاة: الفطرة"], ["Answer on fitra", "پاسخ دربارهٔ فطره", "جواب في الفطرة"],
    ["Bayan al-Fiqh, Khums, vol.", "بیان الفقه، خمس، ج", "بيان الفقه، الخمس، ج"], ["khul' payment:", "عوض خلع:", "عوض الخلع:"], ["on inflation", "دربارهٔ تورم", "في التضخم"], ["Persian book", "کتاب فارسی", "الكتاب الفارسي"], ["book", "کتاب", "الكتاب"], ["Porsman", "پرسمان", "پرسمان"],
    ["his own numbering", "شماره‌گذاری خود ایشان", "بترقيمه هو"], ["his own", "شمارهٔ خود ایشان", "ترقيمه هو"], ["section on coins", "بخش سکه", "فصل النقدين"], ["section on livestock", "بخش دام", "فصل الأنعام"], ["first section", "بخش اول", "الفصل الأول"], ["first topic", "مبحث اول", "المبحث الأول"], ["second topic", "مبحث دوم", "المبحث الثاني"],
    ["Questions", "پرسش‌های", "الأسئلة"], ["Question", "پرسش", "السؤال"], ["Answers", "پاسخ‌های", "الأجوبة"], ["Answer", "پاسخ", "الجواب"], ["heading", "عنوان", "العنوان"], ["item", "مورد", "البند"], ["before", "پیش از", "قبل"], ["pp.", "ص", "ص"], ["p.", "ص", "ص"], ["and", "و", "و"],
    ["Khums", "خمس", "الخمس"], ["Zakat", "زکات", "الزكاة"], ["Fitra", "فطره", "الفطرة"], ["Fasting", "روزه", "الصوم"]];
  function placeOf(no) {
    if (!rtl()) return esc(no); var x = String(no), i = fa() ? 1 : 2;
    PLACE.forEach(function (p) { x = x.split(p[0]).join(p[i]); });
    return esc(dig(x).replace(/; /g, "؛ ").replace(/, /g, "، "));
  }
  function dig(v) { return rtl() ? String(v).replace(/\d/g, function (d) { return DIGS[lang()][d]; }) : String(v); }
  function latin(v) { return String(v).replace(/[۰-۹]/g, function (d) { return DIGS.fa.indexOf(d); }).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; }).replace(/٫/g, ".").replace(/[٬،]/g, ","); }
  // Numbers and formulas read left to right inside Persian text.
  function ltr(v) { return rtl() ? "\u2066" + dig(v).replace(/([۰-۹٠-٩]),(?=[۰-۹٠-٩])/g, "$1٬").replace(/([۰-۹٠-٩])\.(?=[۰-۹٠-٩])/g, "$1٫") + "\u2069" : v; }
  var cat = function (c) { return HK.ours(c) ? HK.t(c) : c; }; // the built-in spending categories
  var amt = function (v) { return ltr(v ? money(v) : (window.HK_CUR ? window.HK_CUR + " " : "") + "0.00"); };
  var FMTS = {};
  function locDate(s, cal, o) { var k = lang() + cal + JSON.stringify(o); return (FMTS[k] = FMTS[k] || new Intl.DateTimeFormat((lang() === "ar" ? "ar-u-nu-arab-ca-" : "fa-IR-u-ca-") + cal, Object.assign({ timeZone: "UTC" }, o))).formatToParts(new Date(s + "T00:00:00Z")).filter(function (p) { return p.type !== "era"; }).map(function (p) { return p.value; }).join("").trim(); }
  var monthName = function (k) { return rtl() ? locDate(k + "-01", "gregory", { month: "long", year: "numeric" }) : app.label(k); };

  /* ---------- the stored document ---------- */
  var LISTS = ["assets", "rates", "zakat", "past", "pay", "snaps", "vals", "kaf", "fid", "radd", "nadhr", "mlog", "refer"], MAPS = ["marja", "ffz", "profile", "split", "cats", "debts", "years", "fitra", "watch", "giv"];
  var obj = function (x) { return x && typeof x === "object" && !Array.isArray(x); };
  function K() {
    if (!obj(S.khums)) S.khums = {}; var k = S.khums;
    LISTS.forEach(function (n) { if (!Array.isArray(k[n])) k[n] = []; }); MAPS.forEach(function (n) { if (!obj(k[n])) k[n] = {}; });
    return k;
  }
  function clean(v) {
    var o; try { o = JSON.parse(JSON.stringify(obj(v) ? v : {})); } catch (e) { o = {}; }
    LISTS.forEach(function (n) { o[n] = (Array.isArray(o[n]) ? o[n] : []).filter(function (x) { return obj(x) && x.id; }).map(function (x) { x.id = String(x.id).slice(0, 40); return x; }); });
    MAPS.forEach(function (n) { if (!obj(o[n])) o[n] = {}; });
    return o;
  }
  function empty() { var k = K(); return !LISTS.some(function (n) { return k[n].length; }) && !MAPS.some(function (n) { return Object.keys(k[n]).length; }); }
  function save() { app.save("khums"); }
  function find(list, id) { return K()[list].find(function (x) { return x.id === id; }); }

  /* ---------- wording ---------- */
  var STATUS = { confirmed: ["Matches the ruling", "p-ok"], conditional: ["Conditional", "p-warn"], consult: ["Ask the office", "p-bad"], unverified: ["No ruling found", "p-none"] };
  var STATUS_LONG = { confirmed: "Your answers meet the conditions of the rulings listed. This is still information, not a fatwa.", conditional: "This depends on facts the app can't check, on a missing detail, or on an obligatory precaution.", consult: "This needs the office of your Marja or an authorised representative.", unverified: "We could not locate a sufficiently documented ruling for this particular situation." };
  var pill = function (s) { var x = STATUS[s] || STATUS.conditional; return '<span class="pill ' + x[1] + '">' + t(x[0]) + "</span>"; };
  var CAT = { cash: "Cash", bank: "Bank account", deposit: "Bank deposit or investment account", fx: "Foreign currency", gold: "Gold", silver: "Silver", jewel: "Jewellery", home: "Home", property: "Other property or land", car: "Vehicle", stock: "Business stock", tools: "Business equipment", shares: "Shares", fund: "Investment fund", crypto: "Cryptocurrency", rentdep: "Rent deposit", owed: "Money owed to me", goods: "Furniture and belongings", supplies: "Food and supplies", other: "Other" };
  var SRC = { income: "This khums year's income", gift: "A gift or prize this khums year", paid: "Money khums was already settled on", inherit: "Inheritance", exempt: "Mahr, khul' payment or blood money", loan: "A loan or bought on credit", oldneed: "An earlier year's income, for a need I used that same year", oldinc: "An earlier year's income, not a need, khums not settled", oldcash: "Money already over a year old, khums not settled", unsure: "I don't know" };
  var USE = { save: "Keeping it as money or savings", personal: "Personal or family use", trade: "Selling it for profit", work: "Business tools, premises or capital", invest: "Investment I'm keeping", mixed: "Both personal and work", build: "Building my home bit by bit", lent: "It's owed to me or on deposit" };
  var KIND = { wheat: "Wheat · گندم", barley: "Barley · جو", dates: "Dates · خرما", raisins: "Raisins · کشمش", gold: "Gold coins · طلا", silver: "Silver coins · نقره", camel: "Camels · شتر", cow: "Cattle · گاو", sheep: "Sheep and goats · گوسفند و بز", trade: "Trade goods · مال‌التجاره" };
  var CAL = { gregorian: "Gregorian", persian: "Solar Hijri", islamic: "Lunar Hijri" };
  var FOR = { khums: "Khums", past: "Khums for an earlier year", zakat: "Zakat", fitra: "Zakat al-Fitra", kaf: "Kaffarah", fid: "Fidya", radd: "Radd al-Mazalim", nadhr: "Vow or oath", sadaqa: "Recommended charity" };
  var SHARE = { imam: "Imam's share", sadat: "Sayyids' share", both: "Both halves" };
  var YN = [["yes", "Yes"], ["no", "No"]];
  var opts = function (map, keys) { return (keys || Object.keys(map)).map(function (k) { return [k, map[k]]; }); };
  var day = function (s) { return !E.okDate(s) ? "–" : rtl() ? locDate(s, "gregory", { day: "numeric", month: "long", year: "numeric" }) : app.fmtDY(s); };
  var kind = function (k) { return KIND[k] ? (lang() === "ar" ? t(KIND[k].split(" · ")[0]) : KIND[k].split(" · ")[fa() ? 1 : 0]) + (rtl() ? "" : " · " + KIND[k].split(" · ")[1]) : t("Item"); };
  // who: whose rulings these are, for something saved under another Marja.
  function rules(ids, who) {
    var seen = {}, Q = who && who !== C.id ? C.of(who).R : R;
    return (ids || []).filter(function (i) { return Q.get(i) && !seen[i] && (seen[i] = 1); }).map(function (i) { var r = Q.get(i);
      return '<button type="button" class="kzrl" data-act="rule" data-id="' + i + '"' + (Q === R ? "" : ' data-m="' + esc(who) + '"') + '>' + esc(titleOf(r)) + (r.cls === "wajib" ? " (" + t("precaution") + ")" : "") + "</button>"; }).join(" ");
  }
  function ruleHtml(r) {
    var ed = R.EDITIONS[r.ed] || { en: r.edt[fa() ? 1 : 0] }, F = rtl(), x = wordsOf(r), A = r.edt ? (r.ar ? [r.fa, r.ar] : null) : window.KZ_AR && window.KZ_AR[r.id], ar = lang() === "ar", hs = r.edt ? (r.at ? [{ v: r.at.slice(0, 10), kind: "new", text: t("Version {0}.", dig(r.version)) }] : []) : C.of(r.marja || J.SISTANI).R.history(r.id), who = J.find(r.marja || J.SISTANI), li = function (h, l) { return l && l.length ? "<div><b>" + t(h) + "</b><ul>" + l.map(function (v) { return "<li>" + esc(v) + "</li>"; }).join("") + "</ul></div>" : ""; };
    return '<div class="kzhead"><b>' + esc(titleOf(r)) + '</b><span class="pill ' + (r.cls === "fatwa" ? "p-ok" : r.cls === "rec" || r.cls === "mustahabb" ? "p-none" : "p-warn") + '">' + (fa() ? R.CLASSES[r.cls].fa : t(R.CLASSES[r.cls].en)) + "</span></div>" + (F ? "" : '<div class="kzfa" lang="fa" dir="rtl" style="white-space:normal">' + esc(r.fa) + "</div>") + '<div class="small"><b>' + esc(nameOf(who)) + "</b></div>" + "<div>" + esc(x.plain) + "</div>" +
      li("Conditions", x.cond) + li("Exceptions", x.exc) + (x.prec ? "<div><b>" + t("Obligatory precaution:") + "</b> " + esc(x.prec) + "</div>" : "") + (x.rec ? "<div><b>" + t("Recommended precaution:") + "</b> " + esc(x.rec) + "</div>" : "") +
      (r.calc ? "<div><b>" + t("In the calculator:") + "</b> " + esc(t(r.calc)) + "</div>" : "") + (A && !ar ? '<div lang="ar" dir="rtl"><b>' + esc(A[0]) + "</b><br>" + esc(A[1]) + "</div>" : "") +
      '<div class="small">' + esc(t(ed.en)) + (/^\d/.test(r.no) || !F ? t(", ruling {0}", placeOf(r.no)) : t(", ") + placeOf(r.no)) + ' · <a href="' + r.url + '" target="_blank" rel="noopener" style="color:inherit">' + t("Read the official text") + "</a><br>" + t("Id {0}. Source read on {1}.", "<bdi>" + r.id + "</bdi>", day(r.checked)) + " " + (r.kind ? t({ book: "Source: his own book of rulings.", office: "Source: his office's published answers.", reprint: "Source: a reprint of his rulings with his own footnotes.", added: "Source: added by an administrator from the page linked here." }[r.kind]) + " " : "") + t(r.review === "human" ? "The summary was also checked by a scholar." : "The summary is our own short wording of it.") + (fa() ? " " + t("The Persian wording of this summary is ours too, not the official text.") : ar ? " " + t("The Arabic wording of this summary is ours too, not the official text.") : "") + (A && !ar ? " " + t("So is the Arabic.") : "") + "<br>" + t("Version history:") + " " + hs.concat(hs.some(function (x) { return x.kind === "new"; }) ? [] : [{ v: r.marja && r.marja !== J.SISTANI ? "2027-01-01" : "2026-12-22", text: "First version." }]).map(function (x) { return day(x.v) + ": " + esc(t(x.text)); }).join(" ") + "</div>";
  }

  /* ---------- figures ---------- */
  function year() {
    var p = K().profile; if (p.job === "none" || !E.okDate(p.start)) return null;
    var now = E.yearOf(p.start, p.cal, app.today()), n = Math.max(0, now.n + yearShift); yearShift = n - now.n;
    var y = E.yearNo(p.start, p.cal, n); y.now = n === now.n; y.key = y.from; y.future = p.start > app.today(); return y;
  }
  // Without a job there is no single khums year: show the last 12 months.
  function span() { var y = year(); if (y) return y; var t = app.today(); return { from: E.addDays(t, -364), to: t, due: E.addDays(t, 1), now: true, key: "gains-" + t.slice(0, 4), loose: true }; }
  function treat(cat) { var c = K().cats[cat]; return c === "l" || c === "s" || c === "x" ? c : cat === app.roleCat("saving") ? "s" : "l"; }
  function flows(y) {
    var k = K(), o = { income: 0, l: 0, s: 0, x: 0, kz: 0, ask: [] }, logged = {}, m0 = y.from.slice(0, 7), m1 = y.due.slice(0, 7), add = function (n, v) { o[n] = E.plusN(o[n], v); };
    // Charity, vows and kaffarah are living costs (ruling 598), so those keep their category. The rest are left out.
    k.pay.forEach(function (p) { if (p.log && ["sadaqa", "kaf", "nadhr"].indexOf(p.for) < 0) logged[p.log.id] = 1; });
    for (var m = m0, i = 0; m <= m1 && i < 15; m = app.addMonths(m, 1), i++) {
      var d = S.months[m]; if (!d) continue;
      var t = E.plusN(d.inc || 0, d.oth || 0), edge = (m === m0 && y.from.slice(8) !== "01") || (m === m1 && y.due.slice(8) !== "01");
      if (m === m1 && y.due.slice(8) === "01") t = 0;
      if (edge && t > 0) { var has = k.split[m] != null, after = has ? Math.min(t, k.split[m]) : t; if (!has) o.ask.push(m); t = m === m0 ? after : E.minusN(t, after); }
      add("income", t);
      (d.tx || []).forEach(function (x) { if (x.date < y.from || x.date > y.to) return; add(logged[x.id] ? "kz" : x.goal ? "s" : treat(x.cat), +x.amt || 0); });
    }
    return o;
  }
  function nwMonth(limit) { var nw = app.G().nw, ks = Object.keys(nw).filter(function (k) { return app.isKey(k) && nw[k].a && nw[k].a.length; }).sort(), le = ks.filter(function (k) { return k <= limit; }); return le.length ? le[le.length - 1] : ks[0] || null; }
  function assets(y) { // linked entries always take their value from Net worth
    var m = nwMonth(y.to.slice(0, 7)), l = m ? app.G().nw[m].a : [];
    var own = function (a) { if (a.val && a.val.total !== a.value) { a = Object.assign({}, a); delete a.val; } return a; }; // a value typed in later replaces a price
    return K().assets.map(function (a) { if (!a.nw) return own(a); var e = l.find(function (x) { return x.n === a.nw; }); return own(Object.assign({}, a, { name: a.nw, value: e ? e.v : 0, nwMonth: m, gone: !e })); });
  }
  function model() {
    var k = K(), p = k.profile, y = span(), f = flows(y), ex = k.years[y.key] || {}, as = assets(y), at = app.today() < y.due ? app.today() : y.due;
    var debts = app.G().debts.filter(function (d) { return +d.bal > 0; }).map(function (d) { var c = k.debts[d.id] || {}; return { id: d.id, name: d.name || t("Debt"), bal: d.bal, kind: c.kind, usedBefore: c.used, after: c.after }; });
    var est = E.khumsEstimate({ income: f.income, notLiable: ex.notLiable, living: f.l, other: E.plusN(f.s, f.x) });
    var full = E.khumsFromAssets({ assets: as, debts: debts, rates: k.rates, job: p.job, cal: p.cal, start: p.start, asOf: y.loose ? app.today() : at, replaced: ex.replaced, loss: ex.loss });
    var res = as.length ? full : est, snaps = k.snaps.filter(function (s) { return s.key === y.key; }).sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); }), snap = snaps[0] || null;
    var due = snap ? snap.khums : res.khums, isY = function (x) { return x.for === "khums" && x.year === y.key; };
    var paid = E.paid(k.pay, isY), half = function (h) { return E.plusN(E.paid(k.pay, function (x) { return isY(x) && x.share === h; }), E.num(E.dec(E.paid(k.pay, function (x) { return isY(x) && x.share === "both"; })) / 2n)); };
    var z = k.zakat.map(function (i) { var z = M.held("zakat", i); return { item: i, res: z ? z.r : E.zakatItem(i), held: z }; }), past = E.pastTotals(k.past), pastPaid = E.paid(k.pay, function (x) { return x.for === "past"; });
    var fz = k.ffz[fitraYear(app.today())], fit = fz && !fz.off ? fz.r : E.fitra(k.fitra);
    return { p: p, y: y, flow: f, extra: ex, assets: as, debts: debts, est: est, full: full, res: res, snap: snap, snaps: snaps, due: due, paid: paid, paidImam: half("imam"), paidSadat: half("sadat"), left: E.minusN(due, paid), zakat: z, past: past, pastPaid: pastPaid, pastLeft: E.minusN(past.known, pastPaid), fitra: fit, fitraHeld: fz && !fz.off ? fz : null };
  }

  /* ---------- sections ---------- */
  function sec(id, en, pers, desc, btn) { desc = t(desc);
    return '<section class="gsec" id="kz-' + id + '"><h2><span class="stt">' + (fa() ? pers : rtl() ? esc(t(en)) : en + ' <span class="kzfa" lang="fa" dir="rtl">' + pers + "</span>") + "</span>" + (btn ? '<span class="sact">' + btn + "</span>" : "") + "</h2>" + (desc ? '<div class="small">' + desc + "</div>" : "");
  }
  var btn = function (act, text, cls, data) { return '<button type="button" class="' + (cls || "btn") + '" data-act="' + act + '"' + (data || "") + ">" + t(text) + "</button>"; };
  var tile = function (l, v, hi) { return '<div class="' + (hi ? "hi" : "") + '"><span class="small">' + t(l) + '</span><b class="num">' + (typeof v === "number" ? dig(v) : v) + "</b></div>"; };
  // 1234567.5 in a formula reads as 1,234,567.5
  var fml = function (f) { f = String(f || ""); if (rtl()) BOOK[lang()].FORMULA.forEach(function (w) { f = f.replace(w[0], w[1]); }); var o = ltr(esc(f.replace(/\d+(\.\d+)?/g, function (n) { var x = n.split("."); return x[0].replace(/\B(?=(\d{3})+$)/g, ",") + (x[1] ? "." + x[1] : ""); }))); return /[آ-ی]/.test(o) ? o.replace("\u2066", "\u2067") : o; }; // with Persian words in it, a formula reads right to left
  // Fitra belongs to an Eid: the coming one during Ramadan, otherwise the last one.
  function fitraYear(d) {
    var back = function (n) { return new Date(Date.parse(d + "T00:00:00Z") - n * 864e5).toISOString().slice(0, 10); }, next = app.nextHijri(10, 1, d);
    if (!next) return d.slice(0, 4);
    return (app.dBetween(d, next) <= 30 ? next : app.nextHijri(10, 1, back(354)) || next).slice(0, 4);
  }
  var range = function (y) { return t("{0} to {1}", day(y.from), day(y.to)); };
  var one = function (x) { return t(x); };
  var idA = function (id) { return ' data-id="' + esc(id) + '"'; };
  function details(key, title, body) { return '<details data-k="' + key + '"' + (open.has(key) ? " open" : "") + "><summary>" + t(title) + "</summary>" + body + "</details>"; }

  function secYear(m) {
    var p = m.p, y = m.y, h = sec("year", "My khums year", "سال خمسی", "Your khums date is personal. It is not 1 January or the start of Ramadan unless that is when your year began.", p.job ? btn("setup", "✎ Edit answers", "secb") : "");
    if (!C.module("khums")) return h + N.bar("khums") + "</section>";
    if (!p.job) return h + th('<div class="card gempty"><b>Start with a few questions.</b><div class="small" style="margin:6px 0 12px">You only see questions that apply to you. Your income, spending, debts and net worth are read from the other tabs.</div>') + btn("setup", "Answer the questions", "btn pri") + "</div></section>";
    h += '<div class="card kzcard">';
    if (y.loose && p.job === "none") h += !C.ok(["KH-YEAR-NOJOB"]) ? N.bare() : th(E.opt("KH-YEAR-NOJOB", "nojob") === "one" ? "<div>You don't have a job that covers your living costs. One year covers everything you receive, counted from the first of it. Add each amount under My assets with its date.</div><div>" : "<div>You don't have a job that covers your living costs, so each amount you receive has its own year, counted from the day you got it. Add each one under My assets with its date.</div><div>") + rules(["KH-YEAR-NOJOB"]) + "</div>";
    else if (y.loose) h += !C.ok(["KH-YEAR-UNKNOWN"]) ? '<div class="kznote warn">' + t("Your khums date isn't set. Ask the office of your Marja how to set one if you never had one.") + "</div>" : th('<div class="kznote warn">Your khums date isn\'t set. If you don\'t know when you started working and kept no yearly account, you settle with the office or a representative, and that day becomes your khums date.</div><div>') + rules(["KH-YEAR-UNKNOWN", "KH-YEAR-JOB"]) + "</div>";
    else {
      var n = app.dBetween(app.today(), y.due), hj = rtl() ? locDate(y.due, "persian", { day: "2-digit", month: "2-digit", year: "numeric" }) + (fa() ? " هجری شمسی" : " هجري شمسي") + '</span><span class="hj">' + locDate(y.due, "islamic-umalqura", { day: "numeric", month: "long", year: "numeric" }) + (fa() ? " هجری قمری" : " هجري قمري") : esc(app.hjLabel(y.due));
      h += '<div class="kzyr">' + btn("yprev", "‹", "btn", ' aria-label="' + t("Previous khums year") + '"' + (y.n ? "" : " disabled")) + '<div style="flex:1;text-align:center"><b>' + range(y) + '</b><div class="small">' + t(y.now ? "This khums year" : "Earlier khums year") + " · " + t(CAL[p.cal || "gregorian"] + " calendar") + "</div></div>" + btn("ynext", "›", "btn", ' aria-label="' + t("Next khums year") + '"' + (y.now ? " disabled" : "")) + "</div>" +
        '<div class="res">' + tile("Khums date", day(y.due) + (hj ? '</b><span class="hj">' + hj + "</span><b>" : ""), 1) + tile(n >= 0 ? "Days left" : "Days ago", Math.abs(n)) + "</div>";
      if (y.now) { var has = app.T().tasks.some(function (x) { return x.id === "kz-" + y.due; }); h += has ? th('<div class="small">A reminder for this date is on your To-Do list.</div>') : '<div class="kzbtns">' + btn("remind", "Add this date to To-Do") + "</div>"; }
      h += "<div>" + rules(["KH-YEAR-JOB", "KH-YEAR-CAL", "KH-YEAR-MOVE"]) + "</div>";
    }
    return h + "</div></section>";
  }

  function secKhums(m) {
    var r = m.res, y = m.y, over = !y.now, s = m.snap, show = s || r;
    var h = sec("khums", "My khums", "خمس", "One fifth of what is left after your living costs. It has two equal halves.");
    if (!C.module("khums") && !s && !m.paid) return h + N.bar("khums") + "</section>";
    if (!m.p.job && !s) return h + th('<div class="card small">Answer the questions above to see your khums.</div></section>');
    h += '<div class="card kzcard"><div class="kzhead"><div><div class="small">' + (s ? t("Saved on {0}", day(String(s.at).slice(0, 10))) : t(over ? "Khums for this year" : y.loose ? "Khums due now" : "If your khums date were today")) + '</div><div class="kzbig num">' + (show.withheld ? "–" : amt(show.khums)) + "</div></div>" + pill(show.status) + "</div>" + (s ? N.savedBy(s.marja, "snap") : "");
    if (show.withheld) h += N.bare();
    if (r.partial && !r.withheld) show = Object.assign({}, show, { partial: r.partial, gaps: r.gaps }); // what is missing now matters more than what was missing when saved
    if (show.partial && !show.withheld) h += '<div class="kznote warn"><b>' + t("This total isn't complete.") + "</b> " + t(show.partial === 1 ? "{0} entry isn't in it, because we found no documented ruling for that case: {1}." : "{0} entries aren't in it, because we found no documented ruling for those cases: {1}.", dig(show.partial), esc((show.gaps || []).map(function (g) { return J.TOPICS[g] ? titleOf(J.TOPICS[g]) : g; }).join(t(", ")))) + " " + t("That doesn't mean nothing is owed on it. Ask the office of your Marja.") + "</div>";
    if (r.method === "estimate" && !s && !r.withheld) h += th('<div class="kznote warn">This is a rough estimate from your income and spending. Khums is due on what you actually have left, so add your savings and other things you own for a proper figure.</div>');
    if (r.method === "assets" && r.open) h += '<div class="kznote warn">' + t(r.open === 1 ? "{0} item needs an answer from you and isn't counted yet." : "{0} items need an answer from you and aren't counted yet.", dig(r.open)) + "</div>";
    if (s && r.withheld) h += N.bare();
    else if (s && s.khums !== r.khums) h += '<div class="kznote">' + t("Your entries now give {0}. The saved figure doesn't change unless you save again.", amt(r.khums)) + "</div>";
    h += '<div class="res">' + tile(rtl() ? (fa() ? "سهم امام" : "سهم الإمام") : 'Imam\'s share <span class="kzfa" lang="fa">سهم امام</span>', show.withheld || show.imam == null ? "–" : amt(show.imam)) + tile(rtl() ? (fa() ? "سهم سادات" : "سهم السادة") : 'Sayyids\' share <span class="kzfa" lang="fa">سهم سادات</span>', show.withheld || show.sadat == null ? "–" : amt(show.sadat)) + tile("Paid", amt(m.paid)) + tile("Still to pay", show.withheld ? "–" : amt(m.left), 1) + "</div>";
    if (m.due > 0) h += '<div class="gbar" style="--gc:var(--sc)" role="img" aria-label="' + t("{0}% paid", dig(Math.round(Math.min(1, m.paid / m.due) * 100))) + '"><span style="width:' + Math.min(100, m.paid / m.due * 100).toFixed(1) + '%"></span></div>';
    h += '<div class="kzbtns">' + (r.withheld ? "" : btn("snap", "Save this calculation", "btn pri")) + btn("pay", "Record a payment", "btn", ' data-for="khums"') + "</div>";
    if (!show.withheld) h += details("how", "How this was worked out", '<div class="kzcard"><div class="num">' + (rtl() ? "\u2066" : "") + fml(show.formula) + " = " + amt(show.khums) + (rtl() ? "\u2069" : "") + "</div><div>" + t(STATUS_LONG[show.status]) + "</div>" + (r.notes || []).map(function (n) { return "<div>" + esc(t(n.text)) + " " + rules(n.rules) + "</div>"; }).join("") + "<div>" + rules(s ? s.rules : r.rules, s && (s.marja || J.SISTANI)) + "</div></div>");
    if (C.ok(["KH-SPLIT", "KH-SADAT"])) h += details("who", "Who receives it", C.id !== J.SISTANI ? '<div class="kzcard"><div>' + esc(wordsOf(R.get("KH-SPLIT")).plain) + "</div><div>" + rules(["KH-SPLIT", "KH-SADAT"]) + "</div></div>" : th('<div class="kzcard"><div><b>Imam\'s share:</b> it goes to a fully qualified jurist, or is spent as he authorises. Get permission from the office or an authorised representative first.</div><div><b>Sayyids\' share:</b> it goes to a Twelver Shia sayyid in genuine need. No charity qualifies automatically. The app never sends money.</div><div>') + rules(["KH-SPLIT", "KH-SADAT", "KH-INKIND", "KH-DELAY"]) + "</div></div>");
    return h + "</div></section>";
  }

  var STATE = { liable: ["Counts", "p-warn"], prior: ["Counts, earlier year", "p-warn"], exempt: ["Exempt", "p-ok"], later: ["Not yet", "p-none"], clarify: ["Needs an answer", "p-bad"], unverified: ["No ruling found", "p-none"] };
  function secAssets(m) {
    var k = K(), nwm = nwMonth(m.y.to.slice(0, 7)), fresh = nwm ? app.G().nw[nwm].a.filter(function (x) { return x.n && x.v > 0 && !k.assets.some(function (a) { return a.nw === x.n; }); }) : [];
    var h = sec("assets", "My assets", "دارایی‌ها", "List what you own on your khums date. For each one, the app asks only what it needs to tell whether khums applies.", btn("asset", "+ Add", "btn pri"));
    var tips = { gift: ["a gift or prize", ["gift"], "src"], inherit: ["an inheritance", ["inherit"], "src"], home: ["a home or property", ["home", "property"], "cat"], stock: ["business stock or tools", ["stock", "tools"], "cat"], joint: null }, missing = [];
    Object.keys(tips).forEach(function (g) { var x = tips[g]; if (x && (m.p.has || {})[g] && !m.assets.some(function (a) { return x[1].indexOf(a[x[2]]) >= 0; })) missing.push(t(x[0])); });
    h += (C.module("khums") ? "" : N.bar("khums")) + '<div class="card kzcard">';
    if ((m.p.has || {}).joint) h += th('<div class="kznote">For anything you own with someone else, enter only your share.</div>');
    if (missing.length) h += '<div class="kznote">' + t("You said you have {0}, but it isn't listed yet.", missing.join(t(", "))) + "</div>";
    if (!m.assets.length) h += th('<div class="small">Nothing listed yet. Start with your cash and bank balances.</div>');
    else h += "<div>" + m.full.items.map(function (i, n) { var a = m.assets[n], s = STATE[i.state];
      return '<div class="kzrow"><span class="t">' + esc(i.name || t(CAT[a.cat] || "Unnamed")) + '</span><span class="v num">' + (i.value == null ? esc(a.value + " " + a.cur) : amt(i.value)) + '</span><span class="w">' + (a.nw ? (a.gone ? t("No longer in Net worth, so it counts as zero.") : t("From Net worth, {0}.", monthName(a.nwMonth))) + " " : "") + (a.cur && i.value != null ? esc(t("{0} at your rate.", ltr(app.nf.format(a.value) + " " + a.cur)) + " ") : "") + M.valNote(a) + (i.withheld && !C.module("khums") ? "" : esc(t(i.why))) + (i.needs.length ? ' <b style="color:var(--ink)">' + esc(i.needs.map(one).join(" ")) + "</b>" : "") + "</span>" +
        '<span class="b"><span class="pill ' + s[1] + '">' + t(s[0]) + (i.base ? " " + amt(i.base) : "") + "</span>" + (i.status === "consult" || (i.status === "conditional" && i.state !== "unverified" && i.state !== "clarify" && i.state !== "later") ? pill(i.status) : "") + btn("asset", i.state === "clarify" ? "Answer" : "Edit", "sbtn", idA(a.id)) + rules(i.rules) + "</span></div>"; }).join("") + "</div>";
    if (fresh.length) h += '<div class="kzbtns">' + btn("nwadd", t(fresh.length === 1 ? "Bring in {0} item from Net worth" : "Bring in {0} items from Net worth", dig(fresh.length))) + "</div>";
    h += "</div>";
    // debts, shared with Goals
    h += th('<div class="card kzcard"><h3>Debts</h3><div class="small">Read from the debt planner in Goals.' + (E.own && C.ok(["KH-DEBT"]) ? " A debt only reduces khums if it was for living or business costs and the timing fits." : "") + "</div>");
    if (!m.debts.length) h += th('<div class="small">No debts in Goals.</div>');
    else h += "<div>" + m.full.deductions.filter(function (d, i) { return i < m.debts.length; }).map(function (d, i) { var b = m.debts[i];
      return '<div class="kzrow"><span class="t">' + esc(d.name) + '</span><span class="v num">' + amt(+b.bal) + '</span><span class="w">' + esc(t(d.why)) + '</span><span class="b"><span class="pill ' + (d.used ? "p-ok" : "p-none") + '">' + (d.used ? t("Deducted {0}", amt(d.used)) : t("Not deducted")) + "</span>" + btn("debt", d.open ? "Answer" : "Edit", "sbtn", idA(b.id)) + "</span></div>"; }).join("") + "</div>";
    h += "<div>" + rules(["KH-DEBT", "KH-DEBT-ASSET"]) + "</div></div>";
    var oth = m.full.deductions.slice(m.debts.length);
    h += '<div class="card kzcard"><h3>' + t("Other deductions this year") + "</h3>" + (oth.length ? "<div>" + oth.map(function (d) { return '<div class="kzrow"><span class="t">' + esc(t(d.name)) + '</span><span class="v num">' + amt(d.used) + '</span><span class="w">' + esc(t(d.why)) + "</span></div>"; }).join("") + "</div>" : th('<div class="small">For settled money you spent on living costs, or a business loss this year.</div>')) + '<div class="kzbtns">' + btn("extra", oth.length ? "Edit" : "Add") + "</div><div>" + rules(["KH-REPLACE", "KH-LOSS"]) + "</div></div>";
    // currencies
    h += th('<div class="card kzcard"><h3>Exchange rates</h3><div class="small">For things you hold in another currency. Type a rate in, or accept one from Market prices. The app never guesses or changes a rate by itself.</div>') + (k.rates.length ? "<div>" + k.rates.map(function (r) { return '<div class="kzrow"><span class="t">' + ltr("1 " + esc(r.code) + " = " + esc(r.rate) + " " + esc(window.HK_CUR || t("in your currency"))) + '</span><span class="v">' + btn("rate", "Edit", "sbtn", idA(r.id)) + '</span><span class="w">' + day(r.date) + (r.source ? " · " + esc(r.source) : "") + "</span></div>"; }).join("") + "</div>" : "") + '<div class="kzbtns">' + btn("rate", "+ Add a rate") + "</div></div>";
    return h + "</section>";
  }

  function secSpend(m) {
    var f = m.flow, top = Math.max(f.income, f.l, 1), left = E.num(E.dec(f.income) - E.dec(f.l));
    var bar = function (n, v, c) { return '<div class="bkrow"><b>' + t(n) + '</b><b class="num">' + amt(v) + '</b><div class="bktrack"><span style="width:' + Math.min(100, v / top * 100).toFixed(1) + "%;background:" + c + '"></span></div></div>'; };
    var h = sec("spend", "Income and living costs", "درآمد و مؤونه", t("Read from the Month tab for {0} to {1}. Change amounts there and they update here.", day(m.y.from), day(m.y.to)));
    h += '<div class="card kzcard"><div class="kzbars">' + bar("Income", f.income, "#0284c7") + bar("Living costs", f.l, "#db2777") + (left > 0 ? bar("Left over", left, "#0d9488") : "") + "</div>";
    if (f.s || f.x) h += '<div class="small">' + t("Not taken off as living costs: {0}.", [f.s && t("{0} saved", amt(f.s)), f.x && t("{0} you marked as not a living cost", amt(f.x))].filter(Boolean).join(t(" and "))) + "</div>";
    if (f.kz) h += '<div class="small">' + t("Khums, zakat, fidya and radd al-mazalim payments logged as expenses ({0}) are left out.", amt(f.kz)) + "</div>";
    f.ask.forEach(function (k) { h += '<div class="kznote warn">' + t("Your khums year changes during {0}. How much of that month's income came on or after your khums date?", monthName(k)) + " " + btn("split", "Answer", "sbtn", ' data-id="' + k + '"') + "</div>"; });
    if (m.assets.length) { var mine = E.num(m.full.items.reduce(function (a, i, n) { return ["income", "gift"].indexOf(m.assets[n].src) >= 0 && ["save", "trade", "invest", "work", "lent"].indexOf(m.assets[n].use) >= 0 && i.value ? a + E.dec(i.value) : a; }, 0n));
      h += '<div class="small">' + t("Check: your records suggest about {0} should be left from this year. You have listed {1} of this year's money and investments. A big gap usually means something is missing on one side.", amt(m.est.base), amt(mine)) + "</div>"; }
    h += details("cats", "What counts as a living cost", th('<div class="small">' + (C.ok(["KH-LIVING"]) ? "A cost counts only if it fits your normal standard of living, isn\'t wasteful, and was used this year." : "") + '</div><div class="kzcats">') + app.cats().map(function (c) { var is = treat(c); return "<label><span>" + esc(cat(c)) + '</span><select data-cat="' + esc(c) + '">' + [["l", "Living cost"], ["s", "Savings, still mine"], ["x", "Not a living cost"]].map(function (o) { return '<option value="' + o[0] + '"' + (is === o[0] ? " selected" : "") + ">" + t(o[1]) + "</option>"; }).join("") + "</select></label>"; }).join("") + "</div>");
    h += '<div class="kzbtns">' + btn("notliable", m.extra.notLiable ? t("Income khums doesn't apply to: {0}", amt(m.extra.notLiable)) : "Some of this income isn't liable") + "</div><div>" + rules(["KH-INCOME", "KH-LIVING", "KH-EXCESS", "KH-WORKCOST", "KH-LEFTOVER", "KH-EXEMPT"]) + "</div>";
    return h + "</div></section>";
  }

  function secPast(m) {
    var k = K(), h = sec("past", "Earlier years", "سال‌های گذشته", "Khums you haven't paid from before. Amounts you aren't sure about are listed but never added up.", btn("past", "+ Add", "btn pri"));
    h += '<div class="card kzcard">';
    if (!k.past.length) h += '<div class="small">' + t(m.p.paidBefore === "no" ? "You said you haven't paid khums before. Add each year you know about, and list the ones you're unsure of." : "Nothing here.") + "</div>";
    else {
      h += '<div class="res">' + tile("Known amounts", amt(m.past.known)) + tile("Paid", amt(m.pastPaid)) + tile("Still to pay", amt(m.pastLeft), 1) + tile("Years to settle", m.past.uncertain) + "</div><div>" + k.past.map(function (p) { var sure = p.sure === "yes";
        return '<div class="kzrow"><span class="t">' + esc(p.label) + '</span><span class="v num">' + (sure ? amt(+p.amt || 0) : t("Unknown")) + '</span><span class="w">' + (sure ? "" : t(C.ok(["KH-PAST-DOUBT"]) ? "Not added up. Doubtful amounts are settled with the office or a representative (musalaha, مصالحه)." : "Not added up. Ask the office of your Marja.") + " ") + esc(p.note || "") + '</span><span class="b">' + pill(sure ? "conditional" : "consult") + btn("past", "Edit", "sbtn", idA(p.id)) + "</span></div>"; }).join("") + "</div>" +
        '<div class="kzbtns">' + btn("pay", "Record a payment", "btn", ' data-for="past"') + "</div>";
    }
    return h + th('<div class="small">' + (C.ok(["KH-DELAY"]) ? "Paying in instalments needs an arrangement with the office or an authorised representative." : "") + "</div><div>") + rules(["KH-PAST", "KH-PAST-DOUBT", "KH-SETTLE", "KH-DELAY"]) + "</div></div></section>";
  }

  function giveText(r) { var g = r.give && dig(t(r.give)); return g && r.money != null ? t("{0}, worth {1}", g, amt(r.money)) : r.money != null ? amt(r.money) : g; }
  function secZakat(m) {
    var h = sec("zakat", "My zakat", "زکات مال", "Separate from khums, with its own list of things it applies to.", C.module("zakat") ? btn("zakat", "+ Add", "btn pri") : "");
    if (!C.module("zakat")) { h += N.bar("zakat"); if (!m.zakat.length) return h + "</section>"; }
    h += '<div class="card kzcard">' + (C.ok(["ZK-ITEMS"]) && E.opt("ZK-ITEMS", "cash") ? '<div class="kznote">' + esc(wordsOf(R.get("ZK-ITEMS")).plain) + " " + t("The app doesn't work out zakat on money. Ask his office.") + "</div>" : C.ok(["ZK-ITEMS"]) ? th('<div class="kznote">Zakat does not apply to ordinary cash, bank balances or salary savings in any currency. Those come under khums.</div>') : "");
    var hasMap = { crops: ["crops", ["wheat", "barley", "dates", "raisins"]], coins: ["gold or silver coins", ["gold", "silver"]], animals: ["livestock", ["camel", "cow", "sheep"]], stock: ["business stock", ["trade"]] }, miss = [];
    Object.keys(hasMap).forEach(function (g) { if ((m.p.has || {})[g] && !m.zakat.some(function (z) { return hasMap[g][1].indexOf(z.item.kind) >= 0; })) miss.push(t(hasMap[g][0])); });
    if (miss.length) h += '<div class="kznote">' + t(miss.length > 1 ? "You said you have {0}. Add each one to check." : "You said you have {0}. Add it to check.", miss.join(t(", "))) + "</div>";
    if (!m.zakat.length) h += th('<div class="small">Add crops, gold or silver coins, livestock or trade goods to check them.</div>');
    else h += "<div>" + m.zakat.map(function (x) { var r = x.res, i = x.item;
      return '<div class="kzrow"><span class="t">' + kind(i.kind) + (i.name ? " · " + esc(i.name) : "") + '</span><span class="v">' + (M.newer("zakat", i) ? t("Replaced") : r.due ? t("Due") : r.open ? "–" : t("Nothing due")) + '</span><span class="w">' + (r.due ? '<b style="color:var(--ink)">' + t("Give {0}.", esc(giveText(r))) + "</b> " : "") + esc(t(r.why)) + (r.formula ? " <span class=\"num\">" + fml(r.formula) + ".</span>" : "") + (r.needs.length ? ' <b style="color:var(--ink)">' + esc(r.needs.map(one).join(" ")) + "</b>" : "") + '</span><span class="b">' + (i.kind === "trade" && !r.withheld && (R.get("ZK-TRADE") || {}).cls === "wajib" ? th('<span class="pill p-warn">Obligatory precaution</span>') : "") + pill(r.status) + (x.held ? N.savedBy(x.held.m) + M.again("zakat", i) : r.withheld ? "" : btn("zakat", r.open ? "Answer" : "Edit", "sbtn", idA(i.id))) + rules(r.rules, x.held && x.held.m) + "</span></div>"; }).join("") + '</div><div class="kzbtns">' + btn("pay", "Record a payment", "btn", ' data-for="zakat"') + "</div>";
    return h + "<div>" + rules(["ZK-ITEMS", "ZK-YEAR", "ZK-OWNER"]) + "</div></div></section>";
  }

  function secFitra(m) {
    var f = m.fitra, k = K(), eid = app.nextHijri(10, 1), started = Object.keys(k.fitra).length, h = sec("fitra", "Zakat al-Fitra", "زکات فطره", "Paid at the end of Ramadan for yourself and everyone you support.", started && !m.fitraHeld && C.module("fitra") ? btn("fitra", "✎ Edit", "secb") : "");
    if (!C.module("fitra") && !m.fitraHeld) return h + N.bar("fitra") + "</section>";
    h += '<div class="card kzcard">';
    if (!started) h += th('<div class="small">Work out how much food, or its price where you live.</div><div class="kzbtns">') + btn("fitra", "Work it out", "btn pri") + "</div>";
    else {
      var y = fitraYear(app.today()), paid = E.paid(k.pay, function (x) { return x.for === "fitra" && x.year === y; });
      h += '<div class="res">' + tile("People", f.people || 0) + tile("Food", f.due ? t("about {0} kg", dig(f.kg)) : "–") + tile("Price of that food", f.money != null ? amt(f.money) : "–", 1) + tile(t("Paid for {0}", dig(y)), amt(paid)) + "</div><div>" + pill(f.status) + " " + esc(t(f.why)) + (f.needs.length ? " <b>" + esc(f.needs.map(one).join(" ")) + "</b>" : "") + "</div>" + (m.fitraHeld ? N.savedBy(m.fitraHeld.m) + (C.module("fitra") ? '<div class="kzbtns">' + btn("fitraagain", "Work it out again with my current Marja") + "</div>" : "") : "");
      if (f.due && f.money == null) h += th('<div class="small">Add the price per kilo in your town to see the amount in money.</div>');
      if (f.due) h += '<div class="kzbtns">' + btn("pay", "Record a payment", "btn", ' data-for="fitra"') + "</div>";
    }
    if (eid) h += '<div class="small">' + t("Next Eid al-Fitr: about {0}. It can differ by a day from the moon sighting.", day(eid)) + "</div>";
    if (C.id !== J.SISTANI && R.get("FT-TIME")) h += '<div class="small">' + esc(wordsOf(R.get("FT-TIME")).plain) + "</div>";
    if (C.id === J.SISTANI) h += th('<div class="small">Pay or set it aside before the Eid prayer if you pray it (obligatory precaution). Otherwise pay by noon on Eid day. Paying before Ramadan isn\'t valid.</div>');
    return h + "<div>" + rules(["FT-WHO", "FT-FOOD", "FT-GUEST", "FT-TIME", "FT-SAYYID", "FT-MOVE"]) + "</div></div></section>";
  }

  function payFor(p) { if (p.for === "past") { var x = find("past", p.pastId); return t(FOR.past) + (x ? ": " + x.label : ""); } if (p.for === "khums") return (E.okDate(p.year) ? t("Khums, year from {0}", day(p.year)) : t("Khums, no fixed year")) + (p.share ? " · " + t(SHARE[p.share]) : ""); var ref = M.refName(p); return t(FOR[p.for] || "Payment") + (ref ? ": " + ref : ""); }
  function secPay() {
    var k = K(), gone = {}; k.pay.forEach(function (p) { if (p.voids) gone[p.voids] = p; });
    var l = k.pay.filter(function (p) { return !p.voids; }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    var h = sec("pay", "Payments", "پرداخت‌ها", "A record of what you paid. Payments can't be edited or deleted, only cancelled, so the history stays complete.", btn("pay", "+ Record", "btn pri"));
    h += '<div class="card kzcard">' + (l.length ? "<div>" + l.map(function (p) { var c = gone[p.id];
      return '<div class="kzrow' + (c ? " void" : "") + '"><span class="t">' + esc(payFor(p)) + '</span><span class="v num">' + (+p.amt ? amt(+p.amt) : M.countText(p, p.unit) || amt(0)) + '</span><span class="w">' + day(p.date) + (+p.amt && M.countText(p, p.unit) ? " · " + M.countText(p, p.unit) : "") + (p.to ? " · " + t("to {0}", esc(p.to)) : "") + (p.auth === "yes" ? " · " + t("with permission") : "") + (p.log && !c ? " · " + t("logged as an expense") : "") + (p.note ? " · " + esc(p.note) : "") + (c ? " · " + t("Cancelled on {0}", day(c.date)) + (c.note ? ": " + esc(c.note) : "") : "") + "</span>" + (c ? "" : '<span class="b">' + (p.for === "sadaqa" ? "" : N.chip(p.marja)) + btn("void", "Cancel this payment", "sbtn", idA(p.id)) + "</span>") + "</div>"; }).join("") + "</div>" : th('<div class="small">No payments recorded yet.</div>'));
    return h + "</div></section>";
  }

  function reportRows(m) {
    var f = m.full, st = function (s) { return f.items.filter(function (i) { return i.state === s; }); }, val = function (l) { return E.num(l.reduce(function (a, i) { return a + E.dec(i.value || 0); }, 0n)); }, r = m.snap || m.res, nv = t("No ruling found"), hide = function (v) { return r.withheld ? nv : v; }, by = function (x) { return N.suffix(x); };
    var zp = E.paid(K().pay, function (x) { return x.for === "zakat"; });
    var low = function (x) { var w = t((STATUS[x] || STATUS.conditional)[0]); return w.toLowerCase(); };
    return [["Income", amt(m.flow.income)], ["Living costs", amt(m.flow.l)], ["Income left over", m.est.withheld ? nv : amt(m.est.base)], ["Assets that count for khums", f.withheld ? nv : amt(E.plusN(f.pool, f.prior))], ["Assets that are exempt", f.withheld ? nv : amt(val(st("exempt")))], ["Assets that need an answer or aren't due yet", dig(st("clarify").length + st("later").length)], ["Debts and other deductions", amt(f.deducted)],
      [t(r.partial && !r.withheld ? "Khums, not complete ({0})" : "Khums ({0})", low(r.status)) + by(m.snap && (m.snap.marja || J.SISTANI)), hide(amt(r.khums))], ["Imam's share", hide(r.imam == null ? "–" : amt(r.imam))], ["Sayyids' share", hide(r.sadat == null ? "–" : amt(r.sadat))]]
      .concat(m.zakat.filter(function (z) { return z.res.due; }).map(function (z) { return [t("Zakat: {0} ({1})", kind(z.item.kind), low(z.res.status)) + by(z.held && z.held.m), giveText(z.res)]; }))
      .concat(m.fitra.due ? [[t("Zakat al-Fitra") + by(m.fitraHeld && m.fitraHeld.m), giveText(m.fitra)]] : [])
      .concat(M.reportRows(now0(m)))
      .concat([["Khums paid for this year", amt(m.paid)], ["Zakat paid, all time", amt(zp)], ["Khums still to pay for this year", hide(amt(m.left))], ["Known khums still to pay from earlier years", amt(m.pastLeft)], ["Earlier years still to settle with the office", dig(m.past.uncertain)]]).map(function (x) { return [t(x[0]), x[1]]; });
  }
  function secReport(m) {
    var k = K(), h = sec("report", "Yearly report", "گزارش سالانه", range(m.y));
    h += '<div class="card kzcard">' + N.basis() + '<table class="kztab"><tbody>' + reportRows(m).map(function (r) { return "<tr><td>" + esc(r[0]) + '</td><td class="num">' + esc(r[1]) + "</td></tr>"; }).join("") + '</tbody></table><div class="kzbtns">' + btn("print", "Print or save as PDF") + btn("csv", "Download for Excel") + '</div><div class="small" id="kzcsvmsg" role="status"></div></div>' + M.yearsCard();
    if (k.snaps.length) h += '<div class="card kzcard"><h3>' + t("Saved calculations") + "</h3><div>" + k.snaps.slice().sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); }).map(function (s) { return '<div class="kzrow"><span class="t">' + (E.okDate(s.from) ? range(s) : t("Saved figure")) + '</span><span class="v num">' + amt(s.khums) + '</span><span class="w">' + t("Saved {0}", day(String(s.at).slice(0, 10))) + " · " + fml(s.formula) + " · " + t("rulings version {0}", ltr(esc(String(s.rulesVersion).slice(0, 10)))) + '</span><span class="b">' + N.chip(s.marja) + pill(s.status) + btn("snapview", "See details", "sbtn", idA(s.id)) + "</span></div>"; }).join("") + "</div></div>";
    return h + "</section>";
  }

  function secRules() {
    var G = [["year", "Khums year"], ["income", "Income"], ["expenses", "Living costs"], ["assets", "Assets and business"], ["debts", "Debts and losses"], ["past", "Earlier years and late payment"], ["paying", "Who receives khums"], ["zakat", "Zakat"], ["fitra", "Zakat al-Fitra"], ["kaf", "Kaffarah"], ["fid", "Fidya"], ["radd", "Radd al-Mazalim"], ["nadhr", "Vows and oaths"], ["sadaqa", "Recommended charity"]];
    return sec("rules", "Rulings used here", "احکام", "Short summaries in our own words, each linked to its official source. This is information, not a fatwa. For your own case, ask the office or an authorised representative.") +
      N.rulesTop() + (!R.LIST.length ? "" : '<div class="card kzcard">' + G.map(function (g) { var l = R.LIST.filter(function (r) { return r.subject === g[0]; }); return !l.length ? "" : details("r-" + g[0], t(g[1]) + " (" + dig(l.length) + ")", l.map(function (r) { return '<div class="kzrule">' + ruleHtml(r) + "</div>"; }).join("")); }).join("") + "</div>") +
      (!R.OPEN.length ? "</section>" : '<div class="card kzcard">' + details("open", t("Questions still open ({0})", dig(R.OPEN.length)), R.OPEN.map(function (o) { var f = rtl() && BOOK[lang()].OPEN[o.id], q = { title: f ? f[0] : o.title, text: f ? f[1] : o.text, rule: o.rule }; return '<div class="kzrule"><b>' + esc(q.title) + "</b><div>" + esc(q.text) + "</div>" + (q.rule ? "<div>" + rules([q.rule]) + "</div>" : "") + "</div>"; }).join("")) + (fa() ? details("terms", t("Persian wording to check ({0})", dig(BOOK.fa.REVIEW.length)), "<ul>" + BOOK.fa.REVIEW.map(function (x) { return "<li><b>" + esc(x[0]) + "</b> (<bdi>" + esc(x[1]) + "</bdi>): " + esc(x[2]) + "</li>"; }).join("") + "</ul>") : "") + "</div></section>");
  }

  // Direction, language and the few texts that live in index.html.
  function applyLang() {
    var v = $("v-khums"); [v, $("kzform")].forEach(function (x) { x.dir = rtl() ? "rtl" : "ltr"; x.lang = lang(); });
    v.querySelectorAll("[data-t]").forEach(function (x) { x.textContent = t(x.dataset.t); });
    v.querySelectorAll(".mtools [aria-label],.gnav").forEach(function (x) { x.dataset.al = x.dataset.al || x.getAttribute("aria-label"); x.setAttribute("aria-label", HK.t(x.dataset.al)); });
  }
  function render() {
    var b = $("kzbody"); if (!b) return; applyLang();
    var ae = document.activeElement, fc = ae && b.contains(ae) && ae.dataset ? ae.dataset.cat : null, m = model();
    b.innerHTML = (syncOk ? "" : th('<div class="kznote bad" style="margin-bottom:4px">This tab is saved on this device only. The database needs a one-time update before it can sync: see “Create the tables” in the setup notes.</div>')) +
      N.sec() + M.overview(now0(m)) + secYear(m) + secKhums(m) + secAssets(m) + M.prices() + secSpend(m) + secPast(m) + secZakat(m) + secFitra(m) + M.kaf() + M.fid() + M.radd() + M.nadhr() + M.sadaqa() + secPay() + secReport(m) + secRules();
    M.auto(); N.load();
    if (fc) { var s = [].find.call(b.querySelectorAll("select[data-cat]"), function (x) { return x.dataset.cat === fc; }); if (s) s.focus({ preventScroll: true }); }
  }

  /* ---------- sheets: a form is a list of fields that depends on the answers so far ---------- */
  function fieldHtml(f, d) {
    var v = d[f.k], id = "kzf-" + f.k, hint = f.hint ? '<span class="small">' + f.hint + "</span>" : "";
    if (f.t === "html") return f.html;
    if (f.t === "chks") return '<div class="fld">' + f.label + f.opts.map(function (o) { return '<label class="chk"><input type="checkbox" data-k="' + f.k + '" data-o="' + o[0] + '"' + ((v || {})[o[0]] ? " checked" : "") + '><span style="color:var(--ink)">' + t(o[1]) + "</span></label>"; }).join("") + "</div>";
    if (f.t === "chk") return '<label class="chk"><input type="checkbox" data-k="' + f.k + '"' + (v ? " checked" : "") + "><span>" + f.label + " " + hint + "</span></label>";
    if (f.t === "sel") return '<label class="fld">' + f.label + '<select id="' + id + '" data-k="' + f.k + '"><option value="">' + (f.none || t("Choose…")) + "</option>" + f.opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (v === o[0] ? " selected" : "") + ">" + esc(f.raw ? o[1] : t(o[1])) + "</option>"; }).join("") + "</select>" + hint + "</label>";
    return '<label class="fld">' + f.label + '<input id="' + id + '" data-k="' + f.k + '"' + (f.t === "date" ? ' type="date"' : f.t === "amt" || f.t === "num" ? ' inputmode="decimal" autocomplete="off" dir="ltr"' : ' maxlength="' + (f.max || 80) + '" autocomplete="off"') + ' value="' + esc(v == null ? "" : v) + '" placeholder="' + esc(f.ph || (f.t === "amt" ? dig(fa() ? "0" : "0.00") : "")) + '">' + hint + "</label>";
  }
  function drawForm() {
    var ae = document.activeElement, fk = ae && $("kzform").contains(ae) ? ae.id : "", h = '<div class="grab"></div><div class="kztop">' + (trail.length ? '<button type="button" class="btn" data-f="back"><span aria-hidden="true">' + (rtl() ? "→" : "←") + "</span> " + t("Back") + "</button>" : "<span></span>") + "<h2>" + (form.raw ? form.title : t(form.title)) + '</h2><button type="button" class="dclose" data-f="close" aria-label="' + esc(t("Close")) + '">✕</button></div>';
    form.shown = form.fields(form.d).filter(Boolean); form.shown.forEach(function (f) { h += fieldHtml(f, form.d); });
    h += '<div class="err" id="kzerr" role="alert"></div><div class="acts">' + (form.del ? '<button type="button" class="btn dan" data-f="del">' + t(form.sure ? "Really delete?" : "Delete") + "</button>" : "") + '<span style="flex:1"></span><button type="button" class="btn" data-f="close">' + t(form.save ? "Cancel" : "Close") + "</button>" + (form.save ? '<button type="submit" class="btn pri">' + t(form.ok || "Save") + "</button>" : "") + "</div>";
    $("kzform").innerHTML = h; if (fk && $(fk)) $(fk).focus();
  }
  var trail = []; // the windows underneath: opening one from inside another keeps the first, as it was left, for the Back button
  function openForm(o) {
    if (form) { var b = document.activeElement; trail.push({ form: form, top: $("kzform").scrollTop, act: b && b.dataset.act, id: b && b.dataset.id }); }
    form = o; o.d = o.d || {}; drawForm(); $("kzdlg").classList.add("show"); $("kzform").scrollTop = 0;
    setTimeout(function () { var f = $("kzform").querySelector("input,select") || $("kzform").querySelector("[data-f]"); if (f) f.focus({ preventScroll: true }); }, 60);
  }
  function backForm() {
    var x = trail.pop(); if (!x) return closeForm(); form = x.form; drawForm(); $("kzform").scrollTop = x.top;
    var f = [].find.call($("kzform").querySelectorAll("[data-act]"), function (b) { return b.dataset.act === x.act && b.dataset.id === x.id; }) || $("kzform").querySelector("[data-f]"); f.focus({ preventScroll: true });
  }
  function closeForm() { $("kzdlg").classList.remove("show"); form = null; trail = []; }
  // Reads the visible fields only, so answers to questions that no longer apply are dropped.
  function readForm() {
    var o = {}, bad = null;
    form.shown.forEach(function (f) {
      if (!f.k) return; var v = form.d[f.k];
      if (f.t === "amt" || f.t === "num") { if (v === "" || v == null) return; v = latin(v); var n = f.t === "num" ? String(v).replace(/,/g, "").trim() : app.parseAmt(v); if (f.t === "num" ? !/^\d*\.?\d+$|^\d+\.$/.test(n) : !(n >= 0)) { bad = bad || t("Check the number in “{0}”.", f.plain); return; } o[f.k] = n; }
      else if (f.t === "date") { if (!v) return; if (!E.okDate(v)) { bad = bad || "Check the date."; return; } o[f.k] = v; }
      else if (typeof v === "string") { v = v.replace(/\s+/g, " ").trim().slice(0, f.max || 80); if (v) o[f.k] = v; }
      else if (v) o[f.k] = v;
    });
    return { d: o, bad: bad };
  }
  var F = function (k, type, label, more) { label = t(label); var o = Object.assign({ k: k, t: type, label: label, plain: label.replace(/<[^>]*>/g, "") }, more || {}); ["hint", "ph", "none"].forEach(function (x) { if (o[x]) o[x] = t(o[x]); }); return o; };
  var curOpts = function () { return K().rates.map(function (r) { return r.code; }).filter(function (c, i, a) { return a.indexOf(c) === i; }).map(function (c) { return [c, c]; }); };
  var note = function (x, cls) { return { t: "html", html: '<div class="kznote ' + (cls || "") + '">' + t(x) + "</div>" }; };
  function upsert(list, id, d) { var l = K()[list], i = l.findIndex(function (x) { return x.id === id; }); d.id = id || app.gid(); if (i >= 0) l[i] = d; else l.push(d); }
  function remover(list, id) { return id ? function () { K()[list] = K()[list].filter(function (x) { return x.id !== id; }); } : null; }

  var FORMS = {
    setup: function () {
      openForm({ title: "About you", d: JSON.parse(JSON.stringify(K().profile)), fields: function (d) {
        var w = d.job && d.job !== "none";
        return [F("job", "sel", "Do you have work that covers your living costs?", { opts: [["work", "Yes, I'm employed"], ["own", "Yes, my own business or trade"], ["none", "No (student, homemaker, supported by others…)"]] }),
          w && F("knows", "sel", "Do you know your khums date?", { opts: [["have", "Yes, I already have one"], ["start", "No, but I know when I started working"], ["no", "No, I don't know either"]] }),
          w && d.knows === "have" && F("start", "date", "The first day of a khums year you have used", { hint: "Any past year works. Later years follow from it." }),
          w && d.knows === "start" && F("start", "date", "First day you started working or trading", C.id === J.SISTANI ? { hint: "Your khums year begins on this day, not on your first payday." } : { work: { hint: "Your khums year begins on the day you started working." }, profit: { hint: "Your khums year begins with your first income or profit, so enter that day." }, either: { hint: "An employee's year begins with work, a trader's with the first income and a farmer's with the harvest." } }[E.opt("KH-YEAR-JOB", "start")] || {}),
          w && d.knows === "no" && C.ok(["KH-YEAR-UNKNOWN"]) && note("Settle with the office or an authorised representative. The day you settle becomes your khums date, and you can enter it here afterwards.", "warn"),
          w && d.knows && d.knows !== "no" && F("cal", "sel", "Count years by", { opts: opts(CAL), none: "Gregorian (default)" }),
          F("paidBefore", "sel", "Have you paid khums before?", { opts: [["yes", "Yes, every year"], ["some", "Some years"], ["no", "No"]] }),
          F("has", "chks", "Which of these apply to you?", { opts: [["gift", "I received a gift or prize this year"], ["inherit", "I received an inheritance"], ["home", "I own a home or property"], ["stock", "I have business stock or tools"], ["coins", "I own gold or silver coins"], ["crops", "I grow wheat, barley, dates or grapes"], ["animals", "I own camels, cattle, sheep or goats"], ["joint", "I own something jointly"]] }),
          F("deps", "num", "How many people do you support, including yourself?", { ph: "Optional" }),
          F("place", "text", "City and country", { ph: "Optional" }), F("work", "text", "Occupation", { ph: "Optional" }), F("family", "sel", "Marital status", { opts: [["single", "Single"], ["married", "Married"], ["other", "Other"]], none: "Prefer not to say" })];
      }, save: function (d) {
        if (!d.job) return "Answer the question about work.";
        if (d.job !== "none" && !d.knows) return "Tell us whether you know your khums date.";
        if (d.job !== "none" && d.knows !== "no") { if (!d.start) return "Enter the date."; if (d.start > app.today()) return "The date can't be in the future."; }
        if (K().profile.follows) d.follows = K().profile.follows; // the old question, kept as it was answered
        K().profile = d; yearShift = 0;
      } });
    },
    asset: function (id) {
      var a = id ? find("assets", id) : null; if (id && !a) return; var job = K().profile.job;
      openForm({ title: a ? "Edit asset" : "Add an asset", d: Object.assign({}, a), del: remover("assets", id), fields: function (d) {
        var inc = d.src === "income" || (d.src === "gift" && ["no", "standing"].indexOf(E.opt("KH-INCIDENTAL", "gift")) < 0 && d.big !== "no") || (d.src === "inherit" && d.heir === "unexpected" && E.opt("KH-INHERIT", "far") !== "no") || (d.src === "exempt" && !E.own && (E.opt("KH-EXEMPT", d.ex) === "yes" || (E.opt("KH-EXEMPT", d.ex) === "over" && d.std === "over"))), asks = d.src && ["oldneed", "oldinc", "unsure"].indexOf(d.src) < 0 && !(d.src === "inherit" && (d.owed === "yes" || !d.heir));
        var cap = E.own ? "" : d.use === "work" || d.use === "trade" ? (d.use === "work" && E.opt("KH-TOOLS", "cap")) || E.opt("KH-CAPITAL", "cap") || "" : "", onSale = E.opt("KH-GAIN-TRADE", "when") === "sale", over = d.src === "exempt" && E.opt("KH-EXEMPT", d.ex) === "over", sunna = d.src === "exempt" && E.opt("KH-EXEMPT", d.ex) === "sunna";
        var settled = !inc && (d.src === "paid" || d.src === "exempt" || d.src === "gift" || (d.src === "inherit" && d.heir)), pers = d.use === "personal" && (inc || d.src === "loan"), exemptLoan = d.use === "personal" && d.used === "yes" && d.std === "ok";
        var useKeys = inc ? Object.keys(USE) : d.src === "loan" ? ["personal", "trade", "work", "invest"] : ["save", "personal", "trade", "work", "invest"];
        var curs = curOpts();
        return [d.nw ? note(t("“{0}” takes its name and value from Net worth in Goals.", esc(d.nw))) : F("name", "text", "Name", { ph: "e.g. Savings account" }),
          F("cat", "sel", "What is it?", { opts: opts(CAT) }),
          !d.nw && F("value", "amt", "Value on your khums date", { hint: d.cat === "stock" ? "What you could sell the stock for as a whole." : "Your own share only." }),
          !d.nw && curs.length && F("cur", "sel", "Currency", { raw: true, opts: curs, none: window.HK_CUR || "My main currency" }),
          F("src", "sel", "Where did the money for it come from?", { opts: opts(SRC), hint: "If it came from more than one place, add each part separately." }),
          d.src === "inherit" && F("owed", "sel", "Did the person who died owe khums?", { opts: [["no", "No, or not that I know of"], ["yes", "Yes"]] }),
          d.src === "inherit" && d.owed !== "yes" && F("heir", "sel", "Who did you inherit from?", { opts: [["close", "My parent or child"], ["expected", "Another relative, and I could expect it"], ["unexpected", "Another relative, and it was unexpected"]] }),
          d.src === "gift" && E.opt("KH-INCIDENTAL", "gift") === "notable" && F("big", "sel", "Is it a valuable gift?", { opts: YN }),
          d.src === "exempt" && !E.own && F("ex", "sel", "Which one is it?", { opts: [["mahr", "Mahr"], ["khul", "A khul' payment"], ["blood", "Blood money"]] }),
          over && F("std", "sel", "Does it fit your normal standing?", { opts: [["ok", "Yes, it's normal for someone in my position"], ["over", "No, it's more than that"]] }),
          over && d.std === "over" && F("excess", "amt", "How much of it is above your normal standing?"),
          sunna && F("std", "sel", "Is it more than mahr al-sunna (500 dirhams of silver)?", { hint: "Ask his office what that comes to today.", opts: [["ok", "No"], ["over", "Yes"]] }),
          sunna && d.std === "over" && F("excess", "amt", "How much of it is above mahr al-sunna?"),
          asks && F("use", "sel", "What is it for?", { opts: opts(USE, useKeys) }),
          pers && F("used", "sel", "Did you need it and use it this khums year?", { opts: [["yes", "Yes"], ["ready", "Needed and kept ready, but not used"], ["no", "No"]] }),
          pers && d.used === "yes" && F("std", "sel", "Does it fit your normal standard of living?", { opts: [["ok", "Yes, it's normal for someone in my position"], ["over", "No, it's more than that"]] }),
          pers && inc && d.used === "yes" && d.std === "over" && F("excess", "amt", "How much of the cost is above your normal standard?"),
          inc && d.use === "mixed" && E.opt("KH-MIXED", "mix") === "share" && F("part", "num", "How much of its use is for work, in percent?", { ph: "0 to 100" }),
          inc && d.use === "mixed" && (E.own || E.opt("KH-MIXED", "mix") === "kind") && F("mix", "sel", "How would people see it?", { opts: [["living", "A normal personal item I also use for work"], ["tool", "A work item people wouldn't buy for personal use"], ["little", "Almost only for work"]].concat(E.own ? [] : [["unsure", "It can't be settled"]]) }),
          inc && d.use === "mixed" && d.mix === "tool" && F("normal", "amt", "Price of a normal one for personal use"),
          inc && d.use === "build" && E.opt("KH-HOMEBUILD", "home") !== "no" && F("only", "sel", "Is building bit by bit your only way to own a home, and normal for people like you?", { opts: YN }),
          inc && d.use === "lent" && d.cat === "rentdep" && E.opt("KH-DEPOSIT", "dep") === "need" && F("need", "sel", "Is this deposit the only way you can rent your home?", { opts: YN }),
          inc && d.use === "save" && d.src !== "gift" && d.cat !== "crypto" && E.opt("KH-HOMEBUILD", "save") === "need" && F("need", "sel", "Are you saving it for a real need soon, like a home or marriage, that you couldn't meet after paying khums on it?", { opts: YN }),
          inc && d.use === "lent" && d.cat !== "rentdep" && E.opt("KH-RECEIVABLE", "when") === "choice" && F("wage", "sel", "Is it salary you earned but haven't been paid yet?", { opts: YN }),
          inc && d.use === "lent" && ["received", "choice"].indexOf(E.opt("KH-RECEIVABLE", "when")) < 0 && F("collect", "sel", "Could you collect it now if you asked?", { opts: YN }),
          inc && cap === "hardship" && F("hard", "sel", "Would paying khums on it cause you real hardship?", { hint: "Only if it is no more than a year's living costs and you live off its profits.", opts: YN }),
          inc && (cap === "need" || cap === "profit") && F("hard", "sel", cap === "need" ? "Do you need this capital to keep living as people like you do?" : "Are the profits from it spent on your living costs?", { opts: [["yes", "Yes, all of it"], ["part", "Part of it"], ["no", "No"]] }),
          inc && (cap === "need" || cap === "profit") && d.hard === "part" && F("excess", "amt", cap === "need" ? "How much of it don't you need for that?" : "How much of it makes profit you don't need to live?"),
          inc && onSale && (d.use === "trade" || d.use === "invest") && F("cost", "amt", "Price you paid", { hint: "He counts a rise in value only once the thing is sold." }),
          pers && inc && d.used === "no" && E.opt("KH-UNUSED", "price") === "paid" && F("cost", "amt", "Price you paid"),
          inc && d.use === "work" && E.own && F("hard", "sel", "Would paying khums on it, even in instalments, make normal living impossible or extremely hard?", { opts: YN }),
          d.src === "oldcash" && E.own && d.use && d.use !== "save" && F("how", "sel", "How did you pay for it?", { opts: [["account", "Card, transfer, cheque or on credit"], ["cash", "I handed over that same cash"]] }),
          (settled && (d.use === "trade" && !onSale || E.opt("KH-GAIN-KEEP", "rise") === "yes" && (d.use === "invest" || d.use === "work"))) && F("cost", "amt", "Value when khums was last settled, or when you got it"),
          (settled && d.use === "trade" && E.opt("KH-GAIN-TRADE", "infl") === "out") && F("infl", "amt", "How much of the rise is only inflation?", { ph: "Optional" }),
          d.src === "oldcash" && d.use && d.use !== "save" && d.use !== "trade" && d.how === "account" && F("cost", "amt", "Price you paid"),
          d.src === "loan" && d.use && !exemptLoan && F("loan", "amt", "Full price or loan"), d.src === "loan" && d.use && !exemptLoan && F("repaid", "amt", "Repaid so far from income"),
          job === "none" && inc && F("date", "date", "Date you received the money"),
          ((inc && d.use && !(pers && d.used === "yes" && d.std === "ok")) || d.src === "oldinc" || d.src === "oldcash" || (d.src === "loan" && d.use && !exemptLoan)) && F("settled", "amt", "Part of this value khums was already settled on", { ph: "0.00 if none" })];
      }, save: function (d) {
        if (a && a.val) d.val = a.val;
        if (a && a.nw) d.nw = a.nw; else { if (!d.name && !d.cat) return "Give it a name."; if (d.value == null) return "Enter its value."; }
        if (!a && d.name && K().assets.some(function (x) { return x.name === d.name && x.cat === d.cat && x.value === d.value; })) return "This is already on your list.";
        upsert("assets", id, d);
      } });
    },
    debt: function (id) {
      var b = app.G().debts.find(function (x) { return x.id === id; }), c = K().debts[id] || {}; if (!b) return;
      openForm({ title: esc(b.name || t("Debt")), raw: true, d: { kind: c.kind, used: c.used, after: c.after }, fields: function (d) { return [
        F("kind", "sel", "What was this debt for?", { opts: [["year", "Living or business costs of this same khums year"], ["lasting", "A home, car or similar need I still use"], ["no", "Something else, or an earlier year's costs"]] }),
        d.kind === "year" && E.opt("KH-DEBT", "mode") === "after" && F("after", "sel", "Did you take the debt after you had made the profit?", { opts: YN }),
        d.kind === "lasting" && E.own && F("used", "amt", "Already set off against khums in earlier years", { ph: "0.00 if none" }),
        E.own && C.ok(["KH-DEBT"]) && note("The cost must have come up after you started working. Without a job, the income must already have been yours when the cost came up.")]; }, save: function (d) { K().debts[id] = d; } });
    },
    extra: function () { var y = span(), e = K().years[y.key] || {};
      openForm({ title: "Other deductions", d: { replaced: e.replaced, loss: e.loss }, fields: function () { return [F("replaced", "amt", "Settled money you spent on living costs this year", { hint: "Not for lasting things you still use, like furniture." }), F("loss", "amt", "Business capital lost this year", E.opt("KH-LOSS", "scope") === "all" ? {} : { hint: "Only in the same line of business as the profit." })]; },
        save: function (d) { var n = { notLiable: e.notLiable, replaced: d.replaced, loss: d.loss }; K().years[y.key] = JSON.parse(JSON.stringify(n)); } }); },
    notliable: function () { var y = span(), e = K().years[y.key] || {};
      openForm({ title: "Income that isn't liable", d: { notLiable: e.notLiable }, fields: function () { return [F("notLiable", "amt", "How much of the income in the Month tab is this kind?", { hint: E.own ? "Ordinary inheritance, mahr, a khul' payment, blood money, or money khums was already settled on." : "Only what your Marja's rulings leave out, such as ordinary inheritance, or money khums was already settled on." })]; },
        save: function (d) { K().years[y.key] = JSON.parse(JSON.stringify(Object.assign({}, e, { notLiable: d.notLiable }))); } }); },
    split: function (m) { if (!app.isKey(m)) return; var dd = S.months[m] || {}, all = E.plusN(dd.inc || 0, dd.oth || 0), y = span(), from = m === y.from.slice(0, 7) ? y.from : y.due;
      openForm({ title: t("Income in {0}", monthName(m)), d: { after: K().split[m] }, fields: function () { return [note(t("You logged {0} for this month.", amt(all))), F("after", "amt", t("How much came on or after {0}?", day(from)), { hint: "Enter 0 if it all came before." })]; },
        save: function (d) { if (d.after == null) return "Enter an amount, or 0."; if (d.after > all) return "That's more than the month's income."; K().split[m] = d.after; } }); },
    rate: function (id) { var r = id ? find("rates", id) : null;
      openForm({ title: r ? "Edit rate" : "Add a rate", d: Object.assign({ date: app.today() }, r), del: remover("rates", id), fields: function () { return [F("code", "text", "Currency code", { ph: "e.g. USD, AFN, IRR, IRT, EUR, GBP", max: 5 }), F("rate", "num", "1 of this currency equals how much of your main currency?", { ph: "e.g. 1.08" }), F("date", "date", "Date of the rate"), F("source", "text", "Where the rate came from", { ph: "e.g. my bank" })]; },
        save: function (d) { d.code = String(d.code || "").toUpperCase().replace(/[^A-Z]/g, ""); if (d.code.length < 3) return "Enter a currency code of three letters or more."; if (!(E.dec(d.rate) > 0n)) return "Enter the rate."; if (!d.date) return "Enter the date of the rate."; upsert("rates", id, d); } }); },
    past: function (id) { var p = id ? find("past", id) : null;
      openForm({ title: p ? "Edit earlier year" : "Add an earlier year", d: Object.assign({}, p), del: K().pay.some(function (x) { return x.pastId === id; }) ? null : remover("past", id), fields: function (d) { return [F("label", "text", "Which year or period?", { ph: "e.g. 2021, or 2015 to 2019", max: 60 }), F("sure", "sel", "Do you know how much khums you owe for it?", { opts: [["yes", "Yes, I know the amount"], ["no", "No, I'm not sure"]] }),
          d.sure === "yes" && F("amt", "amt", "Khums owed (the 20%, not the savings)"), d.sure === "no" && note("The app won't guess. Write down what you remember, then settle it with the office or a representative.", "warn"), F("note", "text", "What do you remember?", { ph: "Income, savings, things you bought, payments", max: 400 })]; },
        save: function (d) { if (!d.label) return "Say which year or period."; if (!d.sure) return "Say whether you know the amount."; if (d.sure === "yes" && !(d.amt > 0)) return "Enter the amount."; upsert("past", id, d); } }); },
    zakat: function (id) { var i = id ? find("zakat", id) : null;
      openForm({ title: i ? "Edit" : "Check something for zakat", d: Object.assign({}, i), del: K().pay.some(function (x) { return x.ref && x.ref === id; }) ? null : remover("zakat", id), fields: function (d) {
        var k = d.kind, crop = E.CROPS.indexOf(k) >= 0, coin = k === "gold" || k === "silver", an = k === "camel" || k === "cow" || k === "sheep", MON = E.opt("ZK-YEAR", "months") || 11, feeds = d.graze !== "fed" || E.opt("ZK-GRAZE", "fed") === "prec";
        var stock = E.num(assets(span()).filter(function (a) { return a.cat === "stock" && !a.cur; }).reduce(function (s, a) { return s + E.dec(a.value); }, 0n));
        return [F("kind", "sel", "What is it?", { raw: true, opts: Object.keys(KIND).map(function (x) { return [x, kind(x)]; }) }), k && F("name", "text", "Name", { ph: "Optional, e.g. North field" })].concat(
          crop ? [F("kg", "num", "Total harvest, dried weight in kg", { hint: "Before taking off any costs or seed." }), F("harvest", "date", "Harvest date"), F("water", "sel", "How was it watered?", { opts: [["natural", "Rain, river, canal or ground moisture"], ["pumped", "Pump, bucket or similar"], ["both", "People would say both"]] }), F("owned", "sel", "Was it yours when the crop became ready?", { opts: YN }), ["deduct", "after"].indexOf(E.opt("ZK-CROP-COST", "cost") || E.method("ZK-CROP-COST")) >= 0 && F("costs", "num", "Growing costs, as kg of this crop", { hint: "Seed, water, labour and so on, divided by the price of a kg." }), (E.own || E.opt("ZK-CROP-COST", "tax") === "yes") && F("tax", "num", "Kg taken by the government as tax in kind", { ph: "0 if none" }), F("price", "amt", "Price per kg", { ph: "Optional" })] :
          coin ? [F("coin", "sel", "Is it minted coins?", { opts: [["yes", "Yes, coins"], ["no", "No, jewellery, bars or other"]] }), d.coin === "yes" && F("money", "sel", "Do people use these coins as everyday money?", { opts: YN, hint: "Collector and investment coins usually aren't." }), d.coin === "yes" && d.money === "yes" && F("grams", "num", "Total weight in grams"), d.coin === "yes" && d.money === "yes" && F("worn", "sel", "Are they worn as ornaments?", { opts: YN }), d.coin === "yes" && d.money === "yes" && F("year", "sel", t("Did you hold at least the minimum for {0} full lunar months?", dig(MON)), { opts: YN }), d.coin === "yes" && d.money === "yes" && F("owner", "sel", "Were you adult, sane and free to use them all that time?", { opts: YN }), d.coin === "yes" && d.money === "yes" && F("price", "amt", "Price per gram", { ph: "Optional" })] :
          an ? [F("count", "num", "How many do you own?", { hint: "Your share only. Count animals kept in different places together." }), F("graze", "sel", "How do they feed?", { opts: [["wild", "Natural pasture all year"], ["rented", "Unplanted pasture I bought or rented"], ["fed", "Fodder or planted crops for part of the year"]] }), feeds && F("work", "sel", "Do they work?", { opts: [["no", "No"], ["light", "A little"], ["heavy", "A lot"]] }), feeds && F("year", "sel", t("Have you owned them for {0} full lunar months?", dig(MON)), { opts: YN }), feeds && F("owner", "sel", "Could you use them freely all year?", { opts: YN })] :
          k === "trade" && !E.own && (R.get("ZK-TRADE") || {}).cls !== "wajib" ? [note("Save it to see what your Marja says about trade goods.")] :
          k === "trade" ? [(R.get("ZK-TRADE") || {}).cls === "wajib" && note("Zakat on trade goods is an obligatory precaution, not a settled ruling."), F("value", "amt", "Today's value", { hint: stock > 0 ? t("Business stock on your assets list: {0}", amt(stock)) : "" }), F("cost", "amt", "What they cost you"), F("bought", "sel", "Did you buy them, or get them in an exchange?", { opts: YN }), F("intent", "sel", "Did you mean to sell them for profit all year?", { opts: YN }), F("year", "sel", "Have 12 full lunar months passed since you decided to trade in them?", { opts: YN }), F("held", "sel", "Could they be sold for at least their cost all year?", { opts: YN }), F("owner", "sel", "Were you adult, sane and free to use them all year?", { opts: YN }), F("gold", "amt", "Price of 1 gram of gold coin", { hint: M.guide("gold") }), F("silver", "amt", "Price of 1 gram of silver coin", { hint: M.guide("silver") })] : []);
      }, save: function (d) { if (!d.kind) return "Choose what it is."; d.rv = R.VERSION; d.m = C.id; if (i && i.cp) d.cp = i.cp; upsert("zakat", id, d); } }); },
    fitra: function () { var f = K().fitra, p = K().profile;
      openForm({ title: "Zakat al-Fitra", d: Object.assign({ people: p.deps }, f), fields: function (d) { var no = d.poor === "yes"; return [
        F("poor", "sel", "Can you cover a year's living costs for yourself and those you support?", { opts: [["no", "Yes, from savings or work"], ["yes", "No"]] }),
        !no && F("people", "num", "People you support, including yourself", { hint: "Everyone in your care at sunset before Eid, whatever their age." }), !no && F("guests", "num", "Overnight guests who arrive before sunset", { ph: "0", hint: "Not guests invited only for iftar." }), !no && F("late", "num", "Guests in your care who arrive after sunset", { ph: "0" }),
        !no && F("food", "sel", "A common staple food where you live", { opts: ["rice", "wheat", "flour", "bread", "barley", "dates", "raisins"].map(function (x) { return [x, x[0].toUpperCase() + x.slice(1)]; }) }), !no && F("price", "amt", "Price per kg in your town", { hint: "Use the price where you will set it aside." })]; },
        save: function (d) { if (!d.poor) return "Answer the first question."; K().fitra = d; } }); },
    pay: function (_, b) { var m = model(), k = K(), sv = app.roleCat("giving"), fy = function (d) { return d.for === "khums" || d.for === "past"; };
      var d0 = { for: (b && b.dataset.for) || "khums", ref: (b && b.dataset.ref) || "", date: app.today(), log: false, cat: sv || "" }, hit = function (d) { return M.payTargets(d.for, m).find(function (x) { return x.id === d.ref; }); };
      openForm({ title: "Record a payment", ok: "Record", d: d0, fields: function (d) { var kh = fy(d), to = M.payTargets(d.for, m), x = hit(d), duty = ["zakat", "kaf", "fid", "radd", "nadhr"].indexOf(d.for) >= 0, food = d.for === "kaf" || d.for === "fid"; return [
        F("for", "sel", "What was it for?", { opts: opts(FOR) }),
        d.for === "khums" && note(!m.snap && m.res.withheld ? t("For the khums year {0} to {1}.", day(m.y.from), day(m.y.to)) : m.y.loose ? t("For khums without a fixed year. Still to pay: {0}.", amt(m.left)) : t("For the khums year {0} to {1}. Still to pay: {2}.", day(m.y.from), day(m.y.to), amt(m.left))),
        d.for === "past" && F("pastId", "sel", "Which year?", { raw: true, opts: k.past.filter(function (p) { return p.sure === "yes"; }).map(function (p) { return [p.id, p.label]; }), hint: "Only years with a known amount are listed." }),
        duty && F("ref", "sel", "Which one?", { raw: true, opts: to.map(function (x) { return [x.id, x.label]; }), hint: to.length ? "" : "Nothing is due here. Add it in its own section first." }),
        x && x.r.hold && note("This one shouldn't be given away yet. See what is still needed in its section.", "warn"),
        x && !x.p.done && (x.p.unitsLeft || x.p.moneyLeft) && note(t("Still to do: {0}.", [x.p.unitsLeft ? M.unitLeft(x.r, x.p.unitsLeft) : "", x.p.moneyLeft ? amt(x.p.moneyLeft) : ""].filter(Boolean).join(t(", ")))),
        x && x.r.unit && F("n", "num", M.DONE[x.r.unit]),
        !(x && x.r.unit === "days") && F("amt", "amt", food ? "What it cost" : "Amount", x && (x.r.unit || x.r.money == null) ? { ph: "Optional" } : {}), F("date", "date", "Date"), kh && F("share", "sel", "Which half?", { opts: opts(SHARE) }), !(x && x.r.unit === "days") && F("to", "text", d.for === "sadaqa" ? "Given to" : "Paid to", { ph: d.for === "sadaqa" ? "Optional" : kh ? "e.g. the office, or a representative's name" : "Optional" }),
        (x || d.for === "fitra") && F("full", "chk", "This completes it"),
        food && x && x.r.unit !== "days" && C.ok(["KF-MONEY"]) && note("Count it only once the food or clothes have reached the people."),
        kh && F("auth", "sel", "Did you have permission from the office or a representative?", { opts: YN }),
        kh && d.share && d.share !== "sadat" && d.auth === "no" && C.id === J.SISTANI && note("The Imam's share needs permission. Speak to the office before counting this as paid.", "warn"),
        F("note", "text", "Note", { ph: "Optional", max: 200 }), F("log", "chk", "Also log it as an expense in the Month tab"), d.log && F("cat", "sel", "Expense category", { raw: true, opts: app.cats().map(function (c) { return [c, cat(c)]; }) }), note("Once recorded, a payment can be cancelled but not changed.")]; },
        save: function (d) { var x = hit(d), n = Math.floor(+d.n || 0);
          if (!d.for) return "Say what it was for."; if (["zakat", "kaf", "fid", "radd", "nadhr"].indexOf(d.for) >= 0 && !x && (d.for !== "zakat" || M.payTargets("zakat", m).length)) return "Choose which one.";
          if (x && x.r.hold) return "This one shouldn't be given away yet. See what is still needed in its section.";
          if (x && x.r.unit && !n && !d.full) return "Enter how many, or tick that it is complete."; if (!(d.amt > 0) && !(x && x.r.unit) && !d.full) return "Enter the amount."; if (d.log && !(d.amt > 0)) return "Enter the amount to log it as an expense.";
          if (!d.date) return "Enter the date."; if (d.date > app.today()) return "The date can't be in the future.";
          if (fy(d) && !d.share) return "Choose which half."; if (d.for === "past" && !d.pastId) return "Choose which year."; if (d.log && !d.cat) return "Choose an expense category.";
          var p = { id: app.gid(), at: new Date().toISOString(), for: d.for, amt: d.amt || 0, date: d.date };
          if (d.for !== "sadaqa") { p.marja = N.payMarja(d, x, m); p.rv = x && x.held ? x.held.rv : R.VERSION; if (x) p.of = { money: x.r.money, units: x.r.units }; } // whose rulings, which version, and what was owed at the time
          if (d.for === "khums") p.year = m.y.key; if (d.for === "fitra") p.year = fitraYear(d.date); if (x) { p.ref = x.id; if (x.r.unit) p.unit = x.r.unit; } if (n) p.n = n;
          ["pastId", "share", "to", "auth", "note", "full"].forEach(function (x) { if (d[x]) p[x] = d[x]; });
          if (d.log) p.log = app.logTx(d.cat, d.amt, d.date, FOR[d.for]); k.pay.push(p);
        } }); },
    void: function (id) { var p = find("pay", id); if (!p) return;
      openForm({ title: "Cancel this payment?", ok: "Cancel payment", d: {}, fields: function () { return [note(t(p.log ? "{0}, {1} on {2}. It stays in the history, marked as cancelled, and its expense is removed from the Month tab." : "{0}, {1} on {2}. It stays in the history, marked as cancelled.", esc(payFor(p)), amt(+p.amt), day(p.date))), F("note", "text", "Reason", { ph: "Optional", max: 200 })]; },
        save: function (d) { if (p.log) app.unlogTx(p.log); K().pay.push({ id: app.gid(), at: new Date().toISOString(), date: app.today(), voids: id, note: d.note || "" }); } }); },
    rule: function (id, b) { var who = b && b.dataset.m, r = (who ? C.of(who).R : R).get(id); if (r) openForm({ title: "Ruling", fields: function () { return [{ t: "html", html: '<div class="kzrule">' + ruleHtml(r) + "</div>" }]; } }); },
    snapview: function (id) { var s = find("snaps", id); if (!s) return;
      openForm({ title: "Saved calculation", fields: function () { return [{ t: "html", html: '<table class="kztab"><tbody>' + [["Marja al-Taqlid", N.name(s.marja || J.SISTANI)], ["Year", E.okDate(s.from) ? range(s) : t("No fixed year")], ["Saved", day(String(s.at).slice(0, 10))], ["Income", amt(s.income)], ["Living costs", amt(s.living)], ["Deductions", amt(s.deducted)], ["Amount khums is due on", amt(s.base)], [s.partial ? "Khums, not complete" : "Khums", amt(s.khums)], ["Status", t((STATUS[s.status] || STATUS.conditional)[0])]].map(function (r) { return "<tr><td>" + t(r[0]) + "</td><td>" + esc(r[1]) + "</td></tr>"; }).join("") + "</tbody></table>" + (s.items || []).map(function (i) { return '<div class="kzrow"><span class="t">' + esc(i.name) + '</span><span class="v num">' + amt(i.base) + '</span><span class="w">' + esc(t(i.why)) + '</span><span class="b">' + rules(i.rules, s.marja || J.SISTANI) + "</span></div>"; }).join("") + (s.refs && s.refs.length ? details("srefs", "Rulings as they were when saved", s.refs.map(function (r) { return '<div class="kzrule"><b>' + esc(J.TOPICS[r.id] ? titleOf(J.TOPICS[r.id]) : r.id) + '</b><div class="small">' + t("Version {0}.", ltr(esc(String(r.v).slice(0, 10)))) + " " + esc(r.no) + ' · <a href="' + esc(r.url) + '" target="_blank" rel="noopener" style="color:inherit">' + t("Read the official text") + "</a></div></div>"; }).join("")) : "") }]; } }); }
  };

  /* ---------- the other obligations: ui-duties.js ---------- */
  // The figures for today's khums year, whichever year is on screen.
  function now0(m) { if (m.y.now) return m; var s = yearShift; yearShift = 0; var r = model(); yearShift = s; return r; }
  function setNetWorth(name, v, y) { var mo = nwMonth(y.to.slice(0, 7)), e = mo && app.G().nw[mo].a.find(function (x) { return x.n === name; }); if (!e) return false; e.v = v; app.save("goals"); return true; }
  var M = window.HK_KZ_DUTIES({ app: app, fa: fa, lang: lang, rtl: rtl, titleOf: titleOf, nameOf: nameOf, wordsOf: wordsOf, t: t, th: th, amt: amt, dig: dig, ltr: ltr, day: day, K: K, F: F, note: note, btn: btn, tile: tile, sec: sec, pill: pill, rules: rules, idA: idA, YN: YN, opts: opts, STATUS: STATUS, fml: fml, details: details, isOpen: function (k) { return open.has(k); }, monthName: monthName, fitraYear: fitraYear,
    find: find, upsert: upsert, remover: remover, openForm: openForm, save: save, render: render, done: function (x) { done(x); }, C: C, J: J, name: function (i) { return N.name(i); }, chip: function (i) { return N.chip(i); }, savedBy: function (i, k) { return N.savedBy(i, k); }, bar: function (i) { return N.bar(i); }, bare: function () { return N.bare(); }, suffix: function (i) { return N.suffix(i); }, span: function () { return span(); }, assets: assets, setNetWorth: setNetWorth, zname: function (i) { return kind(i.kind) + (i.name ? " · " + i.name : ""); } });
  var N = window.HK_KZ_MARJA({ app: app, C: C, J: J, M: M, t: t, th: th, dig: dig, day: day, fa: fa, lang: lang, rtl: rtl, titleOf: titleOf, nameOf: nameOf, wordsOf: wordsOf, K: K, F: F, note: note, btn: btn, sec: sec, pill: pill, rules: rules, idA: idA, YN: YN, details: details, ruleHtml: ruleHtml, find: find, openForm: openForm, closeForm: closeForm, save: save, render: render, done: function (x) { done(x); }, keep: keep });
  Object.assign(FORMS, M.FORMS, N.FORMS);
  // Before the Marja changes: save the khums of every year that has payments but no saved figure, and this year's fitra if it was paid.
  function keep(who) {
    var k = K(), y0 = year(), old = yearShift, td = fitraYear(app.today()), by = {};
    k.pay.forEach(function (p) { if (p.for === "khums" && E.paid(k.pay, function (x) { return x.id === p.id; }) > 0) by[p.year] = 1; });
    k.snaps.forEach(function (s) { delete by[s.key]; });
    Object.keys(by).forEach(function (key) { for (var n = 0; n <= (y0 ? y0.n - yearShift : 0); n++) { yearShift = -n; var m = model(); if (m.y.key === key) { if (!m.res.withheld && m.p.job) k.snaps.push(snapshot(m, true)); break; } } });
    yearShift = old;
    if ((!k.ffz[td] || k.ffz[td].off) && E.paid(k.pay, function (p) { return p.for === "fitra" && p.year === td; }) > 0) { var f = E.fitra(k.fitra); if (f.due) k.ffz[td] = { m: who, rv: R.VERSION, at: new Date().toISOString(), r: f, inp: JSON.parse(JSON.stringify(k.fitra)), prev: k.ffz[td] }; }
  }
  // Everything needed to read a figure later: whose rulings, which version, the answers, the result and the sources.
  function snapshot(m, auto) {
    var r = m.res, y = m.y, copy = function (x) { return JSON.parse(JSON.stringify(x)); }, used = r.rules.concat.apply(r.rules, (r.deductions || []).concat(r.items || []).map(function (d) { return d.rules; })).filter(function (x, n, a) { return a.indexOf(x) === n; }), Q = C.of(C.id, C.refs).R;
    var s = { id: app.gid(), at: new Date().toISOString(), key: y.key, from: y.loose ? "" : y.from, to: y.loose ? "" : y.to, due: y.loose ? "" : y.due, method: r.method, income: m.flow.income, living: m.flow.l, deducted: r.deducted || 0, base: r.base, khums: r.khums, imam: r.imam, sadat: r.sadat, partial: r.partial, gaps: r.gaps, status: r.status, formula: r.formula, marja: C.id, rulesVersion: R.VERSION, rules: r.rules.concat.apply(r.rules, (r.deductions || []).map(function (d) { return d.rules; })),
      rates: copy(K().rates), items: (r.items || []).map(function (i) { return { name: i.name, value: i.value, state: i.state, base: i.base, status: i.status, why: i.why, rules: i.rules }; }),
      input: copy({ assets: m.assets, debts: m.debts, extra: m.extra, job: m.p.job || "", start: m.p.start || "", cal: m.p.cal || "" }), refs: used.map(function (i) { var x = Q.get(i); return { id: i, no: x.no, url: x.url, v: x.at || x.checked, by: x.marja && x.marja !== C.id ? x.marja : undefined }; }) };
    if (auto) s.auto = true; return copy(s);
  }

  /* ---------- actions ---------- */
  function done(msg) { save(); render(); if (msg) app.toast(t(msg)); }
  var ACT = {
    nav: function (_, b) { var t = $(b.dataset.to); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); },
    yprev: function () { yearShift--; render(); }, ynext: function () { yearShift = Math.min(0, yearShift + 1); render(); },
    print: function () { app.doPrint("khums"); },
    remind: function () { var y = year(); if (!y) return; app.T().tasks.push({ id: "kz-" + y.due, title: HK.plain(HK.t("Khums date: work out and pay khums")), due: y.due, repeat: "", prio: "h", amt: 0, cat: "", log: false, note: "From Khums & Zakat", done: false, doneAt: "" }); app.save("todo"); render(); app.toast(t("Added to your To-Do list")); },
    nwadd: function () { var m = nwMonth(span().to.slice(0, 7)); if (!m) return; app.G().nw[m].a.forEach(function (x) { if (x.n && x.v > 0 && !K().assets.some(function (a) { return a.nw === x.n; })) K().assets.push({ id: app.gid(), nw: x.n }); }); done("Added. Answer the questions for each one."); },
    snap: function () { var m = model(); if (m.res.withheld) return; K().snaps.push(snapshot(m)); done("Calculation saved"); },
    fitraagain: function () { var z = K().ffz[fitraYear(app.today())]; if (!z) return; z.off = new Date().toISOString(); done("Worked out again. The earlier figure is kept."); },
    csv: async function () { var m = model(), msg = $("kzcsvmsg"), q = function (v) { v = String(v == null ? "" : v).replace(/[\u2066\u2069]/g, ""); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
      var all = [[t("Khums & Zakat report"), m.y.from, m.y.to]].concat(N.csvHead(), reportRows(m), [[], ["Asset", "Value", "Result", "Amount that counts", "Status", "Reason", "Rulings", "Sources"].map(one)], m.full.items.map(function (i) { return [i.name, i.value, t(STATE[i.state][0]), i.base, t(STATUS[i.status][0]), t(i.why), i.rules.join(" "), i.rules.map(function (x) { return R.get(x).url; }).join(" ")]; }),
        [[], ["Payment", "Date", "Amount", "Paid to", "Cancelled", "Marja al-Taqlid"].map(one)], K().pay.filter(function (p) { return !p.voids; }).map(function (p) { return [payFor(p), p.date, p.amt, p.to || "", K().pay.some(function (x) { return x.voids === p.id; }) ? t("Yes") : "", p.for === "sadaqa" ? "" : N.name(p.marja || J.SISTANI)]; }),
        [[], ["Saved calculation", "Year", "Khums", "Status", "Marja al-Taqlid", "Rulings version", "Rulings", "Sources"].map(one)], K().snaps.map(function (s) { return [String(s.at).slice(0, 10), s.from ? s.from + " – " + s.to : "", s.khums, t((STATUS[s.status] || STATUS.conditional)[0]), N.name(s.marja || J.SISTANI), s.rulesVersion || "", (s.rules || []).join(" "), (s.refs || []).map(function (r) { return r.url; }).filter(function (u, n, a) { return a.indexOf(u) === n; }).join(" ")]; }), M.csvRows());
      try { var d = await window.claude.use("downloads"); await d.save({ filename: "Khums and Zakat " + m.y.to + ".csv", data: new Blob(["\ufeff" + all.map(function (r) { return r.map(q).join(","); }).join("\r\n")], { type: "text/csv" }) }); msg.textContent = t("Saved. Open the file in Excel."); } catch (e) { msg.textContent = t("Couldn't save the file."); } }
  };
  Object.assign(ACT, M.ACT, N.ACT);
  $("v-khums").addEventListener("click", function (e) { var b = e.target.closest("[data-act]"); if (!b) return; var a = b.dataset.act; if (ACT[a]) ACT[a](b.dataset.id, b); else if (FORMS[a]) FORMS[a](b.dataset.id, b); });
  $("v-khums").addEventListener("input", function (e) { if (e.target.id === "kzrq") N.find(e.target.value); });
  $("v-khums").addEventListener("change", function (e) { var c = e.target.dataset.cat; if (c == null) return; K().cats[c] = e.target.value; save(); setTimeout(render, 0); });
  $("v-khums").addEventListener("toggle", function (e) { var k = e.target.dataset && e.target.dataset.k; if (k) { if (e.target.open) open.add(k); else open.delete(k); } }, true);
  var dlg = $("kzdlg"), fm = $("kzform");
  fm.addEventListener("input", function (e) { var el = e.target, k = el.dataset.k; if (!form || !k) return;
    if (el.type === "checkbox") { if (el.dataset.o) { form.d[k] = Object.assign({}, form.d[k]); if (el.checked) form.d[k][el.dataset.o] = 1; else delete form.d[k][el.dataset.o]; } else { form.d[k] = el.checked; drawForm(); } }
    else { form.d[k] = el.value; if (el.tagName === "SELECT") drawForm(); else if (form.live) form.live(form.d); } });
  dlg.addEventListener("click", function (e) { if (!form) return; if (e.target === dlg) return closeForm(); var r = e.target.closest("[data-act]"); if (r) { var a = r.dataset.act; return ACT[a] ? ACT[a](r.dataset.id, r) : FORMS[a] && FORMS[a](r.dataset.id, r); } var b = e.target.closest("[data-f]"); if (!b) return;
    if (b.dataset.f === "close") return closeForm(); if (b.dataset.f === "back") return backForm(); if (!form.sure) { form.sure = true; b.textContent = t("Really delete?"); return; } form.del(); closeForm(); done(); });
  fm.addEventListener("submit", function (e) { e.preventDefault(); if (!form || !form.save) return; var r = readForm(), err = r.bad || form.save(r.d); if (err) { $("kzerr").textContent = t(err); return; } var say = form.said; closeForm(); done(say); });
  addEventListener("keydown", function (e) { if (e.key === "Escape" && form) { e.stopImmediatePropagation(); closeForm(); } }, true);
  $("kprint").onclick = ACT.print;

  // A category renamed in the app keeps its setting here.
  function renameCat(from, to) { var c = K().cats; if (!(from in c)) return; c[to] = c[from]; delete c[from]; save(); }
  return { t: t, render: render, renameCat: renameCat, data: K, clean: clean, empty: empty, basis: function () { return N.line(); },  setSync: function (ok) { if (syncOk !== ok) { syncOk = ok; return true; } return false; } };
};
