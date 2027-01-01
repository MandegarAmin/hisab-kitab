// Khums & Zakat: the calculation engine. Pure functions: no page code, no storage, no network.
// Input in, result out. Every result names the rulings used (ids from rules.js), its formula and a status:
//   confirmed    what you entered meets the conditions of the ruling
//   conditional  depends on facts the app can't check, on a precaution, or on missing details
//   consult      needs the religious authority or an authorised representative
//   unverified   a ruling this result needs has not been verified for the selected Marja: no amount is given (`withheld`)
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

  /* ---------- only verified rulings ---------- */
  // A result stands only if every ruling behind it is verified for this Marja. Otherwise the amount is withheld:
  // another scholar's ruling is never used in its place. `uses` adds rulings whose numbers were used but not shown.
  var UNVERIFIED = "This ruling has not yet been verified for your selected Marja al-Taqlid. Please consult the official office of your Marja.", NOMARJA = "Choose your Marja al-Taqlid first. Nothing is worked out until then.";
  function missing(ids) { var seen = {}; return RULES.permits ? (ids || []).filter(function (i) { return !seen[i] && (seen[i] = 1) && !RULES.permits(i); }) : []; }
  function guard(r, zero, uses) {
    var miss = missing((r.rules || []).concat(uses || [])), refs = RULES.refs || {}, via = (r.rules || []).concat(uses || []).filter(function (i, n, a) { return refs[i] && a.indexOf(i) === n; });
    if (miss.length) return Object.assign(r, zero, { withheld: true, missing: miss, status: "unverified", why: RULES.marja ? UNVERIFIED : NOMARJA, needs: [], formula: "", rules: r.rules.filter(function (i) { return miss.indexOf(i) < 0; }) });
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
    function clarify(q, why) { need.push(q); return out("clarify", 0n, "conditional", why || "Not counted yet, because a detail is missing."); }
    if (v == null) return clarify("Add an exchange rate for " + a.cur + ".", "Not counted: there is no exchange rate for " + a.cur + ".");
    if (v < 0n) v = 0n;

    // Already settled, or never liable. Only a rise in value can matter, and only if held for trade.
    function settled(why, status) {
      if (a.use === "trade") {
        rules.push("KH-GAIN-TRADE", "KH-INFLATION");
        if (a.cost === "" || a.cost == null) return clarify("Enter its value when it was last settled (or when you got it).", "Held for trade, so a rise in value may be liable.");
        var c = conv(a.cost, a.cur), g = max0(v - c);
        if (!g) return out("exempt", 0n, status || "confirmed", why + " It hasn't risen in value.");
        return out("liable", g, "conditional", "The original value is settled, but it is held for trade, so the rise in value counts. Any part that is only inflation is an obligatory precaution.", num(v) + " − " + num(c));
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
          var due = anniversary(a.date, o.cal, 1);
          if (o.asOf && o.asOf < due) { var x = out("later", 0n, "conditional", "Its own khums year ends on " + due + ". What is left then is liable."); x.due = due; return x; }
        }
        var b = partPaid(base);
        return out(b > 0n ? "liable" : "exempt", b, wajib && st === "confirmed" ? "conditional" : st, b > 0n ? why + (wajib ? " This is an obligatory precaution." : "") : "Khums is already settled on the full value.", minus(base));
      }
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
          if (a.used === "no") { rules.push("KH-UNUSED"); return owe(v, status, "It wasn't used during the year, so it counts at today's value."); }
          return clarify("Did you need it and use it during this khums year?");
        case "save":
          if (a.cat === "crypto") status = "conditional";
          rules.push(a.cat === "deposit" ? "KH-BANK" : "KH-INCOME");
          return owe(v, status, a.cat === "crypto" ? "Unspent income counts. We found no ruling specific to cryptocurrency, so confirm this with the office." : "Money left from this year's income counts.");
        case "trade": rules.push("KH-UNUSED", "KH-CAPITAL"); return owe(v, status, "Stock bought from this year's income counts at today's value.");
        case "work":
          rules.push("KH-TOOLS", "KH-CAPITAL");
          if (a.hard === "yes") { need.push("Ask the office whether the exception for minimum capital applies to you."); return out("clarify", 0n, "consult", "Business capital is normally liable. There is an exception for the minimum you need to live if paying, even in instalments, would make life extremely hard."); }
          return owe(v, status, "Business capital and tools bought from this year's income count.");
        case "invest": rules.push(a.cat === "shares" || a.cat === "fund" ? "KH-SHARES" : "KH-UNUSED");
          return owe(v, a.cat === "crypto" ? "conditional" : status, a.cat === "crypto" ? "Bought from this year's income and not a living cost. We found no ruling specific to cryptocurrency, so confirm this with the office." : "Bought from this year's income and not a living cost, so it counts at today's value.");
        case "mixed":
          rules.push("KH-MIXED");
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
          if (a.only === "yes") return out("exempt", 0n, "conditional", "Exempt only if building bit by bit is your only way to own a home and is normal for people in your position.");
          if (a.only === "no") return owe(v, status, "Building bit by bit isn't your only way, so what you have built so far counts.");
          return clarify("Is building bit by bit the only way you could own a home, and normal for people like you?");
        case "lent":
          rules.push("KH-RECEIVABLE"); if (a.cat === "rentdep") rules.push("KH-DEPOSIT");
          if (a.collect === "yes") return owe(v, status, "Income owed to you that you can collect on request counts.");
          if (a.collect === "no") return out("later", 0n, "conditional", "You can't collect it yet. Pay khums when it arrives, as income of the past year, or pay now on its present value.");
          return clarify("Could you collect it now if you asked?");
      }
      return clarify("What do you use it for?");
    }

    switch (a.src) {
      case "income": return income("confirmed");
      case "gift": if (o.job !== "none") rules.push("KH-INCIDENTAL"); return income("confirmed");
      case "exempt": rules.push("KH-EXEMPT"); return settled("Mahr, a khul' payment or blood money is not liable.");
      case "paid": rules.push("KH-GAIN-KEEP"); return settled("Khums is already settled on this.");
      case "inherit":
        rules.push("KH-INHERIT");
        if (a.owed === "yes") { need.push("Ask the office about the khums the deceased owed."); return out("clarify", 0n, "consult", "The person who died owed khums. You may have to pay it first, unless one of the exceptions applies."); }
        if (a.heir === "close") return settled("Inherited from a parent or child, so it is not liable.");
        if (a.heir === "expected") return settled("Ordinary inheritance that you could expect is not liable.", "conditional");
        if (a.heir === "unexpected") return income("conditional", true);
        return clarify("Who did you inherit it from?");
      case "oldneed": rules.push("KH-PAST"); return out("exempt", 0n, "conditional", "Needed, bought and used in the same year you earned the money, so it is exempt.");
      case "oldinc": rules.push("KH-PAST"); var b1 = partPaid(v); return out(b1 > 0n ? "prior" : "exempt", b1, "conditional", "Bought from an earlier year's income and not a need, so it counts at today's price.", minus(v));
      case "oldcash":
        rules.push("KH-PAST");
        var money = a.use === "save", byAcc = a.how === "account" && a.use !== "trade";
        if (!money && !a.how) return clarify("How did you pay for it?");
        if (!money && byAcc && !(dec(a.cost) > 0n)) return clarify("Enter the price you paid.");
        var b0 = !money && byAcc ? conv(a.cost, a.cur) : v, b2 = partPaid(b0);
        return out(b2 > 0n ? "prior" : "exempt", b2, "conditional", money ? "Money more than a year old that khums was never paid on." : byAcc ? "Bought by card, transfer or on credit with money that already owed khums: the price you paid counts." : "Bought with money that already owed khums: today's price counts.", minus(b0));
      case "loan":
        rules.push("KH-DEBT-ASSET");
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
  function split(total) { var imam = cents(total / 2n); return { total: num(total), imam: num(imam), sadat: num(total - imam) }; }

  // From the list of things you own. Preferred: khums is due on what is actually left.
  function khumsFromAssets(p) {
    p = p || {};
    var conv = converter(p.rates), o = { conv: conv, job: p.job, cal: p.cal, asOf: p.asOf };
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
      take(d.name, d.kind === "lasting" ? dec(d.bal) - max0(dec(d.usedBefore)) : dec(d.bal), "KH-DEBT",
        d.kind === "lasting" ? "For something you still use, less what was set off in earlier years." : "For living or business costs of this same khums year.");
    });
    if (dec(p.replaced) > 0n) {
      if (p.job === "none") notes.push({ rules: ["KH-REPLACE"], text: "Settled money spent on living wasn't deducted, because without a job it only counts against income you already had when you spent it. Ask the office." });
      else take("Settled money spent on living costs", dec(p.replaced), "KH-REPLACE", "Taken out of this year's income.");
    }
    if (dec(p.loss) > 0n) take("Business loss this year", dec(p.loss), "KH-LOSS", "Capital lost in the same line of business this year.");
    ded.forEach(function (d) { guard(d, { used: 0 }); });
    var base = left + prior, khums = cents(base / FIFTH), s = split(khums);
    var open = of("clarify").length + ded.filter(function (d) { return d.open; }).length;
    var status = items.concat(ded).some(function (i) { return i.status === "consult"; }) ? "consult"
      : (open || of("later").length || p.follows === false || !p.job || (p.job !== "none" && !ok(p.start)) || items.concat(ded).some(function (i) { return i.status === "conditional"; })) ? "conditional" : "confirmed";
    return total({ method: "assets", items: items, deductions: ded, notes: notes, pool: num(pool), prior: num(prior), deducted: num(pool - left), base: num(base), khums: s.total, imam: s.imam, sadat: s.sadat,
      khumsPrior: num(cents(prior / FIFTH)), open: open, status: status, why: "", formula: "(" + num(pool) + " − " + num(pool - left) + (prior > 0n ? " + " + num(prior) + " from earlier years" : "") + ") × " + PART, rules: ["KH-INCOME", "KH-LIVING", "KH-SPLIT"] }, items.concat(ded));
  }
  // No total while any part of it is unverified: leaving that part out would look like nothing is owed on it.
  function total(r, parts) {
    var ids = (parts || []).reduce(function (a, p) { return a.concat(p.missing || []); }, []);
    return guard(r, { base: 0, khums: 0, imam: 0, sadat: 0, khumsPrior: 0 }, ids);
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
    var kg = dec(c.kg), net1 = method("ZK-CROP-COST") === "deduct"; if (net1) { R.push("ZK-CROP-COST"); kg = max0(kg - max0(dec(c.costs))); }
    if (kg < dec(CROP_MIN)) return z({ rules: R, status: kg > dec(PARAMS.crops.near) ? "conditional" : "confirmed", why: "Below the minimum of about " + CROP_MIN + " kg dried weight." });
    var rate = PARAMS.crops.rates[c.water], net = net1 ? kg : max0(kg - max0(dec(c.tax)));
    var due = mul(net, dec(rate[0]));
    return z({ due: true, kg: num(due), money: dec(c.price) > 0n ? num(cents(mul(due, dec(c.price)))) : null, status: "conditional", give: num(due) + " kg", formula: num(net) + " kg × " + rate[1], rules: R.concat(["ZK-CROP-RATE", "ZK-CROP-COST"]),
      why: net1 ? "It reaches the minimum after growing costs are taken off." : "It reaches the minimum. Growing costs are not taken off: that part is an obligatory precaution." });
  }

  var METAL = {}; Object.keys(PARAMS.metal).forEach(function (k) { var m = PARAMS.metal[k]; METAL[k] = { first: BigInt(m.first), step: BigInt(m.step), label: m.label }; });
  function zakatCoin(c) {
    var M = METAL[c.metal], R = ["ZK-COIN", c.metal === "gold" ? "ZK-GOLD" : "ZK-SILVER", "ZK-YEAR", "ZK-OWNER"];
    if (c.coin === "no") return z({ rules: ["ZK-COIN"], why: "Zakat applies to coins only. Jewellery, bars and plain gold have no zakat. Check them under khums." });
    if (c.money === "no") return z({ rules: ["ZK-COIN"], why: "People don't use these coins as money, so no zakat is due. Check them under khums." });
    var need = unanswered([[c.coin, "Are they minted coins?"], [c.money, "Do people use them as everyday money?"], [dec(c.grams) > 0n, "Enter the total weight."], [c.year, "Did you hold at least the minimum for 11 lunar months?"], [c.owner, "Were you adult, sane and free to use them all that time?"]]);
    if (need.length) return wait(need, R);
    if (c.year === "no") return z({ rules: R, why: "You haven't held the minimum for 11 full lunar months, so nothing is due yet." });
    if (c.owner === "no") return z({ rules: R, why: "The conditions on the owner aren't met, so nothing is due." });
    var mg = dec(c.grams) / 100000n;
    if (mg < M.first) return z({ rules: R, why: "Below the minimum of " + M.label + "." });
    var count = M.first + ((mg - M.first) / M.step) * M.step, due = divR(count, FORTIETH), g = Number(count) / 1000, dg = Number(due) / 1000;
    return z({ due: true, grams: dg, money: dec(c.price) > 0n ? num(cents(mul(dec(dg), dec(c.price)))) : null, status: "conditional", give: dg + " g of " + c.metal + " coin", formula: g + " g × 1/" + FORTIETH, rules: R,
      why: (c.worn === "yes" ? "Coins worn as ornaments count as an obligatory precaution. " : "") + "The official source says gold and silver aren't used as money today, so check with the office that these coins qualify." });
  }

  function zakatTrade(t) {
    var R = ["ZK-TRADE", "ZK-TRADE-NISAB", "ZK-TRADE-COST", "ZK-YEAR", "ZK-OWNER"];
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
      if (n < 30) return []; if (n < 40) return ["1 calf in its second year (male, by obligatory precaution)"]; if (n < 60) return ["1 female calf in its third year"];
      return combos(n, 30, 40).map(function (c) { return [c[0] && pl(c[0], "calf", "calves") + " in the second year", c[1] && pl(c[1], "female calf", "female calves") + " in the third year"].filter(Boolean).join(" + "); });
    }
    if (n < 5) return []; if (n < 26) return [pl(Math.floor(n / 5), "sheep", "sheep")];
    if (n < 36) return ["1 female camel in its second year (or, if you have none, a male in its third)"]; if (n < 46) return ["1 female camel in its third year"]; if (n < 61) return ["1 female camel in its fourth year"];
    if (n < 76) return ["1 female camel in its fifth year"]; if (n < 91) return ["2 female camels in their third year"]; if (n < 121) return ["2 female camels in their fourth year"];
    return combos(n, 40, 50).map(function (c) { return [c[0] && pl(c[0], "female camel", "female camels") + " in the third year", c[1] && pl(c[1], "female camel", "female camels") + " in the fourth year"].filter(Boolean).join(" + "); });
  }
  function zakatLivestock(a) {
    var n = Math.floor(Number(a.count) || 0), R = [{ camel: "ZK-CAMEL", cow: "ZK-COW", sheep: "ZK-SHEEP" }[a.kind], "ZK-GRAZE", "ZK-YEAR", "ZK-OWNER"];
    if (a.graze === "fed") return z({ rules: ["ZK-GRAZE"], why: "Animals that eat cut fodder or planted crops for part of the year have no zakat." });
    var need = unanswered([[n > 0, "Enter how many you own (your share only)."], [a.graze, "Do they live on natural pasture all year?"], [a.work, "Do they work?"], [a.year, "Have you owned them for 11 lunar months?"], [a.owner, "Could you use them freely all year?"]]);
    if (need.length) return wait(need, R);
    if (a.year === "no") return z({ rules: R, why: "You haven't owned them for 11 full lunar months, so nothing is due yet." });
    if (a.owner === "no") return z({ rules: R, why: "You couldn't use them freely for a large part of the year, so nothing is due." });
    var give = livestockDue(a.kind, n);
    if (!give.length) return z({ rules: R, why: "Below the minimum of " + { camel: 5, cow: 30, sheep: 40 }[a.kind] + "." });
    var pre = [a.graze === "rented" && "pasture you bought or rented", a.work === "heavy" && "animals that work a lot"].filter(Boolean);
    if (a.work === "heavy") R.push("ZK-WORKING"); if (a.kind === "sheep" || (a.kind === "camel" && n < 26)) R.push("ZK-SHEEP-AGE");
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
    if (f.poor === "yes") return z({ rules: ["FT-WHO"], people: 0, kg: 0, why: "Someone who can't cover a year's living costs, and has no work that does, doesn't owe fitra." });
    var firm = w(f.people) + w(f.guests), late = w(f.late), n = firm + late;
    var need = unanswered([[n > 0, "Enter how many people you support."], [f.poor, "Can you cover a year's living costs?"], [f.food, "Choose a food that is a common staple where you live."]]);
    if (need.length) return Object.assign(wait(need, R), { people: n, kg: PARAMS.fitraKg * n });
    var kg = PARAMS.fitraKg * n, m = dec(f.price) > 0n ? num(cents(mul(dec(kg), dec(f.price)))) : null;
    return z({ due: true, people: n, late: late, kg: kg, money: m, give: "about " + kg + " kg of " + f.food, status: late ? "conditional" : "confirmed", rules: R, formula: n + " × " + PARAMS.fitraKg + " kg" + (m != null ? " × " + num(dec(f.price)) + " per kg" : ""),
      why: late ? pl(late, "guest", "guests") + " arriving after sunset " + (late === 1 ? "is" : "are") + " included as an obligatory precaution." : "One sa' (about 3 kg) for each person you support." });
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
  return { make: make, UNVERIFIED: UNVERIFIED, NOMARJA: NOMARJA, guard: guard, missing: missing, method: method, dec: dec, num: num, mul: mul, div: div, minusN: minusN, plusN: plusN, converter: converter, okDate: ok, addDays: addDays, parts: parts, anniversary: anniversary, yearOf: yearOf, yearNo: yearNo,
    assessAsset: assessAsset, khumsFromAssets: khumsFromAssets, khumsEstimate: khumsEstimate, zakatItem: function (i) { return guard(zakatItem(i), NIL, i.kind === "trade" ? ["ZK-GOLD", "ZK-SILVER", "ZK-COIN"] : []); }, livestockDue: livestockDue, fitra: function (f) { return guard(fitra(f), NIL); }, pastTotals: pastTotals, paid: paid, CROPS: CROPS };
});
