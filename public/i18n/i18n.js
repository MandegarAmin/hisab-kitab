// The app's language: English, Persian (Farsi/Dari) or Arabic. Used by every page.
//
// The pages and scripts are written in plain English. When another language is chosen, this file watches the page and replaces
// each English text, placeholder, title and aria-label with its translation from strings.js. Nothing stored is translated:
// categories, notes and calculations stay as they were saved, so switching language never changes anyone's data.
//
//   HK_I18N.lang        "en" | "fa" | "ar"
//   HK_I18N.t(s)        the translation of an English text (for text that doesn't go on the page, such as a dialog or a file)
//   HK_I18N.u(s)        marks a text someone typed, so it is shown exactly as typed inside a translated sentence
//   HK_I18N.latin(s)    Persian and Arabic digits to 0-9, for reading what was typed in a number field
//   HK_I18N.set(lang)   changes the language, remembers it on this device and fires "hk-lang" on window
//
// In the page: data-i18n="off" leaves an element alone (the Khums & Zakat tab translates itself, see kz/fa.js and kz/ar-ui.js),
// data-i18n="digits-off" translates the words but keeps 0-9, and an empty <span id="hk-langslot"></span> gets the language picker.
(function (root, make) {
  if (typeof module === "object" && module.exports) module.exports = make(require("./strings.js"), null);
  else root.HK_I18N = make(root.HK_STRINGS, root);
})(typeof self !== "undefined" ? self : this, function (STRINGS, win) {
  "use strict";
  var KEY = "hk-lang", LANGS = ["en", "fa", "ar"], NAMES = { en: "English", fa: "فارسی / دری", ar: "العربية" };
  var OPEN = "\u2068", SHUT = "\u2069", LTR = "\u2066"; // Unicode isolates: what is between them keeps its own direction
  var DIGITS = { fa: "۰۱۲۳۴۵۶۷۸۹", ar: "٠١٢٣٤٥٦٧٨٩" };

  /* ---------- which language ---------- */
  function saved() { try { var v = win.localStorage.getItem(KEY); return LANGS.indexOf(v) >= 0 ? v : ""; } catch (e) { return ""; } }
  function fromBrowser(list) {
    for (var i = 0; i < (list || []).length; i++) { var c = String(list[i]).toLowerCase().split("-")[0]; if (c === "fa" || c === "prs") return "fa"; if (c === "ar") return "ar"; if (c === "en") return "en"; }
    return "en";
  }
  var nav = win && win.navigator || {}, I = { lang: saved_() };
  function saved_() { return win ? saved() || fromBrowser(nav.languages && nav.languages.length ? nav.languages : [nav.language || "en"]) : "en"; }

  /* ---------- looking a text up ---------- */
  var books = {};
  function book(lang) {
    if (books[lang]) return books[lang];
    var col = lang === "fa" ? 1 : 2, T = Object.create(null), P = [];
    STRINGS.forEach(function (r) { if (r[0].indexOf("{0}") >= 0) P.push(r); else T[r[0]] = r[col]; });
    var bare = function (k) { return k.replace(/\{\d\}/g, ""); };
    P = P.sort(function (a, b) { return bare(b[0]).length - bare(a[0]).length; }) // the most specific first
      .map(function (r) {
        var order = [], src = r[0].replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{(\d)\}/g, function (_, n) { order.push(+n); return "((?:" + OPEN + "[^" + SHUT + "]*" + SHUT + "|[^" + OPEN + SHUT + "])+?)"; });
        return { re: new RegExp("^" + src + "$"), to: r[col], order: order, lead: /^[^{]{2,}/.test(r[0]) ? /^[^{]+/.exec(r[0])[0] : "", dot: r[0].indexOf(" · ") > 0 };
      });
    return (books[lang] = { T: T, P: P, memo: new Map() });
  }
  var MON = "Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec", DATE = new RegExp("^(?:(\\d{1,2}) )?(" + MON + "|January|February|March|April|June|July|August|September|October|November|December) (\\d{4})$");
  function words(s, b) { // without the digits; null when nothing is known
    if (b.T[s] !== undefined) return b.T[s];
    if (!/[A-Za-z]/.test(s.replace(/\u2068[^\u2069]*\u2069/g, ""))) { if (!/[{(·+=:]/.test(s)) return null; }
    var d = DATE.exec(s); if (d) return (d[1] ? d[1] + " " : "") + b.T[d[2]] + " " + d[3];
    if (s.lastIndexOf("· ", 0) === 0) { var rest = words(s.slice(2), b); return rest === null ? null : "· " + rest; }
    var joined = s.indexOf(" · ") > 0;
    for (var i = 0; i < b.P.length; i++) {
      var p = b.P[i]; if (joined && !p.dot || p.lead && s.lastIndexOf(p.lead, 0) !== 0) continue;
      var m = p.re.exec(s); if (!m) continue;
      var v = []; p.order.forEach(function (n, j) { v[n] = m[j + 1]; });
      return p.to.replace(/\{(\d)\}/g, function (_, n) { var w = words(v[n], b); return w === null ? v[n] : w; });
    }
    if (joined) { var hit = false, out = s.split(" · ").map(function (x) { var w = words(x, b); if (w !== null) hit = true; return w === null ? x : w; }); return hit ? out.join(" · ") : null; }
    return null;
  }
  // Numbers keep their left-to-right order inside right-to-left text. Words in Latin letters (addresses, codes) stay as they are.
  var NUM = /\u2068[^\u2069]*\u2069|\((?:[A-Z]{2,5} |[^\s\w(){}]{1,3} ?)?\d[\d,]*(?:\.\d+)?%?\)|(?:[A-Z]{2,5} )?[-−+]?\d[\d,]*(?:\.\d+)?(?:[/:×-]\d+)*%?|[A-Za-z][\w@.\-/]*/g;
  function digits(s, lang) {
    var D = DIGITS[lang];
    return s.replace(/(\p{Sc}) (?=\d)/gu, "$1\u00a0").replace(NUM, function (x) { // the currency sign stays with its amount
      if (x.charAt(0) === OPEN || !/\d/.test(x) || /^[A-Za-z]/.test(x) && !/^[A-Z]{2,5} /.test(x)) return x;
      var y = x.replace(/(\d),(?=\d)/g, "$1٬").replace(/(\d)\.(?=\d)/g, "$1٫").replace(/\d/g, function (d) { return D.charAt(+d); });
      return y.length > 1 && /[^۰-۹٠-٩]/.test(y) ? LTR + y + SHUT : y;
    });
  }
  function translate(s, lang, keepDigits) {
    if (lang === "en") return s;
    var b = book(lang), k = (keepDigits ? "0" : "1") + s, got = b.memo.get(k); if (got !== undefined) return got;
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), core = m[2].replace(/\s+/g, " "), w = core ? words(core, b) : null, out = w === null ? m[2] : w;
    out = m[1] + (keepDigits ? out : digits(out, lang)) + m[3];
    if (b.memo.size > 20000) b.memo.clear();
    b.memo.set(k, out); return out;
  }
  I.t = function (s) { return translate(String(s), I.lang); };
  I.to = function (lang, s) { return translate(String(s), lang); };
  I.plain = function (s) { return String(s).replace(/[\u2066\u2068\u2069]/g, ""); }; // for anything saved or sent: no invisible marks
  // Texts the app itself saved in English, such as the built-in categories, are still translated when shown.
  var own = null;
  I.ours = function (s) { if (!own) { own = new Set((STRINGS.SAVED || []).filter(function (x) { return x.indexOf("{") < 0; })); } return own.has(s) || /^52-week challenge · week \d+$/.test(s) || /^30 days without /.test(s) && own.has(s.slice(16)); };
  I.u = function (s) { s = String(s == null ? "" : s); return I.lang === "en" || !s || I.ours(s) ? s : OPEN + s.replace(/[\u2066-\u2069]/g, "") + SHUT; };
  I.latin = function (s) { return String(s).replace(/[۰-۹]/g, function (d) { return d.charCodeAt(0) - 0x6f0; }).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; }).replace(/٫/g, ".").replace(/٬/g, ",").replace(/−/g, "-").replace(/[\u2066-\u2069\u200e\u200f]/g, ""); };
  var english = /^en/i.test(nav.language || "en") ? undefined : "en-US";
  I.locale = function () { return I.lang === "fa" ? "fa-IR-u-ca-gregory" : I.lang === "ar" ? "ar-u-ca-gregory-nu-arab" : english; }; // for dates
  I.numbers = english; // figures are always made with 0-9 first, then shown in the digits of the language
  I.rtl = function () { return I.lang !== "en"; };
  I.names = NAMES; I.langs = LANGS; I.fromBrowser = fromBrowser;
  if (!win) return I;

  /* ---------- the page ---------- */
  var doc = win.document, ATTR = ["placeholder", "title", "aria-label", "alt", "label"], SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1 };
  var seen = new WeakMap(); // node -> {name: [English, shown]}
  function mode(el) { var x = el && el.closest ? el.closest("[data-i18n]") : null; return x ? x.getAttribute("data-i18n") : ""; }
  function one(node, name, now, put, keep) {
    var rec = seen.get(node), r = rec && rec[name], src = r && r[1] === now ? r[0] : now;
    var out = translate(src, I.lang, keep); if (!rec) { if (out === src) return; seen.set(node, rec = {}); }
    rec[name] = [src, out]; if (out !== now) put(out);
  }
  function text(n, keep) { one(n, "#", n.data, function (v) { n.data = v; }, keep); }
  function attrs(el, keep) { ATTR.forEach(function (a) { if (el.hasAttribute(a) && (a !== "label" || el.tagName === "OPTGROUP")) one(el, a, el.getAttribute(a), function (v) { el.setAttribute(a, v); }, keep); }); }
  function walk(n, keep) {
    if (n.nodeType === 3) { text(n, keep); return; } if (n.nodeType !== 1 || SKIP[n.tagName]) { if (n.nodeType === 1 && n.tagName === "TEXTAREA") attrs(n, keep); return; }
    var m = n.getAttribute("data-i18n"); if (m === "off") return; if (m === "digits-off") keep = true;
    attrs(n, keep); for (var c = n.firstChild; c; c = c.nextSibling) walk(c, keep);
  }
  function enter(n, el) { if (!el || SKIP[el.tagName]) return; var m = mode(el); if (m !== "off") walk(n, m === "digits-off"); }
  var dirty = false; // true once anything was translated, so going back to English has something to undo
  function start() {
    new win.MutationObserver(function (list) {
      if (I.lang === "en" && !dirty) return;
      list.forEach(function (x) {
        if (x.type === "childList") x.addedNodes.forEach(function (n) { if (n.isConnected) enter(n, n.parentElement); });
        else if (x.type === "characterData") enter(x.target, x.target.parentElement);
        else if (mode(x.target) !== "off") attrs(x.target, mode(x.target) === "digits-off");
      });
    }).observe(doc.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
  }
  function face() { var h = doc.documentElement; h.lang = I.lang; h.dir = I.rtl() ? "rtl" : "ltr"; if (I.rtl()) dirty = true; }
  // The English behind a node's text, for code that changes a label for a moment and then puts it back.
  I.source = function (n) { var r = seen.get(n); return r && r["#"] && r["#"][1] === n.data ? r["#"][0] : n.data; };
  I.chosen = saved;
  I.set = function (lang, quiet) {
    if (LANGS.indexOf(lang) < 0) return; try { win.localStorage.setItem(KEY, lang); } catch (e) { /* private window */ }
    var was = I.lang; I.lang = lang; face(); pickers(); if (was === lang) return;
    walk(doc.documentElement, false);
    win.dispatchEvent(new win.CustomEvent("hk-lang", { detail: { lang: lang, quiet: !!quiet } }));
  };
  win.addEventListener("storage", function (e) { if (e.key === KEY && LANGS.indexOf(e.newValue) >= 0 && e.newValue !== I.lang) I.set(e.newValue, true); });

  /* ---------- the picker ---------- */
  function pickers() { doc.querySelectorAll(".hk-langsel select").forEach(function (s) { s.value = I.lang; }); }
  function mount() {
    var s = doc.getElementById("hk-langslot"); if (!s || s.firstChild) return;
    s.className = (s.className + " hk-langsel").trim(); s.setAttribute("data-i18n", "off");
    s.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.6-3.9-9S9.4 5.6 12 3z"/></svg><select aria-label="Language · زبان · اللغة">' + LANGS.map(function (l) { return '<option value="' + l + '" lang="' + l + '">' + NAMES[l] + "</option>"; }).join("") + "</select>";
    var sel = s.querySelector("select"); sel.value = I.lang; sel.addEventListener("change", function () { I.set(sel.value); });
  }
  var css = doc.createElement("link"); css.rel = "stylesheet"; css.href = (doc.currentScript ? doc.currentScript.src.replace(/[^/]*$/, "") : "i18n/") + "i18n.css"; (doc.head || doc.documentElement).appendChild(css);
  face(); walk(doc.documentElement, false); start();
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", mount); else mount();
  I.mount = mount;
  return I;
});
