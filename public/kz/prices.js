// Market prices: records, sources and checks. No page code. The page passes in the browser's fetch; tests pass a fake one.
// Only currency and metal codes are ever sent out, never an amount or anything about the person.
//
// A record: {id, kind, code, name, price, cur, unit, src, url, at, auto, q, past, orig}
//   kind   gold | silver | fx | crypto | property | stock | other      unit   g (gram of pure metal) | one (one coin or unit of currency) | all (the whole thing)
//   at     date and time of the price, from the source when it gives one      past   true for a price looked up for an earlier date
//   q      live = fetched from a market source      seen = typed in from a source the person names      est = the person's own estimate
//   orig   what the source said before conversion: {price, cur, unit, rate, rateAt}
(function (root, make) {
  if (typeof module === "object" && module.exports) module.exports = make(require("./engine.js"), require("./rules.js"));
  else root.KZ_PRICES = make(root.KZ_ENGINE, root.KZ_RULES);
})(typeof self !== "undefined" ? self : this, function (E, R) {
  var SRC = {
    metal: { name: "gold-api.com", url: "https://gold-api.com/", get: function (c) { return "https://api.gold-api.com/price/" + c; } },
    fx: { name: "Rates By Exchange Rate API", url: "https://www.exchangerate-api.com", get: function (c) { return "https://open.er-api.com/v6/latest/" + c; } },
    crypto: { name: "Coinbase", url: "https://www.coinbase.com/", get: function (p, d) { return "https://api.coinbase.com/v2/prices/" + p + "/spot" + (d ? "?date=" + d : ""); } },
    fxPast: { name: "European Central Bank, via Frankfurter", url: "https://frankfurter.dev/", get: function (c, to, d) { return "https://api.frankfurter.dev/v1/" + d + "?base=" + c + "&symbols=" + to; } }
  };
  var OUNCE = "31.1034768"; // grams in a troy ounce
  // Free sources carry only the official rate for these, which can be far from what people really pay. IRT (toman) isn't a listed code at all.
  var BY_HAND = ["IRR", "IRT"];
  var QUALITY = { live: "Live market price", seen: "From a source you named", est: "Your own estimate" };
  function code(s) { s = String(s || "").trim().toUpperCase(); return /^[A-Z0-9]{2,10}$/.test(s) ? s : ""; }
  function codes(s) { var o = []; String(s || "").split(/[\s,،;]+/).forEach(function (x) { x = code(x); if (x && o.indexOf(x) < 0) o.push(x); }); return o.slice(0, 12); }
  function good(n) { n = Number(n); return isFinite(n) && n > 0 ? n : null; }
  function text(d) { return String(Number(d) / 1e8); } // 8-place whole number back to a plain number
  function round(d) { var n = Number(text(d)); return n >= 1 ? Math.round(n * 1e4) / 1e4 : Number(n.toPrecision(6)); }
  function when(x, now) { var t = typeof x === "number" ? x * 1000 : Date.parse(x); return isNaN(t) ? now : new Date(Math.min(t, Date.parse(now))).toISOString(); }

  // watch: {cur: main currency code, gold, silver, fx: [codes], crypto: [codes]}. One source failing never blocks the others.
  async function latest(watch, io) {
    var now = io.now(), cur = code(watch.cur), out = [], bad = [], usd = null, rates = {};
    async function json(u) { var r = await io.fetch(u, { credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store" }); if (!r.ok) throw new Error(String(r.status)); return r.json(); }
    async function table(base) { if (!rates[base]) { var j = await json(SRC.fx.get(base)); if (j.result !== "success" || j.base_code !== base || !j.rates) throw new Error("bad answer"); rates[base] = { r: j.rates, at: when(j.time_last_update_unix, now) }; } return rates[base]; }
    async function toMain(from) { // one unit of `from` in the main currency
      if (from === cur) return { rate: 1, at: now }; if (BY_HAND.indexOf(cur) >= 0 || BY_HAND.indexOf(from) >= 0) throw new Error("by hand");
      var t = await table(from), r = good(t.r[cur]); if (!r) throw new Error("no rate"); return { rate: r, at: t.at };
    }
    async function one(label, f) { try { out.push(await f()); } catch (e) { bad.push({ what: label, hand: e.message === "by hand" }); } }
    if (!cur) return { records: [], failed: [] };
    if (watch.gold || watch.silver) { try { usd = await toMain("USD"); } catch (e) { usd = e; } }
    for (var m of ["gold", "silver"]) if (watch[m]) await one(m, async function () {
      if (usd instanceof Error) throw usd; var j = await json(SRC.metal.get(m === "gold" ? "XAU" : "XAG")), p = good(j.price); if (!p) throw new Error("bad answer");
      return { kind: m, code: m === "gold" ? "XAU" : "XAG", price: round(E.mul(E.div(E.dec(p), E.dec(OUNCE)), E.dec(usd.rate))), cur: cur, unit: "g", src: SRC.metal.name, url: SRC.metal.url, at: when(j.updatedAt, now), auto: true, q: "live", orig: { price: p, cur: "USD", unit: "oz", rate: usd.rate, rateAt: usd.at } }; });
    for (var c of watch.fx || []) if (c !== cur) await one(c, async function () { var t = await toMain(c); return { kind: "fx", code: c, price: round(E.dec(t.rate)), cur: cur, unit: "one", src: SRC.fx.name, url: SRC.fx.url, at: t.at, auto: true, q: "live" }; });
    for (var k of watch.crypto || []) await one(k, async function () { var t = await toMain("USD"), j = await json(SRC.crypto.get(k + "-USD")), p = good(j.data && j.data.amount); if (!p) throw new Error("bad answer");
      return { kind: "crypto", code: k, price: round(E.mul(E.dec(p), E.dec(t.rate))), cur: cur, unit: "one", src: SRC.crypto.name, url: SRC.crypto.url, at: now, auto: true, q: "live", orig: { price: p, cur: "USD", unit: "one", rate: t.rate, rateAt: t.at } }; });
    return { records: out, failed: bad };
  }
  // A price on an earlier date. Currencies and cryptocurrency only: there is no free source for past metal prices.
  async function past(kind, c, cur, date, io) {
    c = code(c); cur = code(cur); if (!c || !cur || !E.okDate(date)) throw new Error("bad question");
    if (BY_HAND.indexOf(c) >= 0 || BY_HAND.indexOf(cur) >= 0) throw new Error("by hand");
    var s = kind === "crypto" ? SRC.crypto : SRC.fxPast, r = await io.fetch(kind === "crypto" ? s.get(c + "-" + cur, date) : s.get(c, cur, date), { credentials: "omit", referrerPolicy: "no-referrer" }); if (!r.ok) throw new Error(String(r.status));
    var j = await r.json(), p = good(kind === "crypto" ? j.data && j.data.amount : j.rates && j.rates[cur]); if (!p) throw new Error("bad answer");
    return { kind: kind, code: c, price: round(E.dec(p)), cur: cur, unit: "one", src: s.name, url: s.url, at: (kind !== "crypto" && E.okDate(j.date) ? j.date : date) + "T00:00:00.000Z", auto: true, q: "live", past: true };
  }

  function same(a, b) { return a.kind === b.kind && (a.kind === "gold" || a.kind === "silver" ? true : a.kind === "fx" || a.kind === "crypto" ? a.code === b.code : a.name === b.name); }
  function newest(list) { return (list || []).slice().sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); }); }
  // [{key record, all: newest first}], one entry for each thing that has prices.
  function groups(list) { var g = []; newest(list).forEach(function (v) { var x = g.find(function (y) { return same(y.last, v); }); if (x) x.all.push(v); else g.push({ last: v, all: [v] }); }); return g; }
  // Adds fetched records. A later fetch on the same day replaces that day's automatic one, so the history keeps one a day.
  function merge(list, recs, id) {
    var l = (list || []).slice();
    recs.forEach(function (v) { var i = l.findIndex(function (x) { return x.auto && !x.past === !v.past && same(x, v) && String(x.at).slice(0, 10) === String(v.at).slice(0, 10); }); v = Object.assign({ id: id() }, v); if (i >= 0) { v.id = l[i].id; l[i] = v; } else l.push(v); });
    return l;
  }
  function ageDays(v, now) { return Math.max(0, Math.floor((Date.parse(now) - Date.parse(v.at)) / 864e5)); }
  function check(v, now) {
    if (!v.kind) return "Choose what it is."; if (["fx", "crypto"].indexOf(v.kind) >= 0 && !code(v.code)) return "Enter a code, such as USD or BTC."; if (["property", "stock", "other"].indexOf(v.kind) >= 0 && !v.name) return "Give it a name.";
    if (!good(v.price)) return "Enter the price."; if (v.q !== "seen" && v.q !== "est") return "Say where the price comes from."; if (v.q === "seen" && !v.src) return "Name the source, or mark it as your own estimate.";
    if (isNaN(Date.parse(v.at))) return "Enter the date."; if (Date.parse(v.at) > Date.parse(now) + 864e5) return "The date can't be in the future."; return "";
  }
  // Which value the ruling asks for, for something on the asset list. See BASIS in rules.js.
  function basis(a) {
    var settled = a.src === "paid" || a.src === "exempt" || (a.src === "inherit" && a.heir && a.heir !== "unexpected");
    var k = settled ? (a.use === "trade" ? "rise" : "sale") : a.src === "oldcash" && a.use !== "save" && a.use !== "trade" && a.how === "account" ? "paid" : a.src === "oldneed" || (a.use === "personal" && a.used === "yes" && a.std === "ok") ? "none" : a.src === "loan" ? "share" : "date";
    var b = R.BASIS[k]; return { key: k, title: b[0], text: b[1], rules: b[2] };
  }
  return { SRC: SRC, QUALITY: QUALITY, BY_HAND: BY_HAND, code: code, codes: codes, latest: latest, past: past, newest: newest, groups: groups, merge: merge, ageDays: ageDays, check: check, basis: basis };
});
