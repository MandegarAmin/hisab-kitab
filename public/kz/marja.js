// Khums & Zakat: whose rulings are in force. The one place that knows the selected Marja al-Taqlid.
//
//   directory      who can be chosen (marja-data.js, plus what an administrator added)
//   rule packs     one for each Marja: only his own published rulings. A pack never borrows from another.
//   coverage       how much of each module a pack supports
//   context(doc)   what the page uses: E (engine), D (duties) and R (rulings) always belong to the selected Marja
//
// Ayatollah al-Sistani's pack is rules.js, Ayatollah Sobhani's is in marja-data.js and everyone else's in packs.js. An
// administrator can add, correct or withdraw single rulings in the admin page (table marja_rulings) without changing code.
// A ruling can be calculated with when it has a source, names a calculation method this app has (`method`) and carries
// every number that method needs (NEEDS). What a scholar does differently is in `opts`: see opt() in engine.js.
// A ruling that isn't in the pack is never filled in from someone else: only the case that needs it stops.
(function (root, make) {
  if (typeof module === "object" && module.exports) module.exports = make(require("./rules.js"), require("./engine.js"), require("./duties.js"), require("./marja-data.js"), require("./packs.js"));
  else root.KZ_MARJA = make(root.KZ_RULES, root.KZ_ENGINE, root.KZ_DUTIES, root.KZ_MARJA_DATA, root.KZ_PACKS);
})(typeof self !== "undefined" ? self : this, function (BASE, ENGINE, DUTIES, DATA, PACKS) {
  var SISTANI = "sistani", RULES = DATA.RULES.concat(PACKS.RULES), BUILT = "2027-01-01"; // the day the built-in rulings were read

  /* ---------- topics: the same id means the same question in every pack ---------- */
  var TOPICS = {}; BASE.LIST.forEach(function (r) { TOPICS[r.id] = { id: r.id, subject: r.subject, en: r.en, fa: r.fa }; });
  // Al-Sistani's rulings treat these two under KF-OATH and KF-COVENANT. Others may not, so they need their own ruling.
  TOPICS["KF-VOW"] = { id: "KF-VOW", subject: "kaf", en: "Kaffarah for breaking a vow", fa: "کفارهٔ شکستن نذر" };
  TOPICS["KF-ITIKAF"] = { id: "KF-ITIKAF", subject: "kaf", en: "Kaffarah for ending an obligatory i'tikaf by intercourse", fa: "کفارهٔ باطل کردن اعتکاف واجب با جماع" };

  // core: the topics a module needs before it counts as fully supported. all / any: what it needs to calculate at all (any: one of these topics, or one of these sets).
  var MODULES = [
    { id: "khums", name: "Khums", core: ["KH-YEAR-JOB", "KH-YEAR-NOJOB", "KH-INCIDENTAL", "KH-INCOME", "KH-EXEMPT", "KH-INHERIT", "KH-LIVING", "KH-EXCESS", "KH-UNUSED", "KH-HOMEBUILD", "KH-MIXED", "KH-CAPITAL", "KH-TOOLS", "KH-GAIN-TRADE", "KH-GAIN-KEEP", "KH-RECEIVABLE", "KH-DEBT", "KH-DEBT-ASSET", "KH-LOSS", "KH-PAST", "KH-SPLIT", "KH-SADAT"], all: ["KH-INCOME", "KH-LIVING"] },
    { id: "zakat", name: "Zakat", core: ["ZK-ITEMS", "ZK-YEAR", "ZK-OWNER", "ZK-CROP-NISAB", "ZK-CROP-RATE", "ZK-CROP-COST", "ZK-GOLD", "ZK-SILVER", "ZK-COIN", "ZK-CAMEL", "ZK-COW", "ZK-SHEEP", "ZK-GRAZE"], any: [["ZK-CROP-NISAB", "ZK-CROP-RATE"], ["ZK-COIN", "ZK-GOLD", "ZK-YEAR", "ZK-OWNER"], ["ZK-COIN", "ZK-SILVER", "ZK-YEAR", "ZK-OWNER"], ["ZK-CAMEL", "ZK-GRAZE", "ZK-YEAR", "ZK-OWNER"], ["ZK-COW", "ZK-GRAZE", "ZK-YEAR", "ZK-OWNER"], ["ZK-SHEEP", "ZK-GRAZE", "ZK-YEAR", "ZK-OWNER"]] },
    { id: "fitra", name: "Zakat al-Fitra", core: ["FT-WHO", "FT-FOOD", "FT-GUEST", "FT-TIME", "FT-SAYYID"], all: ["FT-FOOD"] },
    { id: "kaf", name: "Kaffarah", core: ["KF-FAST", "KF-RAMADAN", "KF-LATEQADA", "KF-COVENANT", "KF-OATH", "KF-UNABLE", "KF-FOOD", "KF-MONEY", "KF-WHO"], any: ["KF-RAMADAN", "KF-LATEQADA", "KF-COVENANT", "KF-OATH", "KF-VOW"] },
    { id: "fid", name: "Fidya", core: ["FD-ILLNESS", "FD-OTHER", "FD-DELAY", "FD-OLD", "FD-PREG", "FD-NURSE", "FD-FOOD"], all: ["FD-FOOD"], any: ["FD-ILLNESS", "FD-OTHER", "FD-DELAY", "FD-OLD", "FD-THIRST", "FD-PREG", "FD-NURSE"] },
    { id: "radd", name: "Radd al-Mazalim", core: ["RM-WHAT", "RM-ABSENT", "RM-UNKNOWN", "RM-MIXED", "RM-WHO"], all: ["RM-WHAT"] },
    { id: "nadhr", name: "Vows and oaths", core: ["ND-FORM", "ND-PERSON", "ND-ABLE", "ND-MERIT", "ND-FULFIL", "ND-OATH", "ND-OATHCOND", "ND-COVENANT"], any: ["ND-FULFIL", "ND-OATH", "ND-COVENANT"] },
    { id: "sadaqa", name: "Recommended charity", core: ["SQ-GOOD", "SQ-WHO"], record: true } // a record of gifts: nothing to calculate
  ];
  var COVER = { full: "Available", part: "Partially available", research: "Additional rulings being researched", none: "Source information unavailable" };

  /* ---------- the numbers a ruling may set ---------- */
  var int = function (v) { return /^\d{1,9}$/.test(String(v)) && +v > 0; }, pos = function (v) { return /^\d{1,7}(\.\d{1,6})?$/.test(String(v)) && +v > 0; }, frac = function (v) { return pos(v) && +v < 1; }, flag = function (v) { return +v === 1 || +v === 0; };
  var PARAMS = { "khums.part": int, "radd.part": int, "crops.min": pos, "crops.natural": frac, "crops.pumped": frac, "crops.both": frac, "metal.gold.first": int, "metal.gold.step": int, "metal.silver.first": int, "metal.silver.step": int, zakatPart: int, fitraKg: pos, mudd: pos };
  var KAF = { ramadan: "KF-RAMADAN", qada: "KF-LATEQADA", vow: "KF-VOW", oath: "KF-OATH", covenant: "KF-COVENANT", itikaf: "KF-ITIKAF", disavow: "KF-DISAVOW" };
  Object.keys(KAF).forEach(function (k) { ["feed", "clothe", "fast", "then"].forEach(function (x) { PARAMS["kaf." + k + "." + x] = int; }); PARAMS["kaf." + k + ".free"] = flag; });
  // What a topic must carry before it can be calculated with. Each number has one owner, so it always travels with its ruling.
  var NEEDS = { "KH-INCOME": ["khums.part"], "RM-MIXED": ["radd.part"], "ZK-CROP-NISAB": ["crops.min"], "ZK-CROP-RATE": ["crops.natural", "crops.pumped", "crops.both"], "ZK-GOLD": ["metal.gold.first", "metal.gold.step"], "ZK-SILVER": ["metal.silver.first", "metal.silver.step"], "ZK-COIN": ["zakatPart"],
    "FT-FOOD": ["fitraKg"], "KF-FOOD": ["mudd"], "FD-FOOD": ["mudd"], "KF-RAMADAN": ["kaf.ramadan.feed"], "KF-LATEQADA": ["kaf.qada.feed"], "KF-VOW": ["kaf.vow.feed"], "KF-OATH": ["kaf.oath.feed"], "KF-COVENANT": ["kaf.covenant.feed"], "KF-ITIKAF": ["kaf.itikaf.feed"], "KF-DISAVOW": ["kaf.disavow.feed"] };
  // std = the steps described in docs/khums-zakat.md, with what is different for him in `opts`. A new method needs code and tests.
  var METHODS = { std: "Same steps as the calculator", deduct: "Growing costs are taken off the harvest first" };
  function methodOk(rule, m) { return m === "std" ? true : m === "deduct" && rule === "ZK-CROP-COST"; }
  // Which numbers a ruling on this topic may set (the kaffarah ones go with their own kind).
  function paramsFor(rule) { var l = (NEEDS[rule] || []).slice(); Object.keys(KAF).forEach(function (k) { if (KAF[k] === rule) Object.keys(PARAMS).forEach(function (p) { if (p.indexOf("kaf." + k + ".") === 0 && l.indexOf(p) < 0) l.push(p); }); }); return l; }
  // What is wrong with a ruling, or "" when nothing is. Used before publishing, and again when it is loaded.
  function checkRule(x) {
    if (!x || !TOPICS[x.rule]) return "Unknown topic.";
    if (x.marja === SISTANI && (x.rule === "KF-VOW" || x.rule === "KF-ITIKAF")) return "For Ayatollah al-Sistani this is part of the kaffarah for oaths or covenants.";
    if (!BASE.CLASSES[x.cls]) return "Choose whether it is a ruling, an obligatory precaution or a recommendation.";
    if (!String(x.plain || "").trim()) return "Write the summary.";
    if (!/^https:\/\/[^\s"'<>]+$/.test(x.url || "")) return "Give the https address of the official page.";
    if (!String(x.no || "").trim()) return "Give the ruling number or the place in the source.";
    var p = x.params || {}, can = paramsFor(x.rule), k; if (typeof p !== "object" || Array.isArray(p)) return "The numbers aren't valid.";
    for (k in p) { if (can.indexOf(k) < 0) return "“" + k + "” isn't a number this topic can set."; if (!PARAMS[k](p[k])) return "“" + k + "” isn't valid."; }
    if (x.method) { if (!methodOk(x.rule, x.method)) return "This calculation method doesn't fit this topic."; var miss = (NEEDS[x.rule] || []).filter(function (n) { return p[n] == null && !(n === "mudd" && x.opts && x.opts.meal); }); if (miss.length) return "To calculate with it, these numbers are needed: " + miss.join(", ") + "."; }
    return "";
  }

  /* ---------- what came from the database ---------- */
  var remote = { maraji: [], rulings: [] }, rev = 0, memo = {};
  var str = function (v, n) { return typeof v === "string" ? v.slice(0, n || 400) : ""; }, list = function (v) { return (Array.isArray(v) ? v : []).filter(function (x) { return typeof x === "string"; }).map(function (x) { return x.slice(0, 1000); }); }, web = function (v) { return /^https:\/\/[^\s"'<>]+$/.test(v || "") ? v : ""; };
  function fromRow(x) { return { marja: str(x.marja, 40), rule: str(x.rule, 40), version: +x.version || 1, state: str(x.state, 20), at: str(x.published_at, 40), no: str(x.ruling_no, 120), url: web(x.url), ed: [str(x.source_title, 300), str(x.source_title_fa, 300) || str(x.source_title, 300)], lang: str(x.lang, 12), checked: str(x.verified_on, 10), cls: str(x.cls, 20), plain: str(x.summary_en, 4000), plainFa: str(x.summary_fa, 4000), plainAr: str(x.summary_ar, 4000), cond: list(x.conditions), exc: list(x.exceptions), prec: str(x.precaution, 2000), condFa: list(x.conditions_fa), excFa: list(x.exceptions_fa), precFa: str(x.precaution_fa, 2000), params: x.params && typeof x.params === "object" ? x.params : {}, method: str(x.method, 20), note: str(x.change_note, 500), human: !!x.reviewed_at, kind: "added", opts: {} }; }
  // Rows from the tables `maraji` and `marja_rulings`. Anything malformed is dropped, never guessed.
  function setRemote(o) {
    remote = { maraji: (o && o.maraji || []).filter(function (m) { return m && /^[a-z0-9-]{2,40}$/.test(m.id) && m.name_en; }),
      rulings: (o && o.rulings || []).map(fromRow).filter(function (x) { return x.state === "disabled" ? !!TOPICS[x.rule] : x.state === "published" && !checkRule(x); }) };
    rev++; memo = {};
  }

  /* ---------- directory ---------- */
  function dir() {
    return memo.dir || (memo.dir = (function () {
      var by = {}; DATA.DIR.forEach(function (m) { by[m.id] = m; });
      remote.maraji.forEach(function (r) { var b = by[r.id] || {};
        by[r.id] = { id: r.id, status: ["living", "deceased", "unverified"].indexOf(r.status) >= 0 ? r.status : "unverified", short: [str(r.short_en, 80) || str(r.name_en, 80), str(r.short_fa, 80) || str(r.name_fa, 80) || str(r.name_en, 80)], en: str(r.name_en, 200), fa: str(r.name_fa, 200) || str(r.name_en, 200), ar: str(r.name_ar, 200), alt: list(r.alt_names), site: web(r.site), office: str(r.office, 400), bio: [str(r.bio_en, 2000), str(r.bio_fa, 2000)], died: str(r.died_on, 10), src: web(r.source_url) ? [[str(r.source_title, 200) || r.source_url, r.source_url]] : b.src || [], checked: str(r.verified_on, 10) || b.checked || "", off: r.available === false }; });
      return Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return a.short[0].replace(/^al-/, "").localeCompare(b.short[0].replace(/^al-/, "")); }); // by name only: no order of rank
    })());
  }
  function find(id) { return dir().find(function (m) { return m.id === id; }) || null; }
  function canChoose(m) { return !!m && !m.off; } // a setting of the app, not a judgement on whom one may follow
  // Arabic and Persian letters, accents and the article are made alike, so spellings find each other.
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f\u064b-\u065f\u0670\u200c]/g, "").replace(/[يى]/g, "ی").replace(/ك/g, "ک").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/[ۀ]/g, "ه").replace(/['’‘`-]/g, " ").replace(/\s+/g, " ").trim(); }
  function hit(words, text) { text = norm(text); return words.every(function (w) { return text.indexOf(w) >= 0; }); }
  function search(q) { var w = norm(q).split(" ").filter(Boolean); return dir().filter(function (m) { return !m.off && hit(w, [m.en, m.fa, m.ar].concat(m.alt, m.short).join(" ")); }); }

  /* ---------- rule packs ---------- */
  function record(x) { // the same shape as an entry in rules.js
    var c = TOPICS[x.rule];
    return { id: x.rule, marja: x.marja, subject: c.subject, ed: "", edt: x.ed, no: x.no, url: x.url, cls: x.cls, fa: c.fa, en: c.en, plain: x.plain, fx: { plain: x.plainFa || x.plain, cond: (x.condFa || []).length ? x.condFa : x.cond || [], exc: (x.excFa || []).length ? x.excFa : x.exc || [], prec: x.precFa || x.prec || "", rec: "" }, ar: x.plainAr || "",
      cond: x.cond || [], exc: x.exc || [], prec: x.prec || "", rec: "", calc: "", checked: x.checked, review: x.human ? "human" : "source", kind: x.kind || "", opts: x.opts || {}, version: x.version || 0, at: x.at || "", params: x.params || {}, method: x.method || "", lang: x.lang || "", note: x.note || "" };
  }
  function setParam(P, D, k, v) {
    var a = k.split(".");
    if (a[0] === "crops" && a[1] !== "min") P.crops.rates[a[1]] = [String(v), String(Math.round(v * 1e6) / 1e4) + "%"];
    else if (a[0] === "crops") { if (P.crops.min !== +v) P.crops.near = +v; P.crops.min = +v; }
    else if (a[0] === "metal") P.metal[a[1]][a[2]] = +v;
    else if (a[0] === "kaf") D.kaf[a[1]][a[2]] = a[2] === "free" ? !!+v : +v;
    else if (a.length === 2) P[a[0]] = { part: +v };
    else P[k] = k === "mudd" ? String(v) : +v;
  }
  // The numbers of one topic as another pack has them, so that a ruling followed on one point brings its own.
  function numbers(R, t) {
    var o = {}; paramsFor(t).forEach(function (k) { var a = k.split("."), P = R.PARAMS, v = a[0] === "crops" ? (a[1] === "min" ? P.crops.min : P.crops.rates[a[1]][0]) : a[0] === "metal" ? P.metal[a[1]][a[2]] : a[0] === "kaf" ? (R.DUTIES.kaf[a[1]] || {})[a[2]] : a[0] === "radd" ? (P.radd || P.khums).part : a.length === 2 ? P[a[0]].part : P[k]; if (v != null && v !== false) o[k] = v === true ? 1 : v; });
    return o;
  }
  var copy = function (o) { return JSON.parse(JSON.stringify(o)); };
  // refs: {topic: another Marja's id}, the points the person follows someone else on.
  function pack(id, refs) {
    refs = refs || {}; var key = [id || "-", JSON.stringify(refs)].join("|"); if (memo[key]) return memo[key];
    var me = find(id), own = id === SISTANI, rows = remote.rulings.filter(function (x) { return x.marja === id; }), off = {}, by = {}, via = {};
    if (own) BASE.LIST.forEach(function (r) { by[r.id] = r; }); else RULES.forEach(function (x) { if (x.marja === id) by[x.rule] = record(x); });
    rows.forEach(function (x) { if (x.state === "disabled") { off[x.rule] = 1; delete by[x.rule]; } });
    rows.forEach(function (x) { if (x.state === "published") { delete off[x.rule]; 
      // "std" on a built-in ruling keeps what is particular to this scholar. To change that, the code has to change.
      var was = RULES.find(function (b) { return b.marja === id && b.rule === x.rule; });
      by[x.rule] = Object.assign(record(x), own ? { calc: BASE.get(x.rule).calc } : { opts: Object.assign({}, was && was.opts, x.rule === "ZK-CROP-COST" && x.method ? { cost: x.method === "deduct" ? "deduct" : was && was.opts.cost !== "deduct" && was.opts.cost || "none" } : {}) }); } });
    Object.keys(refs).forEach(function (t) { var o = refs[t] !== id && pack(refs[t]).get(t); if (o && by[t] && by[t].cls === "wajib" && pack(refs[t]).permits(t)) { by[t] = Object.assign({}, o, { marja: refs[t], params: numbers(pack(refs[t]), t), method: pack(refs[t]).method(t) }); via[t] = refs[t]; } });
    // Numbers start empty. Any result that would need a missing one is withheld by the engine, because its ruling isn't permitted.
    var P = own ? copy(BASE.PARAMS) : { khums: { part: 1 }, radd: { part: 1 }, crops: { min: 0, near: 0, rates: { natural: ["0", "0%"], pumped: ["0", "0%"], both: ["0", "0%"] } }, metal: { gold: { first: 1, step: 1 }, silver: { first: 1, step: 1 } }, zakatPart: 1, fitraKg: 0, mudd: "0" };
    var D = own ? copy(BASE.DUTIES) : { kaf: { grave: { consult: true, rules: ["KF-GRAVE"] } } };
    if (!own) Object.keys(KAF).forEach(function (k) { D.kaf[k] = { rest: "ask", rules: [KAF[k]].concat(({ ramadan: ["KF-FAST"], vow: ["ND-FULFIL"], oath: ["ND-OATH"], covenant: ["ND-COVENANT"] }[k] || []).filter(function (t) { return by[t]; })) }; });
    Object.keys(by).forEach(function (t) { var r = by[t]; if (r.params && r.method) Object.keys(r.params).forEach(function (k) { setParam(P, D, k, r.params[k]); if (own) { if (/^kaf\.oath\./.test(k)) setParam(P, D, k.replace("oath", "vow"), r.params[k]); if (/^kaf\.covenant\./.test(k)) setParam(P, D, k.replace("covenant", "itikaf"), r.params[k]); } }); });
    if (!own && by["ZK-CROP-NISAB"] && by["ZK-CROP-NISAB"].opts.near) P.crops.near = by["ZK-CROP-NISAB"].opts.near; // another figure given in his name
    if (!own) ["gold", "silver"].forEach(function (k) { P.metal[k].label = P.metal[k].first / 1000 + " g"; });
    var LIST = Object.keys(TOPICS).filter(function (t) { return by[t]; }).map(function (t) { return by[t]; });
    var method = function (t) { var r = by[t]; return !r ? "" : r.method != null ? r.method : "std"; };
    var HISTORY = LIST.filter(function (r) { return r.at; }).map(function (r) { return { v: r.at, ids: [r.id], kind: r.version > 1 ? "ruling" : "new", text: r.version > 1 ? "Updated: {0}" : "Added: {0}", topic: r.id }; }).concat(own ? BASE.HISTORY : []).sort(function (a, b) { return b.v.localeCompare(a.v); });
    Object.keys(off).forEach(function (t) { var x = rows.find(function (r) { return r.rule === t; }); HISTORY.unshift({ v: x.at || "9", ids: [t], kind: "ruling", text: "Withdrawn: {0}", topic: t }); });
    var R = Object.assign({}, BASE, { marja: id || "", info: me, LIST: LIST, PARAMS: P, DUTIES: D, OPEN: own ? BASE.OPEN : [], BASIS: own ? BASE.BASIS : {}, HISTORY: HISTORY, VERSION: [HISTORY.length ? HISTORY[0].v : "", !own && LIST.length ? BUILT : ""].sort()[1], refs: via, kafVow: own ? "" : "KF-VOW",
      get: function (t) { return by[t] || null; }, permits: function (t) { return !!by[t] && methodOk(t, method(t)); }, method: method, own: own,
      opt: function (t, k) { var r = by[t]; return r && r.opts ? r.opts[k] : undefined; },
      // soft: nothing was found on this topic for him (not withdrawn). The engine decides whether the case can do without it.
      soft: function (t) { return !!id && !own && !by[t] && !off[t]; },
      changes: function (s, l) { return BASE.changes(s, l || HISTORY); }, affected: function (s, i, l) { return BASE.affected(s, i, l || HISTORY); }, history: function (i, l) { return BASE.history(i, l || HISTORY); } });
    return (memo[key] = R);
  }
  var engines = new WeakMap(); // made again whenever the pack is, so a changed ruling never leaves an old engine behind
  function tools(R) { if (!engines.has(R)) { var E = ENGINE.make(R); engines.set(R, { R: R, E: E, D: DUTIES.make(E, R) }); } return engines.get(R); }
  function of(id, refs) { return tools(pack(id, refs)); }
  function none(id) { return PACKS.NONE[id] || null; } // what was looked for and couldn't be read: [English, Persian]

  /* ---------- coverage ---------- */
  function canCalc(R, m) { return !m.record && (!m.all || m.all.every(R.permits)) && (!m.any || m.any.some(function (t) { return [].concat(t).every(R.permits); })); }
  function coverage(id) {
    var R = pack(id);
    var mods = MODULES.map(function (m) {
      var has = m.core.filter(function (t) { return R.get(t); }), open = has.filter(function (t) { var o = R.get(t).opts || {}; return Object.keys(o).some(function (k) { return o[k] === "?"; }); }), any = R.LIST.some(function (r) { return inModule(m, r.id); }), calc = canCalc(R, m);
      // Never "available" while an essential ruling is missing.
      var st = has.length === m.core.length && !open.length && (m.record || (calc && m.core.every(R.permits))) ? "full" : calc ? "part" : any ? "research" : "none";
      return { id: m.id, name: m.name, need: m.core.length, has: has.length, gaps: m.core.filter(function (t) { return !R.get(t); }), open: open, calc: calc, record: !!m.record, status: st };
    });
    var all = function (s) { return mods.every(function (m) { return m.status === s; }); }, any = function (s) { return mods.some(function (m) { return m.status === s; }); };
    return { modules: mods, status: all("full") ? "full" : any("full") || any("part") ? "part" : any("research") ? "research" : "none", calc: mods.some(function (m) { return m.calc; }), rulings: R.LIST.length };
  }
  var PREFIX = { khums: "KH", zakat: "ZK", fitra: "FT", kaf: "KF", fid: "FD", radd: "RM", nadhr: "ND", sadaqa: "SQ" };
  function inModule(m, t) { return t.indexOf(PREFIX[m.id] + "-") === 0; }
  function moduleOk(R, id) { var m = MODULES.find(function (x) { return x.id === id; }); return !!m && canCalc(R, m); }

  /* ---------- finding and comparing rulings ---------- */
  // Strictly one Marja: every result belongs to `id`.
  function searchRulings(id, q, o) {
    var w = norm(q).split(" ").filter(Boolean); if (!w.length || !find(id)) return [];
    return pack(id).LIST.filter(function (r) { return hit(w, [r.id, r.en, r.fa, r.plain, r.prec, (r.fx || {}).plain || "", o && o.text ? o.text(r) : "", r.no].join(" ")); });
  }
  // One topic, for everyone we have something from. Education only: nothing here changes what is followed.
  function compare(topic) { return dir().filter(canChoose).map(function (m) { var r = pack(m.id).get(topic); return { marja: m, r: r, state: r ? "sourced" : "none" }; }); }

  /* ---------- the selected Marja ---------- */
  // doc() returns the stored khums document: {marja: {id, at, before}, refer: [{id, rule, to, from, at, off}]}
  function context(doc) {
    var as = null; // a calculation made for another Marja, see C.as
    function chosen() { var x = (doc() || {}).marja || {}; return x.id && find(x.id) ? x.id : ""; }
    function id() { return as != null ? as : chosen(); }
    function refs() { var i = id(), o = {}; ((doc() || {}).refer || []).forEach(function (r) { if (!r.off && r.from === i && TOPICS[r.rule]) o[r.rule] = r.to; }); return o; }
    function cur() { return of(id(), refs()); }
    function face(part, sample) { var o = {}; Object.keys(sample).forEach(function (k) { Object.defineProperty(o, k, { enumerable: true, get: function () { return cur()[part][k]; } }); }); return o; }
    var first = of("");
    var C = { E: face("E", first.E), D: face("D", first.D), R: face("R", first.R), of: of,
      as: function (who, fn) { var old = as; as = who; try { return fn(); } finally { as = old; } }, // runs fn with who's rulings
      module: function (m) { return moduleOk(cur().R, m); }, ok: function (ids) { var R = cur().R; return ids.every(R.permits); } };
    Object.defineProperty(C, "id", { get: id }); Object.defineProperty(C, "me", { get: function () { return find(id()); } }); Object.defineProperty(C, "refs", { get: refs });
    Object.defineProperty(C, "unsure", { get: function () { return !!((doc() || {}).marja || {}).unsure; } });
    return C;
  }
  // What the app already has for a Marja, in the shape of a row of marja_rulings: where an administrator starts when correcting one.
  // FA and AR are fa.js and ar.js, which hold the other languages of al-Sistani's summaries.
  function builtin(id, FA, AR) {
    if (id !== SISTANI) return RULES.filter(function (x) { return x.marja === id; }).map(function (x) { return { marja: id, rule: x.rule, cls: x.cls, ruling_no: x.no, source_title: x.ed[0], source_title_fa: x.ed[1], url: x.url, lang: x.lang, summary_en: x.plain, summary_fa: x.plainFa, params: x.params, method: x.method, open_question: "", verified_on: x.checked }; });
    return BASE.LIST.map(function (r) { var f = FA.RULES[r.id], e = BASE.EDITIONS[r.ed]; return { marja: id, rule: r.id, cls: r.cls, ruling_no: r.no, source_title: e.en, source_title_fa: e.fa || e.en, url: r.url, lang: r.ed === "E" ? "en" : "fa", summary_en: r.plain + (r.rec ? " Recommended precaution: " + r.rec : ""), summary_fa: f.plain + (f.rec ? " احتیاط مستحب: " + f.rec : ""), summary_ar: AR[r.id][1], conditions: r.cond, exceptions: r.exc, precaution: r.prec, conditions_fa: f.cond, exceptions_fa: f.exc, precaution_fa: f.prec, params: numbers(BASE, r.id), method: "std", open_question: BASE.OPEN.filter(function (q) { return q.rule === r.id; }).map(function (q) { return q.text; }).join(" "), verified_on: r.checked }; });
  }
  return { SISTANI: SISTANI, builtin: builtin, TOPICS: TOPICS, MODULES: MODULES, COVER: COVER, METHODS: METHODS, NEEDS: NEEDS, PARAMS: PARAMS, RULES: RULES, none: none, paramsFor: paramsFor, checkRule: checkRule, setRemote: setRemote, dir: dir, find: find, canChoose: canChoose, search: search, pack: pack, of: of, coverage: coverage, searchRulings: searchRulings, compare: compare, context: context, norm: norm };
});
