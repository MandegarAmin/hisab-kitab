// Khums & Zakat: the calculation engine. Pure functions: no page code, no storage, no network.
// Input in, result out. Every result names the rulings used (ids from rules.js), its formula and a status:
//   confirmed    what you entered meets the conditions of the ruling
//   conditional  depends on facts the app can't check, on a precaution, or on missing details
//   consult      needs the religious authority or an authorised representative
//   unverified   no ruling of the selected Marja was found for this case: no amount is given (`withheld`). Only that case stops.
// Where scholars differ, opt(topic, key) says which position the selected Marja takes. Without one, the steps are al-Sistani's.
// The engine is made once for each Marja: make(pack) in marja.js. On its own it uses rules.js, which is Ayatollah al-Sistani's.
// Money uses whole-number decimals (BigInt, 8 places), never floating point.
(function (root, make) {
  if (typeof module === "object" && module.exports) module.exports = make(require("./rules.js"));
  else root.KZ_ENGINE = make(root.KZ_RULES);
})(typeof self !== "undefined" ? self : this, function make(RULES) {
  var PARAMS = RULES.PARAMS, FIFTH = BigInt(PARAMS.khums.part), FORTIETH = BigInt(PARAMS.zakatPart), PART = PARAMS.khums.part === 5 ? "20%" : "1/" + PARAMS.khums.part; // every number a ruling sets comes from rules.js
  /* ---------- exact decimals ---------- */
  var ONE = 100000000n;
  function dec(x) {
    if (typeof x === "bigint") return x;
    var s = String(x == null ? "" : x).trim().replace(/,/g, "");
    if (/e/i.test(s)) { var f = Number(s); s = isFinite(f) ? f.toFixed(8) : ""; }
    var m = /^(-)?(\d*)(?:\.(\d*))?$/.exec(s);
    if (!m || (!m[2] && !m[3])) return 0n;
    var v = BigInt(m[2] || "0") * ONE + BigInt(((m[3] || "") + "00000000").slice(0, 8));
    return m[1] ? -v : v;
  }
  function divR(a, b) { // divide, round half away from zero
    var neg = (a < 0n) !== (b < 0n); if (a < 0n) a = -a; if (b < 0n) b = -b;
    var q = (a * 2n + b) / (b * 2n); return neg ? -q : q;
  }
  function mul(a, b) { return divR(a * b, ONE); }
  function div(a, b) { return divR(a * ONE, b); }
  var CENT = ONE / 100n;
  function cents(a) { return divR(a, CENT) * CENT; }
  function num(a) { return Number(divR(a, CENT)) / 100; }
  function max0(a) { return a > 0n ? a : 0n; }
  function min(a, b) { return a < b ? a : b; }
  function sum(l) { return l.reduce(function (a, b) { return a + b; }, 0n); }

  /* ---------- dates: khums year in a Gregorian, solar Hijri or lunar Hijri calendar ---------- */
  var DAY = 864e5, FMT = {};
  function ok(s) { return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + "T00:00:00Z")) && iso(ts(s)) === s; }
  function ts(s) { return Date.parse(s + "T00:00:00Z"); }
  function iso(t) { return new Date(t).toISOString().slice(0, 10); }
  function addDays(s, n) { return iso(ts(s) + n * DAY); }
  function parts(s, cal) {
    if (cal !== "persian" && cal !== "islamic") return { y: +s.slice(0, 4), m: +s.slice(5, 7), d: +s.slice(8, 10) };
    var name = cal === "persian" ? "persian" : "islamic-umalqura";
    var f = FMT[name] || (FMT[name] = new Intl.DateTimeFormat("en-u-ca-" + name + "-nu-latn", { timeZone: "UTC", day: "numeric", month: "numeric", year: "numeric" }));
    var o = {}; f.formatToParts(new Date(ts(s))).forEach(function (p) { o[p.type] = parseInt(p.value, 10); });
    return { y: o.year || o.relatedYear, m: o.month, d: o.day };
  }
  // The same calendar day n years later. If that month is shorter, its last day.
  function anniversary(start, cal, n) {
    if (!n) return start;
    var p = parts(start, cal), len = cal === "islamic" ? 354.367 : 365.2425, t = addDays(start, Math.round(len * n) - 5), last = null;
    for (var i = 0; i < 12; i++) {
      var s = addDays(t, i), q = parts(s, cal);
      if (q.m === p.m && q.y === p.y + n) { last = s; if (q.d === p.d) return s; }
    }
    return last || addDays(start, Math.round(len * n));
  }
  // Which khums year holds `day`. from = first day, to = last day, due = the khums date (first day of the next year).
  function yearOf(start, cal, day) {
    if (!ok(start) || !ok(day)) return null;
    var len = cal === "islamic" ? 354.367 : 365.2425, n = Math.max(0, Math.floor((ts(day) - ts(start)) / DAY / len) - 1);
    while (anniversary(start, cal, n + 1) <= day) n++;
    return yearNo(start, cal, n);
  }
  function yearNo(start, cal, n) {
    var from = anniversary(start, cal, n), due = anniversary(start, cal, n + 1);
    return { n: n, from: from, to: addDays(due, -1), due: due };
  }

  /* ---------- currency ---------- */
  // rates: [{code, rate, date, source}] where 1 unit of code = rate units of the main currency
  function converter(rates) {
    return function (amount, code) {
      var a = dec(amount); if (!code) return a;
      var r = (rates || []).filter(function (x) { return x.code === code && dec(x.rate) > 0n; })
        .sort(function (p, q) { return String(q.date || "").localeCompare(String(p.date || "")); })[0];
      return r ? mul(a, dec(r.rate)) : null;
    };
  }

  /* ---------- only the selected Marja's own rulings ---------- */
  // A result stands only if every ruling behind it is in his pack. Otherwise the amount is withheld:
  // another scholar's ruling is never used in its place. `uses` adds rulings whose numbers were used but not shown.
  var UNVERIFIED = "We could not locate a sufficiently documented ruling for this particular situation.", NOMARJA = "Choose your Marja al-Taqlid first. Nothing is worked out until then.";
  var OWN = !RULES.marja || RULES.own !== false; // al-Sistani's pack, which the steps below were first written for
  function opt(t, k) { return RULES.opt ? RULES.opt(t, k) : undefined; }
  function soft(t) { return !!RULES.soft && RULES.soft(t); }
  // When nothing was found on a side topic, the general ruling it is a case of covers it. null: a detail the result can do without.
  var GENERAL = { "KH-UNUSED": "KH-INCOME", "KH-BANK": "KH-INCOME", "KH-SHARES": "KH-UNUSED", "KH-EXCESS": "KH-LIVING", "KH-TOOLS": "KH-CAPITAL", "KH-CAPITAL": "KH-INCOME", "KH-GAIN-KEEP": "KH-INCOME", "KH-PAST-DOUBT": null, "KH-INFLATION": null, "KH-SPLIT": null,
    "ZK-SHEEP-AGE": null, "ZK-WORKING": null, "FT-GUEST": null, "FT-TIME": null, "FT-WHO": null, "KF-FAST": null, "KF-MONEY": null, "KF-WHO": null, "KF-CLOTHES": null, "KF-UNABLE": null, "FD-ONCE": null };
  function cite(ids) { var o = []; (ids || []).forEach(function (i) { while (i && soft(i) && GENERAL[i] !== undefined) i = GENERAL[i]; if (i && o.indexOf(i) < 0) o.push(i); }); return o; }
  function missing(ids) { return RULES.permits ? cite(ids).filter(function (i) { return !RULES.permits(i); }) : []; }
  // r.gap: topics on which he was found to say something, but not for this case.
  function guard(r, zero, uses) {
    if (!OWN) r.rules = cite(r.rules);
    var used = cite((r.rules || []).concat(uses || [])), miss = missing(used).concat(r.gap || []), refs = RULES.refs || {}, via = used.filter(function (i) { return refs[i]; });
    if (miss.length) return Object.assign(r, zero, { withheld: true, missing: miss, status: "unverified", why: RULES.marja ? UNVERIFIED : NOMARJA, needs: [], formula: "", rules: r.rules.filter(function (i) { return miss.indexOf(i) < 0 || (r.gap || []).indexOf(i) >= 0; }) });
    if (!OWN && r.status === "confirmed" && used.some(function (i) { return (RULES.get(i) || {}).cls === "wajib"; })) r.status = "conditional";
    if (via.length) { r.via = via.map(function (i) { return { id: i, to: refs[i] }; }); if (r.status === "confirmed") r.status = "conditional"; r.why += " One point here uses another jurist's ruling, as you chose."; }
    return r;
  }
  function method(id) { return RULES.method ? RULES.method(id) : "std"; }

  /* ---------- khums: one item ---------- */
  // state: liable | prior (from unsettled earlier years) | exempt | later | clarify
  function assessAsset(a, o) {
    var r = assess(a, o);
    // A value that is only the person's own estimate never gives a confirmed figure.
    if (a.val && a.val.q === "est" && r.status === "confirmed" && r.state === "liable") { r.status = "conditional"; r.why += " The value is your own estimate, not a market price."; }
    return guard(r, { state: "unverified", base: 0, _b: 0n });
  }
  function assess(a, o) {
    o = o || {};
    var conv = o.conv || converter([]), v = conv(a.value, a.cur), need = [], rules = [];
    function out(state, base, status, why, formula) {
      return { id: a.id, name: a.name || "", value: v == null ? null : num(v), state: state, base: num(base || 0n), _b: cents(base || 0n), status: status, why: why, formula: formula || "", rules: rules, needs: need };
    }
    function gap(t, why) { rules.push(t); return Object.assign(out("clarify", 0n, "unverified", why || ""), { gap: [t] }); }
    function clarify(q, why) { need.push(q); return out("clarify", 0n, "conditional", why || "Not counted yet, because a detail is missing."); }
    if (v == null) return clarify("Add an exchange rate for " + a.cur + ".", "Not counted: there is no exchange rate for " + a.cur + ".");
    if (v < 0n) v = 0n;

    // Already settled, or never liable. Only a rise in value can matter, and only if held for trade.
    function settled(why, status) {
      if (a.use === "trade") {
        rules.push("KH-GAIN-TRADE", "KH-INFLATION");
        if (opt("KH-GAIN-TRADE", "when") === "sale") return out("exempt", 0n, "conditional", why + " A rise in value only counts once it is sold. Add the gain to your income of that year.");
        if (a.cost === "" || a.cost == null) return clarify("Enter its value when it was last settled (or when you got it).", "Held for trade, so a rise in value may be liable.");
        var c = conv(a.cost, a.cur), g = max0(v - c);
        if (!g) return out("exempt", 0n, status || "confirmed", why + " It hasn't risen in value.");
        if (OWN) return out("liable", g, "conditional", "The original value is settled, but it is held for trade, so the rise in value counts. Any part that is only inflation is an obligatory precaution.", num(v) + " − " + num(c));
        var inf = opt("KH-GAIN-TRADE", "infl") === "out" ? min(g, max0(conv(a.infl || 0, a.cur) || 0n)) : 0n;
        return out(g > inf ? "liable" : "exempt", g - inf, "conditional", "The original value is settled, but it is held for trade, so the rise in value counts." + (opt("KH-GAIN-TRADE", "infl") === "out" ? " The part that is only inflation isn't counted." : ""), num(v) + " − " + num(c) + (inf > 0n ? " − " + num(inf) : ""));
      }
      // For some, a rise in the value of anything that isn't a living cost is liable, also when it isn't held for trade.
      if (opt("KH-GAIN-KEEP", "rise") === "yes" && ["invest", "work"].indexOf(a.use) >= 0) {
        rules.push("KH-GAIN-KEEP"); if (!(dec(a.cost) > 0n)) return clarify("Enter its value when it was last settled (or when you got it).", "It isn't a living cost, so a rise in value is liable.");
        var k0 = conv(a.cost, a.cur), kg = max0(v - k0);
        return kg ? out("liable", kg, "conditional", "The original value isn't liable, but the rise in value is, because it isn't a living cost.", num(v) + " − " + num(k0)) : out("exempt", 0n, status || "confirmed", why + " It hasn't risen in value.");
      }
      // For some, only what was bought with settled money, and as a precaution.
      if (opt("KH-GAIN-KEEP", "rise") === "paid" && a.src === "paid" && ["invest", "work"].indexOf(a.use) >= 0) {
        if (!(dec(a.cost) > 0n)) return clarify("Enter its value when it was last settled (or when you got it).", "It isn't a living cost, so a rise in value is liable.");
        var p0 = conv(a.cost, a.cur), pg = max0(v - p0);
        return pg ? out("liable", pg, "conditional", "Khums is settled on the original value. The rise in value counts, by obligatory precaution.", num(v) + " − " + num(p0)) : out("exempt", 0n, status || "confirmed", why + " It hasn't risen in value.");
      }
      if (a.use !== "personal" && a.use !== "save") rules.push("KH-GAIN-KEEP");
      return out("exempt", 0n, status || "confirmed", why);
    }
    function partPaid(base) { return max0(base - max0(conv(a.settled || 0, a.cur) || 0n)); }
    function minus(base) { var p = max0(conv(a.settled || 0, a.cur) || 0n); return num(base) + (p > 0n ? " − " + num(p) + " already settled" : ""); }

    function income(status, wajib) {
      function owe(base, st, why) {
        if (o.job === "none") { // each amount has its own year
          rules.push("KH-YEAR-NOJOB");
          if (!ok(a.date)) return clarify("Enter the date you received this money.", "Without a job, each amount has its own year, so the date matters.");
          var due = anniversary(opt("KH-YEAR-NOJOB", "nojob") === "one" && ok(o.first) ? o.first : a.date, o.cal, 1); // some count one year for everything, from the first of it
          if (o.asOf && o.asOf < due) { var x = out("later", 0n, "conditional", "Its own khums year ends on " + due + ". What is left then is liable."); x.due = due; return x; }
        }
        var b = partPaid(base);
        return out(b > 0n ? "liable" : "exempt", b, wajib && st === "confirmed" ? "conditional" : st, b > 0n ? why + (wajib ? " This is an obligatory precaution." : "") : "Khums is already settled on the full value.", minus(base));
      }
      // Working capital. Scholars differ on what a person needs to earn a living.
      function capital(t, why) {
        var cap = opt(t, "cap") || opt("KH-CAPITAL", "cap"); rules.push(t, "KH-CAPITAL");
        if (!cap) return owe(v, "conditional", "No separate ruling on working capital was found, so it counts as money left from the year's income. Ask his office if you need it to earn your living.");
        if (cap === "all") return owe(v, status, why);
        if (cap === "hardship") {
          if (!a.hard) return clarify("Would paying khums on it cause you real hardship?");
          return a.hard === "yes" ? out("exempt", 0n, "conditional", "You live off this capital and paying khums on it would cause real hardship, so it isn't required.") : owe(v, "conditional", why);
        }
        if (!a.hard) return clarify(cap === "need" ? "Do you need this capital to keep living as people like you do?" : "Are the profits from it spent on your living costs?");
        if (a.hard === "yes") return out("exempt", 0n, "conditional", cap === "need" ? "Capital you can't live at your normal standing without isn't liable." : "Capital isn't liable as far as its profits are spent on living costs.");
        if (a.hard === "part") { if (!(dec(a.excess) > 0n)) return clarify("Enter the part of it that counts."); return owe(min(v, conv(a.excess, a.cur)), "conditional", "Only the part you don't need to live counts."); }
        return owe(v, status, why);
      }
      // What it is worth for khums: today's value, or for those who count a rise only on sale, no more than was paid.
      function worth() { if (opt("KH-GAIN-TRADE", "when") !== "sale") return v; rules.push("KH-GAIN-TRADE"); if (!(dec(a.cost) > 0n)) return null; return min(v, conv(a.cost, a.cur)); }
      switch (a.use) {
        case "personal":
          rules.push("KH-LIVING");
          if (a.used === "yes") {
            if (a.std === "over") {
              rules.push("KH-EXCESS");
              if (!(dec(a.excess) > 0n)) return clarify("Enter how much of the cost is above your normal standard.");
              return owe(conv(a.excess, a.cur), "conditional", "Only the part above your normal standard of living counts, as an obligatory precaution.");
            }
            if (a.std !== "ok") return clarify("Is it in line with your normal standard of living?");
            return out("exempt", 0n, status, "You needed it, used it during the year, and it fits your normal standard of living.");
          }
          if (a.used === "ready") { rules.push("KH-SETASIDE"); return out("exempt", 0n, "conditional", "Kept ready but unused. Exempt only if people like you normally get it in advance, or getting it later would be extremely hard."); }
          if (a.used === "no") { rules.push("KH-UNUSED");
            if (opt("KH-UNUSED", "price") === "paid") { if (!(dec(a.cost) > 0n)) return clarify("Enter the price you paid."); return owe(conv(a.cost, a.cur), status, "It wasn't used during the year, so it counts at the price you paid."); }
            return owe(v, status, "It wasn't used during the year, so it counts at today's value."); }
          return clarify("Did you need it and use it during this khums year?");
        case "save":
          if (opt("KH-HOMEBUILD", "save") === "need" && a.src !== "gift" && a.cat !== "crypto") {
            if (!a.need) return clarify("Are you saving it for a real need soon that you couldn't meet after paying khums on it?");
            if (a.need === "yes") { rules.push("KH-HOMEBUILD"); return out("exempt", 0n, "conditional", "Savings for a real need in the near future aren't liable, if paying khums on them would put that need out of reach."); }
          }
          if (a.cat === "crypto") status = "conditional";
          rules.push(a.cat === "deposit" ? "KH-BANK" : "KH-INCOME");
          return owe(v, status, a.cat === "crypto" ? "Unspent income counts. We found no ruling specific to cryptocurrency, so confirm this with the office." : "Money left from this year's income counts.");
        case "trade": rules.push("KH-UNUSED");
          if (OWN) { rules.push("KH-CAPITAL"); return owe(v, status, "Stock bought from this year's income counts at today's value."); }
          var tv = worth(); if (tv == null) return clarify("Enter the price you paid."); if (tv < v) { v = tv; return capital("KH-CAPITAL", "Stock bought from this year's income counts at what you paid. The rise in value counts once it is sold."); }
          return capital("KH-CAPITAL", "Stock bought from this year's income counts at today's value.");
        case "work":
          if (!OWN) return capital("KH-TOOLS", "Business capital and tools bought from this year's income count.");
          rules.push("KH-TOOLS", "KH-CAPITAL");
          if (a.hard === "yes") { need.push("Ask the office whether the exception for minimum capital applies to you."); return out("clarify", 0n, "consult", "Business capital is normally liable. There is an exception for the minimum you need to live if paying, even in instalments, would make life extremely hard."); }
          return owe(v, status, "Business capital and tools bought from this year's income count.");
        case "invest": rules.push(a.cat === "shares" || a.cat === "fund" ? "KH-SHARES" : "KH-UNUSED");
          if (!OWN) { var iv = worth(); if (iv == null) return clarify("Enter the price you paid."); if (iv < v) return owe(iv, a.cat === "crypto" ? "conditional" : status, "Bought from this year's income and not a living cost, so what you paid counts. The rise in value counts once it is sold."); }
          return owe(v, a.cat === "crypto" ? "conditional" : status, a.cat === "crypto" ? "Bought from this year's income and not a living cost. We found no ruling specific to cryptocurrency, so confirm this with the office." : "Bought from this year's income and not a living cost, so it counts at today's value.");
        case "mixed":
          rules.push("KH-MIXED");
          if (opt("KH-MIXED", "mix") === "share") {
            var pct = dec(a.part); if (a.part == null || a.part === "" || pct < 0n || pct > 100n * ONE) return clarify("Enter how much of its use is for work, in percent.");
            return owe(div(mul(v, pct), 100n * ONE), "conditional", "Only the share you use for work counts. The share for personal use that suits your standing doesn't.");
          }
          if (opt("KH-MIXED", "mix") === "kind") { // a personal thing used at work is a living cost, a work tool is capital, and what can't be settled is paid on
            if (a.mix === "living") return out("exempt", 0n, "conditional", "It serves you personally and suits your standing, so it is a living cost even if you use it at work.");
            if (a.mix === "tool" || a.mix === "little") { rules.push("KH-TOOLS"); return owe(v, "conditional", "It serves the work, so it counts like business capital."); }
            if (a.mix === "unsure") { rules.push("KH-LIVING"); return owe(v, "conditional", "It can't be settled whether it is a living cost, so khums is paid on it."); }
            return clarify("Would people see it mainly as a personal item or a work tool?");
          }
          if (a.mix === "living") return out("exempt", 0n, status, "Personal use is real enough that people would call it a living cost.");
          if (a.mix === "little") return owe(v, status, "Personal use is minimal, so all of it counts.");
          if (a.mix === "tool") {
            if (!(dec(a.normal) > 0n)) return clarify("Enter the price of a normal one for personal use.");
            var nv = conv(a.normal, a.cur), r = owe(max0(v - nv), status, "Only the difference from a normal personal one counts.");
            if (r.formula) r.formula = num(v) + " − " + num(nv) + (dec(a.settled) > 0n ? " − " + num(conv(a.settled, a.cur)) + " already settled" : ""); return r;
          }
          return clarify("Would people see it mainly as a personal item or a work tool?");
        case "build":
          rules.push("KH-HOMEBUILD");
          if (opt("KH-HOMEBUILD", "home") === "no") return owe(v, status, "A home that isn't lived in yet counts each year for what you have built so far.");
          if (a.only === "yes") return out("exempt", 0n, "conditional", "Exempt only if building bit by bit is your only way to own a home and is normal for people in your position.");
          if (a.only === "no") return owe(v, status, "Building bit by bit isn't your only way, so what you have built so far counts.");
          return clarify("Is building bit by bit the only way you could own a home, and normal for people like you?");
        case "lent":
          if (a.cat === "rentdep") { rules.push("KH-DEPOSIT");
            if (opt("KH-DEPOSIT", "dep") === "all") return owe(v, "conditional", "A rent deposit counts, even if you couldn't rent the home without it. It can be paid in instalments if paying at once isn't possible.");
            if (opt("KH-DEPOSIT", "dep") === "need") { if (!a.need) return clarify("Is this deposit the only way you can rent your home?"); if (a.need === "yes") return out("exempt", 0n, "conditional", "A rent deposit isn't liable while you couldn't rent a home without it."); } }
          rules.push("KH-RECEIVABLE"); if (opt("KH-RECEIVABLE", "when") === "received") return out("later", 0n, "conditional", "Money owed to you counts when you receive it, not before.");
          if (opt("KH-RECEIVABLE", "when") === "choice") {
            if (!a.wage) return clarify("Is it salary you earned but haven't been paid yet?");
            if (a.wage === "yes") return owe(v, "conditional", "Unpaid salary counts as income of the year you earned it.");
            return out("later", 0n, "conditional", "You can pay khums on money owed to you now, or as soon as it is paid back.");
          }
          if (a.collect === "yes") return owe(v, status, "Income owed to you that you can collect on request counts.");
          if (a.collect === "no") return out("later", 0n, "conditional", "You can't collect it yet. Pay khums when it arrives, as income of the past year, or pay now on its present value.");
          return clarify("Could you collect it now if you asked?");
      }
      return clarify("What do you use it for?");
    }

    switch (a.src) {
      case "income": return income("confirmed");
      case "gift": if (OWN ? o.job !== "none" : true) rules.push("KH-INCIDENTAL");
        var gift = opt("KH-INCIDENTAL", "gift"), gw = !OWN && (RULES.get("KH-INCIDENTAL") || {}).cls === "wajib";
        if (gift === "no") return settled("A gift isn't liable.");
        if (gift === "standing") return settled("A gift isn't liable unless it is more than suits your standing.", "conditional");
        if (gift === "notable") { if (!a.big) return clarify("Is it a valuable gift?"); if (a.big === "no") return settled("A small gift isn't liable.", "conditional"); }
        return income(gw ? "conditional" : "confirmed", gw);
      case "exempt": rules.push("KH-EXEMPT");
        if (!OWN) { // mahr, khul' payments and blood money are separate questions for other scholars
          if (!a.ex) return clarify("Is it mahr, a khul' payment or blood money?");
          var ex = opt("KH-EXEMPT", a.ex), EXN = { mahr: "Mahr", khul: "A khul' payment", blood: "Blood money" }[a.ex];
          if (ex === "no") return settled(EXN + " isn't liable.");
          if (ex === "yes") return income("confirmed");
          if (ex === "over") { if (!a.std) return clarify("Is it more than suits your standing?"); if (a.std === "ok") return settled(EXN + " isn't liable as far as it suits your standing.", "conditional"); if (!(dec(a.excess) > 0n)) return clarify("Enter how much of it is above your normal standing."); v = min(v, conv(a.excess, a.cur)); a = Object.assign({}, a, { use: "save", need: "no" }); return income("conditional"); }
          if (ex === "sunna") { // liable above the Prophet's mahr, as an obligatory precaution
            if (!a.std) return clarify("Is it more than mahr al-sunna (500 dirhams of silver)?");
            if (a.std === "ok") return settled("Mahr isn't liable up to mahr al-sunna.", "conditional");
            if (!(dec(a.excess) > 0n)) return clarify("Enter how much of it is above mahr al-sunna.");
            v = min(v, conv(a.excess, a.cur)); a = Object.assign({}, a, { use: "save", cat: "", need: "no" }); return income("conditional", true);
          }
          return gap("KH-EXEMPT");
        }
        return settled("Mahr, a khul' payment or blood money is not liable.");
      case "paid": rules.push("KH-GAIN-KEEP"); return settled("Khums is already settled on this.");
      case "inherit":
        rules.push("KH-INHERIT");
        if (a.owed === "yes") { need.push("Ask the office about the khums the deceased owed."); return out("clarify", 0n, "consult", "The person who died owed khums. You may have to pay it first, unless one of the exceptions applies."); }
        if (a.heir === "close") return settled("Inherited from a parent or child, so it is not liable.");
        if (a.heir === "expected") return settled("Ordinary inheritance that you could expect is not liable.", "conditional");
        if (a.heir === "unexpected") { var far = opt("KH-INHERIT", "far"); if (far === "no") return settled("Inheritance isn't liable, whoever it comes from."); if (far === "?") return gap("KH-INHERIT"); return income("conditional", far !== "yes"); }
        return clarify("Who did you inherit it from?");
      case "oldneed": rules.push("KH-PAST"); if (opt("KH-PAST", "need") === "settle") { need.push("Settle this with the office."); return out("clarify", 0n, "consult", "His ruling is to settle things you needed and used with a qualified jurist, because khums wasn't paid in those years."); } return out("exempt", 0n, "conditional", "Needed, bought and used in the same year you earned the money, so it is exempt.");
      case "oldinc": rules.push("KH-PAST"); var b1 = partPaid(v); return out(b1 > 0n ? "prior" : "exempt", b1, "conditional", "Bought from an earlier year's income and not a need, so it counts at today's price.", minus(v));
      case "oldcash":
        rules.push("KH-PAST");
        var money = a.use === "save", byAcc = a.how === "account" && a.use !== "trade";
        if (money) rules.push("KH-INCOME");
        if (!money && !OWN) return gap("KH-PAST");
        if (!money && !a.how) return clarify("How did you pay for it?");
        if (!money && byAcc && !(dec(a.cost) > 0n)) return clarify("Enter the price you paid.");
        var b0 = !money && byAcc ? conv(a.cost, a.cur) : v, b2 = partPaid(b0);
        return out(b2 > 0n ? "prior" : "exempt", b2, "conditional", money ? "Money more than a year old that khums was never paid on." : byAcc ? "Bought by card, transfer or on credit with money that already owed khums: the price you paid counts." : "Bought with money that already owed khums: today's price counts.", minus(b0));
      case "loan":
        rules.push(soft("KH-DEBT-ASSET") && a.use === "personal" && a.used === "yes" && a.std === "ok" ? "KH-LIVING" : "KH-DEBT-ASSET");
        if (a.use === "personal" && a.used === "yes" && a.std === "ok") return out("exempt", 0n, "confirmed", "A need bought on credit and used is exempt.");
        if (a.use === "personal" && (!a.used || !a.std)) return clarify("Did you need it, use it, and does it fit your normal standard?");
        var L = dec(a.loan), R = dec(a.repaid);
        if (!(L > 0n)) return clarify("Enter the full price or loan, and how much you have repaid from income.");
        var share = div(min(max0(R), L), L), lb = partPaid(mul(v, share));
        if (!(lb > 0n)) return out("exempt", 0n, "conditional", "Nothing repaid from income yet, or that part is already settled, so nothing is due for now.");
        return out("liable", lb, "conditional", "Not a need, so the share you have repaid from income counts at today's value.", num(v) + " × " + num(R) + " ÷ " + num(L));
      case "unsure": rules.push("KH-PAST-DOUBT"); need.push("Settle doubtful items with the office."); return out("clarify", 0n, "consult", "You don't know where the money came from. Doubtful items are settled with a qualified jurist, in proportion to how likely it is that khums is due.");
    }
    return clarify("Where did the money for it come from?");
  }

  /* ---------- khums: the whole year ---------- */
  var HALVES = !soft("KH-SPLIT") && opt("KH-SPLIT", "halves") !== "no"; // without a ruling on the two halves, only the whole is given
  function split(total) { if (!HALVES) return { total: num(total), imam: null, sadat: null }; var imam = cents(total / 2n); return { total: num(total), imam: num(imam), sadat: num(total - imam) }; }

  // From the list of things you own. Preferred: khums is due on what is actually left.
  function khumsFromAssets(p) {
    p = p || {};
    var conv = converter(p.rates), o = { conv: conv, job: p.job, cal: p.cal, asOf: p.asOf, first: (p.assets || []).filter(function (a) { return ok(a.date) && ["income", "gift"].indexOf(a.src) >= 0; }).map(function (a) { return a.date; }).sort()[0] };
    var items = (p.assets || []).map(function (a) { return assessAsset(a, o); });
    function of(s) { return items.filter(function (i) { return i.state === s; }); }
    var pool = sum(of("liable").map(function (i) { return i._b; })), prior = sum(of("prior").map(function (i) { return i._b; }));
    var left = pool, ded = [], notes = [];
    function take(name, amt, rule, why) {
      var want = max0(cents(amt)), got = min(want, left); left -= got;
      ded.push({ name: name, asked: num(want), used: num(got), rules: [rule], status: "conditional", why: why });
    }
    (p.debts || []).forEach(function (d) {
      if (d.kind !== "year" && d.kind !== "lasting") { ded.push({ name: d.name, asked: num(dec(d.bal)), used: 0, rules: ["KH-DEBT"], status: d.kind === "no" ? "confirmed" : "conditional", why: d.kind === "no" ? "Not a debt for this year's living or business costs, so it doesn't reduce khums." : "Not deducted until you say what the debt was for.", open: !d.kind }); return; }
      var mode = opt("KH-DEBT", "mode"), say = mode === "paid" ? "An unpaid debt isn't taken off. What you repaid during the year is already spent, so it isn't counted." : d.kind === "lasting" && opt("KH-DEBT", "lasting") === "no" ? "Only debts for this year's own costs are taken off. We found nothing on debts for things bought in earlier years." : mode === "after" && !d.after ? "Not deducted until you say when the debt was taken." : mode === "after" && d.after === "no" ? "A debt from before the profit was made isn't taken off. It may be repaid during the year from that year's income." : "";
      if (say) { ded.push({ name: d.name, asked: num(dec(d.bal)), used: 0, rules: ["KH-DEBT"], status: "conditional", why: say, open: mode === "after" && !d.after }); return; }
      take(d.name, d.kind === "lasting" ? dec(d.bal) - max0(dec(d.usedBefore)) : dec(d.bal), "KH-DEBT",
        d.kind === "lasting" ? "For something you still use, less what was set off in earlier years." : "For living or business costs of this same khums year.");
    });
    if (dec(p.replaced) > 0n) {
      if (p.job === "none") notes.push({ rules: ["KH-REPLACE"], text: "Settled money spent on living wasn't deducted, because without a job it only counts against income you already had when you spent it. Ask the office." });
      else take("Settled money spent on living costs", dec(p.replaced), "KH-REPLACE", "Taken out of this year's income.");
    }
    if (dec(p.loss) > 0n && opt("KH-LOSS", "capital") === "no") ded.push({ name: "Business loss this year", asked: num(dec(p.loss)), used: 0, rules: ["KH-LOSS"], status: "conditional", why: "Lost capital isn't taken off this year's profit, unless what is left can't earn you a living. Ask his office if that applies to you." });
    else if (dec(p.loss) > 0n) take("Business loss this year", dec(p.loss), "KH-LOSS", opt("KH-LOSS", "scope") === "all" ? "Losses in one line of business are made up from the profit of another." : "Capital lost in the same line of business this year.");
    if (opt("KH-YEAR-CAL", "cal") === "lunar" && p.job && p.job !== "none" && p.cal !== "islamic") notes.push({ rules: ["KH-YEAR-CAL"], text: "His ruling uses a lunar year. Your khums year is set to another calendar, so change it or settle the difference with his office." });
    if (soft("KH-SPLIT")) notes.push({ rules: [], text: "We didn't find his ruling on the two halves of khums, so only the whole amount is shown. Ask his office whom to pay." });
    ded.forEach(function (d) { guard(d, { used: 0 }); });
    var base = left + prior, khums = cents(base / FIFTH), s = split(khums);
    var open = of("clarify").length + ded.filter(function (d) { return d.open; }).length;
    var status = items.concat(ded).some(function (i) { return i.status === "consult"; }) ? "consult"
      : (open || of("later").length || p.follows === false || notes.length || !p.job || (p.job !== "none" && !ok(p.start)) || items.concat(ded).some(function (i) { return i.status === "conditional"; })) ? "conditional" : "confirmed";
    return total({ method: "assets", items: items, deductions: ded, notes: notes, pool: num(pool), prior: num(prior), deducted: num(pool - left), base: num(base), khums: s.total, imam: s.imam, sadat: s.sadat,
      khumsPrior: num(cents(prior / FIFTH)), open: open, status: status, why: "", formula: "(" + num(pool) + " − " + num(pool - left) + (prior > 0n ? " + " + num(prior) + " from earlier years" : "") + ") × " + PART, rules: ["KH-INCOME", "KH-LIVING", "KH-SPLIT"] }, items.concat(ded));
  }
  // Without his rulings on income and living costs there is no total. If only some items have no ruling, the rest is
  // worked out and the total says plainly that it isn't complete (`partial`, `gaps`): leaving them out isn't saying nothing is owed.
  function total(r, parts) {
    var bad = (parts || []).filter(function (p) { return p.withheld; });
    guard(r, { base: 0, khums: 0, imam: 0, sadat: 0, khumsPrior: 0 });
    if (!r.withheld && bad.length) { r.partial = bad.length; r.gaps = cite(bad.reduce(function (a, p) { return a.concat(p.missing || []); }, [])); if (r.status === "confirmed") r.status = "conditional"; }
    return r;
  }

  // From income and spending only. Always an estimate: it can't see what the money turned into.
  function khumsEstimate(p) {
    var inc = max0(dec(p.income) - max0(dec(p.notLiable))), liv = max0(dec(p.living)), base = cents(max0(inc - liv)), s = split(cents(base / FIFTH));
    return total({ method: "estimate", income: num(dec(p.income)), notLiable: num(max0(dec(p.notLiable))), living: num(liv), other: num(dec(p.other || 0)), base: num(base), khums: s.total, imam: s.imam, sadat: s.sadat, status: "conditional", why: "",
      formula: "(" + num(dec(p.income)) + (dec(p.notLiable) > 0n ? " − " + num(dec(p.notLiable)) : "") + " − " + num(liv) + ") × " + PART, rules: ["KH-INCOME", "KH-LIVING", "KH-EXCESS", "KH-SPLIT"] });
  }

  /* ---------- zakat ---------- */
  function z(o) { return Object.assign({ due: false, status: "confirmed", rules: [], give: "", needs: [], formula: "", why: "" }, o); }
  function unanswered(qs) { return qs.filter(function (q) { return !q[0]; }).map(function (q) { return q[1]; }); }
  function wait(needs, rules) { return z({ status: "conditional", needs: needs, rules: rules, why: "Not worked out yet, because some answers are missing.", open: true }); }

  var CROPS = ["wheat", "barley", "dates", "raisins"], CROP_MIN = PARAMS.crops.min;
  function zakatCrop(c) {
    var need = unanswered([[dec(c.kg) > 0n, "Enter the dried weight."], [c.water, "How was it watered?"], [c.owned, "Did you own it when the crop became ready?"]]), R = ["ZK-CROP-NISAB"];
    if (need.length) return wait(need, R);
    if (c.owned === "no") return z({ rules: R, why: "It wasn't yours when zakat became due, so nothing is due from you." });
    var kg = dec(c.kg), cost = opt("ZK-CROP-COST", "cost") || (method("ZK-CROP-COST") === "deduct" ? "deduct" : "none"), net1 = cost === "deduct"; if (net1) { R.push("ZK-CROP-COST"); kg = max0(kg - max0(dec(c.costs))); }
    var joint = opt("ZK-CROP-NISAB", "joint") === "yes" && (c.kind === "wheat" || c.kind === "barley");
    if (kg < dec(CROP_MIN)) return z({ rules: R, status: joint || kg > dec(PARAMS.crops.near) ? "conditional" : "confirmed", why: "Below the minimum of about " + CROP_MIN + " kg dried weight." + (!OWN && PARAMS.crops.near < CROP_MIN && kg >= dec(PARAMS.crops.near) ? " Another figure given for him is " + PARAMS.crops.near + " kg, so ask his office." : "") + (joint ? " For him wheat and barley count together, so if you have both, enter them as one." : "") });
    var rate = PARAMS.crops.rates[c.water], net = net1 ? kg : max0(kg - (OWN || opt("ZK-CROP-COST", "tax") === "yes" ? max0(dec(c.tax)) : 0n) - (cost === "after" ? max0(dec(c.costs)) : 0n));
    var due = mul(net, dec(rate[0]));
    return z({ due: true, kg: num(due), money: dec(c.price) > 0n ? num(cents(mul(due, dec(c.price)))) : null, status: "conditional", give: num(due) + " kg", formula: num(net) + " kg × " + rate[1], rules: R.concat(["ZK-CROP-RATE", "ZK-CROP-COST"]),
      why: net1 ? "It reaches the minimum after growing costs are taken off." : cost === "after" ? "The whole harvest reaches the minimum. Growing costs are then taken off." : !OWN ? "It reaches the minimum. Growing costs are not taken off." : "It reaches the minimum. Growing costs are not taken off: that part is an obligatory precaution." });
  }

  var METAL = {}; Object.keys(PARAMS.metal).forEach(function (k) { var m = PARAMS.metal[k]; METAL[k] = { first: BigInt(m.first), step: BigInt(m.step), label: m.label }; });
  var MONTHS = opt("ZK-YEAR", "months") || 11;
  function zakatCoin(c) {
    var M = METAL[c.metal], R = ["ZK-COIN", c.metal === "gold" ? "ZK-GOLD" : "ZK-SILVER", "ZK-YEAR", "ZK-OWNER"];
    if (c.coin === "no" && opt("ZK-COIN", "bars") === "?") return z({ rules: ["ZK-COIN"], gap: ["ZK-COIN"] });
    if (c.coin === "no") return z({ rules: ["ZK-COIN"], why: "Zakat applies to coins only. Jewellery, bars and plain gold have no zakat. Check them under khums." });
    var old = opt("ZK-COIN", "old") === "yes"; // coins count even when they are no longer money
    if (c.money === "no" && !old) return z({ rules: ["ZK-COIN"], why: "People don't use these coins as money, so no zakat is due. Check them under khums." });
    var need = unanswered([[c.coin, "Are they minted coins?"], [c.money || old, "Do people use them as everyday money?"], [dec(c.grams) > 0n, "Enter the total weight."], [c.year, "Did you hold at least the minimum for " + MONTHS + " lunar months?"], [c.owner, "Were you adult, sane and free to use them all that time?"]]);
    if (need.length) return wait(need, R);
    if (c.year === "no") return z({ rules: R, why: "You haven't held the minimum for " + MONTHS + " full lunar months, so nothing is due yet." });
    if (c.owner === "no") return z({ rules: R, why: "The conditions on the owner aren't met, so nothing is due." });
    var worn = c.worn === "yes" ? opt("ZK-COIN", "worn") || "prec" : "";
    if (worn === "no") return z({ rules: R, why: "Coins worn as ornaments have no zakat." });
    if (worn === "?") return z({ rules: R, gap: ["ZK-COIN"] });
    var mg = dec(c.grams) / 100000n;
    if (mg < M.first) return z({ rules: R, status: opt("ZK-GOLD", "joint") === "yes" && c.metal === "gold" ? "conditional" : "confirmed", why: "Below the minimum of " + M.label + "." + (opt("ZK-GOLD", "joint") === "yes" && c.metal === "gold" ? " For him silver coins can complete it, so if you have both, ask his office." : "") });
    var count = M.first + ((mg - M.first) / M.step) * M.step, due = divR(count, FORTIETH), g = Number(count) / 1000, dg = Number(due) / 1000;
    return z({ due: true, grams: dg, money: dec(c.price) > 0n ? num(cents(mul(dec(dg), dec(c.price)))) : null, status: "conditional", give: dg + " g of " + c.metal + " coin", formula: g + " g × 1/" + FORTIETH, rules: R,
      why: (worn === "prec" ? "Coins worn as ornaments count as an obligatory precaution. " : "") + (OWN ? "The official source says gold and silver aren't used as money today, so check with the office that these coins qualify." : old ? "For him gold and silver coins owe zakat even if they are no longer used as money." : "Gold and silver coins are rarely used as money today, so check with the office that these coins qualify.") });
  }

  function zakatTrade(t) {
    var R = ["ZK-TRADE", "ZK-TRADE-NISAB", "ZK-TRADE-COST", "ZK-YEAR", "ZK-OWNER"];
    if (!OWN && (RULES.get("ZK-TRADE") || {}).cls === "mustahabb") return z({ rules: ["ZK-TRADE"], why: "Zakat on trade goods is recommended, not obligatory, so nothing is due. Check them under khums." });
    if (soft("ZK-TRADE")) {
      if (soft("ZK-ITEMS")) return z({ rules: ["ZK-TRADE"] });
      if (opt("ZK-ITEMS", "trade") === "prec") return z({ rules: ["ZK-ITEMS"], open: true, status: "consult", needs: ["Ask the office how to work it out."], why: "He advises zakat on trade goods as a precaution. The app doesn't work out the amount." });
      return z({ rules: ["ZK-ITEMS"], status: "conditional", why: "Trade goods aren't among the nine things he lists for zakat. We found no separate ruling on them. Check them under khums." });
    }
    var fails = [[t.bought, "They must have been bought or exchanged for."], [t.intent, "You must have meant to sell them for profit all year."], [t.year, "12 full lunar months haven't passed since you decided to trade in them."], [t.held, "For part of the year they couldn't be sold for what they cost."], [t.owner, "The owner must be adult, sane and free to use them all year."]];
    var bad = fails.filter(function (f) { return f[0] === "no"; })[0];
    if (bad) return z({ rules: R, why: "Nothing is due. " + bad[1] });
    var need = unanswered([[dec(t.value) > 0n, "Enter today's value of the goods."], [dec(t.cost) > 0n, "Enter what they cost you."], [t.bought, "Did you buy them or get them in an exchange?"], [t.intent, "Did you mean to sell them for profit all year?"], [t.year, "Have 12 lunar months passed since you decided to trade in them?"], [t.held, "Could they be sold for at least their cost all year?"], [t.owner, "Were you adult, sane and free to use them all year?"], [dec(t.gold) > 0n || dec(t.silver) > 0n, "Enter today's price of a gram of gold or silver coin, to work out the minimum."]]);
    if (dec(t.value) > 0n && dec(t.cost) > 0n && dec(t.value) < dec(t.cost)) return z({ rules: R, why: "Nothing is due. They are worth less than they cost." });
    if (need.length) return wait(need, R);
    var g = dec(t.gold) > 0n ? mul(dec(PARAMS.metal.gold.first / 1000), dec(t.gold)) : null, s = dec(t.silver) > 0n ? mul(dec(PARAMS.metal.silver.first / 1000), dec(t.silver)) : null;
    var m = g == null ? s : s == null ? g : min(g, s), v = dec(t.value);
    if (v < m) return z({ rules: R, status: g == null || s == null ? "conditional" : "confirmed", why: "Below the minimum of " + num(m) + "." + (g == null || s == null ? " Enter both gold and silver prices to be sure: reaching either one is enough." : "") });
    var due = cents(divR(v, FORTIETH));
    return z({ due: true, money: num(due), status: "conditional", give: "", formula: num(v) + " × 1/" + FORTIETH, rules: R, why: "All conditions are met. Zakat on trade goods is an obligatory precaution, not a settled ruling." });
  }

  function combos(n, a, b) { // groups of a and b that leave the fewest uncounted animals (never more than 9)
    var best = null, l = [];
    for (var x = 0; x * a <= n; x++) for (var y = 0; x * a + y * b <= n; y++) {
      var r = n - x * a - y * b; if (r > 9) continue;
      if (best == null || r < best) { best = r; l = []; } if (r === best) l.push([x, y]);
    }
    return l;
  }
  function pl(n, one, many) { return n + " " + (n === 1 ? one : many); }
  function livestockDue(kind, n) {
    if (kind === "sheep") { var s = n < 40 ? 0 : n < 121 ? 1 : n < 201 ? 2 : n < 301 ? 3 : n < 400 ? 4 : Math.floor(n / 100); return s ? [pl(s, "sheep or goat", "sheep or goats")] : []; }
    if (kind === "cow") {
      if (n < 30) return []; var calf = opt("ZK-COW", "calf"), third = calf === "third";
      if (n < 40) return [third ? "1 calf in its third year" : calf === "either" ? "1 calf in its second year, male or female" : calf === "fixed" ? "1 male calf in its second year" : "1 calf in its second year (male, by obligatory precaution)"]; if (n < 60) return [third ? "1 female calf of the age he sets" : "1 female calf in its third year"];
      return combos(n, 30, 40).map(function (c) { return [c[0] && pl(c[0], "calf", "calves") + (third ? " in the third year" : " in the second year"), c[1] && pl(c[1], "female calf", "female calves") + (third ? " of the age he sets" : " in the third year")].filter(Boolean).join(" + "); });
    }
    if (n < 5) return []; if (n < 26) return [pl(Math.floor(n / 5), "sheep", "sheep")];
    if (n < 36) return ["1 female camel in its second year (or, if you have none, a male in its third)"]; if (n < 46) return ["1 female camel in its third year"]; if (n < 61) return ["1 female camel in its fourth year"];
    if (n < 76) return ["1 female camel in its fifth year"]; if (n < 91) return ["2 female camels in their third year"]; if (n < 121) return ["2 female camels in their fourth year"];
    return combos(n, 40, 50).map(function (c) { return [c[0] && pl(c[0], "female camel", "female camels") + " in the third year", c[1] && pl(c[1], "female camel", "female camels") + " in the fourth year"].filter(Boolean).join(" + "); });
  }
  function zakatLivestock(a) {
    var n = Math.floor(Number(a.count) || 0), R = [{ camel: "ZK-CAMEL", cow: "ZK-COW", sheep: "ZK-SHEEP" }[a.kind], "ZK-GRAZE", "ZK-YEAR", "ZK-OWNER"];
    var fed = opt("ZK-GRAZE", "fed") === "prec", rent = OWN ? "prec" : opt("ZK-GRAZE", "rented") || "?", heavy = a.work === "heavy" && opt("ZK-GRAZE", "work") !== "ok";
    if (a.graze === "fed" && !fed) return z({ rules: ["ZK-GRAZE"], why: "Animals that eat cut fodder or planted crops for part of the year have no zakat." });
    var need = unanswered([[n > 0, "Enter how many you own (your share only)."], [a.graze, "Do they live on natural pasture all year?"], [a.work, "Do they work?"], [a.year, "Have you owned them for " + MONTHS + " lunar months?"], [a.owner, "Could you use them freely all year?"]]);
    if (need.length) return wait(need, R);
    if (a.year === "no") return z({ rules: R, why: "You haven't owned them for " + MONTHS + " full lunar months, so nothing is due yet." });
    if (a.owner === "no") return z({ rules: R, why: "You couldn't use them freely for a large part of the year, so nothing is due." });
    if (a.graze === "rented" && rent === "?") return z({ rules: R, gap: ["ZK-GRAZE"] });
    if (a.graze === "rented" && rent === "no") return z({ rules: R, status: "conditional", why: "On pasture that was bought or rented zakat isn't obligatory. Paying it is a precaution." });
    if (a.graze === "rented" && rent === "fed") return z({ rules: R, why: "Animals on pasture that was bought or rented count as fed by their owner, so they have no zakat." });
    if (heavy && soft("ZK-WORKING")) return z({ rules: R, why: "Animals that are used for work have no zakat." });
    if (a.kind === "sheep" && n > 120 && n < 301 && opt("ZK-SHEEP", "mid") === "?") return z({ rules: R, gap: ["ZK-SHEEP"] }); // the figures in his book don't agree
    var give = livestockDue(a.kind, n);
    if (!give.length) return z({ rules: R, why: "Below the minimum of " + { camel: 5, cow: 30, sheep: 40 }[a.kind] + "." });
    var pre = [a.graze === "rented" && rent === "prec" && "pasture you bought or rented", a.graze === "fed" && "fodder you give them", heavy && "animals that work a lot"].filter(Boolean);
    if (heavy) R.push("ZK-WORKING"); if (a.kind === "sheep" || (a.kind === "camel" && n < 26)) R.push("ZK-SHEEP-AGE");
    return z({ due: true, give: give.join(", or "), options: give, status: pre.length ? "conditional" : "confirmed", formula: n + " animals, from the official table", rules: R, why: pre.length ? "Due as an obligatory precaution because of " + pre.join(" and ") + "." : "They reach the minimum and meet the conditions. You can give the animals or their value." });
  }
  function zakatItem(i) {
    if (CROPS.indexOf(i.kind) >= 0) return zakatCrop(i);
    if (i.kind === "gold" || i.kind === "silver") return zakatCoin(Object.assign({}, i, { metal: i.kind }));
    if (i.kind === "trade") return zakatTrade(i);
    return zakatLivestock(i);
  }

  /* ---------- zakat al-fitra ---------- */
  function fitra(f) {
    f = f || {}; var R = ["FT-WHO", "FT-FOOD", "FT-GUEST", "FT-TIME"], w = function (x) { return Math.max(0, Math.floor(Number(x) || 0)); };
    if (f.poor === "yes" && soft("FT-WHO")) return Object.assign(z({ rules: ["FT-FOOD"], gap: ["FT-WHO"] }), { people: 0, kg: 0 });
    if ((w(f.guests) || late) && soft("FT-GUEST")) return Object.assign(z({ rules: ["FT-FOOD"], gap: ["FT-GUEST"] }), { people: n });
    if (f.poor === "yes") return z({ rules: ["FT-WHO"], people: 0, kg: 0, why: "Someone who can't cover a year's living costs, and has no work that does, doesn't owe fitra." });
    var firm = w(f.people) + w(f.guests), late = w(f.late), skip = late && opt("FT-GUEST", "late") === "no" ? late : 0, n = firm + (skip ? 0 : late);
    var need = unanswered([[n > 0, "Enter how many people you support."], [f.poor, "Can you cover a year's living costs?"], [f.food, "Choose a food that is a common staple where you live."]]);
    if (need.length) return Object.assign(wait(need, R), { people: n, kg: PARAMS.fitraKg * n });
    var kg = PARAMS.fitraKg * n, m = dec(f.price) > 0n ? num(cents(mul(dec(kg), dec(f.price)))) : null;
    if (skip) late = 0;
    return z({ due: true, people: n, late: late, kg: kg, money: m, give: "about " + kg + " kg of " + f.food, status: late || soft("FT-WHO") || (w(f.guests) && opt("FT-GUEST", "invited") === "no") ? "conditional" : "confirmed", rules: R, formula: n + " × " + PARAMS.fitraKg + " kg" + (m != null ? " × " + num(dec(f.price)) + " per kg" : ""),
      why: late ? pl(late, "guest", "guests") + " arriving after sunset " + (late === 1 ? "is" : "are") + " included as an obligatory precaution." : "One sa' (about " + PARAMS.fitraKg + " kg) for each person you support." + (skip ? " Guests arriving after sunset aren't counted." : "") + (w(f.guests) && opt("FT-GUEST", "invited") === "no" ? " For him a guest you invited isn't counted, so leave those out." : "") + (soft("FT-WHO") ? " We found his ruling on the amount, but not on who has to pay and for whom." : "") });
  }

  /* ---------- earlier years, payments ---------- */
  // Uncertain years are never added to the amount owed.
  function pastTotals(list) {
    var known = (list || []).filter(function (p) { return p.sure === "yes"; }), un = (list || []).filter(function (p) { return p.sure !== "yes"; });
    return { known: num(sum(known.map(function (p) { return max0(dec(p.amt)); }))), uncertain: un.length, rules: ["KH-PAST", "KH-PAST-DOUBT", "KH-SETTLE"] };
  }
  // Payments are never changed or removed: a mistake is cancelled by a second entry {voids: id}.
  function paid(pay, test) {
    var gone = {}; (pay || []).forEach(function (p) { if (p.voids) gone[p.voids] = 1; });
    return num(sum((pay || []).filter(function (p) { return !p.voids && !gone[p.id] && (!test || test(p)); }).map(function (p) { return dec(p.amt); })));
  }
  function minusN(a, b) { return num(max0(dec(a) - dec(b))); }
  function plusN() { return num(sum([].slice.call(arguments).map(dec))); }

  var NIL = { due: false, withheld: true, open: true, give: "", money: null, kg: 0, grams: 0, options: null };
  return { make: make, opt: opt, own: OWN, soft: soft, UNVERIFIED: UNVERIFIED, NOMARJA: NOMARJA, guard: guard, missing: missing, method: method, dec: dec, num: num, mul: mul, div: div, minusN: minusN, plusN: plusN, converter: converter, okDate: ok, addDays: addDays, parts: parts, anniversary: anniversary, yearOf: yearOf, yearNo: yearNo,
    assessAsset: assessAsset, khumsFromAssets: khumsFromAssets, khumsEstimate: khumsEstimate, zakatItem: function (i) { return guard(zakatItem(i), NIL, i.kind === "trade" ? ["ZK-GOLD", "ZK-SILVER", "ZK-COIN"] : []); }, livestockDue: livestockDue, fitra: function (f) { return guard(fitra(f), NIL); }, pastTotals: pastTotals, paid: paid, CROPS: CROPS };
});
