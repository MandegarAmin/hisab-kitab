// The language system: every text has Persian and Arabic, nothing a person typed is changed, and numbers stay readable.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const ROWS = require("../public/i18n/strings.js"), I = require("../public/i18n/i18n.js");
const read = (f) => fs.readFileSync(new URL("../public/" + f, import.meta.url), "utf8");
const bare = (s) => s.replace(/[\u2066\u2068\u2069]/g, "").replace(/\u00a0/g, " ");
const LATIN_OK = /^(Hisab|Kitab|Hisab-Kitab|PDFs?|CSV|JSON|Excel|Claude|Windows|iPhone|Safari|Permissions|Netflix|Enter|DELETE|Share|Add|to|Home|Screen|Install|as|app|https|hakim|AC|N|P|A4|SUPABASE_URL|SUPABASE_SERVICE_ROLE_KEY|Supabase|SQL|Editor)$/;
const latin = (s) => (s.replace(/\u2068[^\u2069]*\u2069/g, "").replace(/\{\d\}/g, "").replace("supabase/contact.sql", "").match(/[A-Za-z][\w-]*/g) || []).filter((w) => !LATIN_OK.test(w));

test("every row has English, Persian and Arabic, once, with the same changing parts", () => {
  const seen = new Set(), parts = (s) => (s.match(/\{\d\}/g) || []).sort().join();
  for (const r of ROWS) {
    assert.equal(r.length, 3, r[0]); assert.ok(r.every((x) => typeof x === "string" && x.trim()), r[0]);
    assert.ok(!seen.has(r[0]), "twice: " + r[0]); seen.add(r[0]);
    for (const x of [r[1], r[2]]) { assert.equal(parts(x), parts(r[0]), r[0]); assert.deepEqual(latin(x), [], r[0] + " → " + x); }
    assert.doesNotMatch(r[2], /[پچژگکی]/, "Persian letters in the Arabic of: " + r[0]);
    assert.doesNotMatch(r[1], /[كيةى]/, "Arabic letters in the Persian of: " + r[0]);
  }
  for (const s of ROWS.SAVED) assert.ok(seen.has(s), s);
});

test("the text written in the pages has a translation", () => {
  const missing = [];
  for (const f of ["index.html", "login.html", "admin.html"]) {
    // The Khums & Zakat tab fills itself in and has its own books, and .wm is the name of the app.
    const html = read(f).replace(/<!--[\s\S]*?-->|<(script|style|title)\b[\s\S]*?<\/\1>/g, "").replace(/<section[^>]*id="v-khums"[\s\S]*?<\/section>/, "");
    const texts = [...html.matchAll(/>([^<]+)</g)].map((m) => m[1]).concat([...html.matchAll(/\b(?:placeholder|title|aria-label|alt)="([^"]+)"/g)].map((m) => m[1]));
    for (const t of texts.map((x) => x.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#?\w+;/g, " ").trim()))
      if (/[A-Za-z]{2}/.test(t)) for (const l of ["fa", "ar"]) if (latin(I.to(l, t)).length) missing.push(`${f} ${l}: ${t}`);
  }
  assert.deepEqual(missing, []);
});

test("messages set by the sign-in, account and admin scripts have a translation", () => {
  const missing = [];
  for (const f of ["login.js", "hk-account.js", "admin.js", "admin-marja.js"])
    for (const m of read(f).matchAll(/(?:textContent[:=] ?|say\(\w*,? ?|fail\(\w+, ?|new Error\()"([A-Z][^"\\]{3,})"/g))
      for (const l of ["fa", "ar"]) if (latin(I.to(l, m[1].replace(/ $/, " 1"))).length) missing.push(`${f} ${l}: ${m[1]}`);
  assert.deepEqual(missing, []);
});

test("what someone typed is never translated", () => {
  const typed = "\u2068Cash 2027\u2069";
  for (const l of ["fa", "ar"]) {
    assert.ok(I.to(l, `Deleted "${typed}"`).includes("Cash 2027")); // not "نقد", and its digits stay
    assert.equal(I.to(l, typed), typed);
    assert.equal(I.to(l, "Wood for the barn"), "Wood for the barn");
  }
  assert.equal(I.u("x"), "x"); // English needs no marks
});

test("numbers, money and dates", () => {
  assert.equal(bare(I.to("fa", "$ 1,234.50 of $ 2,000.00")), "$ ۱٬۲۳۴٫۵۰ از $ ۲٬۰۰۰٫۰۰");
  assert.equal(bare(I.to("ar", "81.6% of budget")), "٨١٫٦% من الميزانية");
  assert.equal(I.to("fa", "Jan 2027"), "ژانویه ۲۰۲۷");
  assert.equal(I.to("ar", "5 January 2027"), "٥ يناير ٢٠٢٧");
  assert.match(I.to("fa", "8 February 2027 · 1 Ramadan 1448 AH"), /رمضان/);
  assert.match(bare(I.to("ar", "16 May 2027 · 10 Dhu al-Hijjah 1448 AH")), /١٠ ذو الحجة ١٤٤٨ هـ/);
  assert.equal(I.to("fa", "user2@example.org"), "user2@example.org");
  assert.equal(I.latin("۱٬۲۳۴٫۵"), "1,234.5"); assert.equal(I.latin("٥٠"), "50");
});

test("texts joined with a dot, and a sentence inside a sentence", () => {
  assert.equal(I.to("fa", "Overdue · Monthly"), "عقب‌افتاده · ماهانه");
  assert.equal(I.to("ar", "· nothing due"), "· لا شيء مستحق");
  assert.match(I.to("fa", "Payoff order: 1. Debt (Oct 2027) · 2. Debt (Nov 2027)"), /^ترتیب تسویه: ۱\. بدهی \(.*اکتبر.*\) · ۲\. بدهی \(.*نوامبر.*\)$/);
  assert.equal(I.to("en", "Overdue · 4 days"), "Overdue · 4 days");
});

test("the first language follows the device", () => {
  assert.equal(I.fromBrowser(["fa-AF", "en"]), "fa"); assert.equal(I.fromBrowser(["prs"]), "fa");
  assert.equal(I.fromBrowser(["ar-IQ"]), "ar"); assert.equal(I.fromBrowser(["de-DE"]), "en"); assert.equal(I.fromBrowser([]), "en");
});
