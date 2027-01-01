// Khums & Zakat: what each Marja's own sources say, one pack for each of them. DATA ONLY, no calculations and no page code.
//
// Ayatollah al-Sistani's rulings are in rules.js and Ayatollah Sobhani's in marja-data.js. Everyone else is here.
// Each entry names the source it was read in and the ruling number there. The wording is our own short summary.
//
//   SOURCES   where a ruling was read. kind: book = his own book of rulings · office = answers of his office or his own site
//             · reprint = a collection that prints his rulings next to those of others, with his own footnotes
//   TEXT      one wording for each position scholars take on a topic, so that equal rulings read the same:
//             topic -> variant -> [cls, English, Persian, opts]. `opts` tell the calculator what the position means (see opt() in engine.js)
//   PACKS     marja -> [topic, variant, source, ruling number, more]. Sharing a wording never means sharing a source:
//             every line was read for that scholar. more: {cls, note, noteFa, params, opts}
//
// A topic that isn't listed for a scholar is a ruling we didn't find. It is never filled in from another scholar.
(function (root, make) {
  if (typeof module === "object" && module.exports) module.exports = make();
  else root.KZ_PACKS = make();
})(typeof self !== "undefined" ? self : this, function () {
  var SEEN = "2027-01-01", HAD = "https://hadana.ir/";
  var ADAD = ["Tawdih al-Masa'il of thirteen Maraji, with each one's footnotes (hadana.ir)", "توضیح المسائل سیزده مرجع با حاشیهٔ هر مرجع (هدانا)"], AJW = ["Ajwibat al-Istiftaat (reprinted on hadana.ir)", "اجوبة الاستفتائات (به نقل سایت هدانا)"];
  var H = {
    gift: "%d8%a2%db%8c%d8%a7-%d9%87%d8%af%db%8c%d9%87-%d8%ae%d9%85%d8%b3-%d8%af%d8%a7%d8%b1%d8%af/", heir: "%d8%a2%db%8c%d8%a7-%d8%a7%d8%b1%d8%ab-%d8%ae%d9%85%d8%b3-%d8%af%d8%a7%d8%b1%d8%af/", year: "%da%86%d9%87-%da%a9%d8%b3%d8%a7%d9%86%db%8c-%d8%a8%d8%a7%db%8c%d8%af-%d8%ae%d9%85%d8%b3-%d8%a8%d8%af%d9%87%d9%86%d8%af/",
    loss: "%da%a9%d8%b3%d8%b1-%d8%b6%d8%b1%d8%b1-%d9%88-%d8%ae%d8%b3%d8%a7%d8%b1%d8%aa-%d8%a7%d8%b2-%d8%ae%d9%85%d8%b3/", live: "%d8%ad%da%a9%d9%85-%d9%85%d8%ae%d8%a7%d8%b1%d8%ac-%d9%88-%d9%87%d8%b2%db%8c%d9%86%d9%87-%d9%87%d8%a7-%d8%af%d8%b1-%d8%a8%db%8c%d9%86-%d8%b3%d8%a7%d9%84-%d8%ae%d9%85%d8%b3%db%8c/",
    capital: "%d8%a2%db%8c%d8%a7-%d8%b3%d8%b1%d9%85%d8%a7%db%8c%d9%87-%da%a9%d8%b3%d8%a8-%d9%88-%da%a9%d8%a7%d8%b1-%d8%ae%d9%85%d8%b3-%d8%af%d8%a7%d8%b1%d8%af/", past: "%d9%85%d8%b5%d8%a7%d9%84%d8%ad%d9%87-%d9%88-%d8%af%d8%b3%d8%aa-%da%af%d8%b1%d8%af%d8%a7%d9%86-%d8%ae%d9%85%d8%b3/", debt: "%d8%a2%db%8c%d8%a7-%d9%82%d8%b1%d8%b6-%d8%ae%d9%85%d8%b3-%d8%af%d8%a7%d8%b1%d8%af/",
    mahr: "%d8%a2%d9%8a%d8%a7-%d9%85%d9%87%d8%b1%d9%8a%d9%87-%d8%ae%d9%85%d8%b3-%d8%af%d8%a7%d8%b1%d8%af/", coin5: "%d8%a2%db%8c%d8%a7-%d8%b3%da%a9%d9%87-%d8%ae%d9%85%d8%b3-%d8%af%d8%a7%d8%b1%d8%af/", cal: "%d8%b3%d8%a7%d9%84-%d8%ae%d9%85%d8%b3%d9%8a-%d8%a8%d8%b1-%d8%a7%d8%b3%d8%a7%d8%b3-%d9%82%d9%85%d8%b1%d9%8a-%d9%8a%d8%a7-%d8%b4%d9%85%d8%b3%d9%8a/",
    start: "%d8%b3%d8%a7%d9%84-%d8%ae%d9%85%d8%b3%d9%89-%d9%83%d8%b3%d9%8a-%d9%83%d9%87-%d9%85%d8%ae%d8%a7%d8%b1%d8%ac%d8%b4-%d8%a8%d9%8a%d8%b4-%d8%a7%d8%b2-%d8%af%d8%b1%d8%a2%d9%85%d8%af-%d8%a7%d8%b3%d8%aa/", share: "%d8%aa%d8%ba%d9%8a%d9%8a%d8%b1-%d8%b3%d8%a7%d9%84-%d8%ae%d9%85%d8%b3%d9%8a/",
    crops: "%d8%b2%da%a9%d8%a7%d8%aa-%da%af%d9%86%d8%af%d9%85-%d9%88-%d8%ac%d9%88-%d9%88-%d8%ae%d8%b1%d9%85%d8%a7-%d9%88-%da%a9%d8%b4%d9%85%d8%b4/", zakat: "%d8%b2%da%a9%d8%a7%d8%aa/", herd: "%d8%b2%da%a9%d8%a7%d8%aa-%d8%b4%d8%aa%d8%b1-%d9%88-%da%af%d8%a7%d9%88-%d9%88-%da%af%d9%88%d8%b3%d9%81%d9%86%d8%af/", coins: "%d8%b2%da%a9%d8%a7%d8%aa-%d8%b7%d9%84%d8%a7-%d9%88-%d9%86%d9%82%d8%b1%d9%87/", fitra: "%d8%a7%d8%ad%d9%83%d8%a7%d9%85-%d8%b2%d9%83%d8%a7%d8%aa-%d9%81%d8%b7%d8%b1%d9%87/",
    pay: "%d9%be%d8%b1%d8%af%d8%a7%d8%ae%d8%aa-%d8%ae%d9%85%d8%b3-%d8%a8%d8%af%d9%88%d9%86-%d8%a7%d8%ac%d8%a7%d8%b2%d9%87-%d9%85%d8%b1%d8%ac%d8%b9-%d8%aa%d9%82%d9%84%db%8c%d8%af/", calc: "%da%86%da%af%d9%88%d9%86%d9%87-%d8%ae%d9%85%d8%b3-%d8%b1%d8%a7-%d8%ad%d8%b3%d8%a7%d8%a8-%d9%85%d9%8a-%d9%83%d9%86%d9%86%d8%af/", owed: "%d9%be%d8%b1%d8%af%d8%a7%d8%ae%d8%aa-%d8%ae%d9%85%d8%b3-%d8%a7%d9%82%d8%b3%d8%a7%d8%b7-%d8%a7%d8%b2-%d8%af%d8%b1%d8%a2%d9%85%d8%af/", save: "%d8%a2%db%8c%d8%a7-%d9%be%d8%b3-%d8%a7%d9%86%d8%af%d8%a7%d8%b2-%d8%ae%d9%85%d8%b3-%d8%af%d8%a7%d8%b1%d8%af/", loan: "%d8%a2%db%8c%d8%a7-%d9%88%d8%a7%d9%85-%d8%a8%d8%a7%d9%86%da%a9%db%8c-%d8%ae%d9%85%d8%b3-%d8%af%d8%a7%d8%b1%d8%af/", oldyear: "%d8%b3%d8%a7%d9%84-%d8%ae%d9%85%d8%b3%d9%89-%d9%85%d8%ac%d8%b1%d8%af/", safif: "%d8%b2%d9%83%d8%a7%d8%aa-%d9%81%d8%b7%d8%b1%d9%87-%d8%a2%d9%8a%d8%aa-%d8%a7%d9%84%d9%84%d9%87-%d8%b5%d8%a7%d9%81%d9%8a-%da%af%d9%84%d9%be%d8%a7%d9%8a%da%af%d8%a7%d9%86%d9%8a/",
    fitrakg: "%d9%85%d8%a8%d9%84%d8%ba-%d9%81%d8%b7%d8%b1%db%8c%d9%87-%d9%88-%d9%83%d9%81%d8%a7%d8%b1%d9%87-%d8%a7%d9%85%d8%b3%d8%a7%d9%84-%d8%a8%d8%b1%d8%a7%d9%8a-%d9%87%d8%b1-%d9%86%d9%81%d8%b1/"
  };
  function src(en, fa, url, lang, kind) { return { title: [en, fa], url: url, lang: lang, kind: kind, seen: SEEN }; }
  var SOURCES = {
    hakim: src("Minhaj al-Salihin, vol. 1", "منهاج الصالحین، جلد ۱", "https://archive.org/details/abd-albaqir-377", "ar", "book"),
    fayyad: src("Minhaj al-Salihin, vol. 2", "منهاج الصالحین، جلد ۲", "https://ar.alfayadh.org/lib/minhaj-2/", "ar", "book"),
    fayyad1: src("Minhaj al-Salihin, vol. 1", "منهاج الصالحین، جلد ۱", "https://ar.alfayadh.org/lib/minhaj-1/", "ar", "book"),
    vahid: src("Islamic Laws (English edition of Tawdih al-Masa'il)", "توضیح المسائل (ترجمهٔ انگلیسی)", "https://archive.org/details/islamic-laws-by-wahid-khorasani", "en", "book"),
    najafi: src("Tawdih al-Masa'il (Urdu edition)", "توضیح المسائل (نسخهٔ اردو)", "https://archive.org/details/20220515_20220515_1012", "ur", "book"),
    najafiqa: src("Questions and answers on alnajafy.com", "پرسش و پاسخ در alnajafy.com", "https://alnajafy.com/list/mainnews-1-1-677-233-1.html", "ar", "office"),
    yaq1: src("Subul al-Salam: what khums applies to", "سبل السلام: موارد خمس", "https://yaqoobi.com/arabic/index.php/new_design/permalink/844103.html", "ar", "book"),
    yaq2: src("Subul al-Salam: living costs", "سبل السلام: مؤونه", "https://yaqoobi.com/arabic/index.php/new_design/permalink/844104.html", "ar", "book"),
    yaq3: src("Subul al-Salam: khums on profits", "سبل السلام: خمس سود", "https://yaqoobi.com/arabic/index.php/new_design/permalink/844105.html", "ar", "book"),
    yaqo: src("Subul al-Salam: general conditions of zakat", "سبل السلام: شرایط عمومی زکات", "https://yaqoobi.com/arabic/index.php/new_design/permalink/844112.html", "ar", "book"),
    yaqz: src("Subul al-Salam: what zakat applies to", "سبل السلام: موارد زکات", "https://yaqoobi.com/arabic/index.php/new_design/permalink/844113.html", "ar", "book"),
    yaqh: src("Subul al-Salam: zakat on livestock", "سبل السلام: زکات چهارپایان", "https://yaqoobi.com/arabic/index.php/new_design/permalink/844114.html", "ar", "book"),
    yaqm: src("Subul al-Salam: zakat on money", "سبل السلام: زکات پول", "https://yaqoobi.com/arabic/index.php/new_design/permalink/844115.html", "ar", "book"),
    yaqc: src("Subul al-Salam: zakat on crops", "سبل السلام: زکات غلات", "https://yaqoobi.com/arabic/index.php/new_design/permalink/844116.html", "ar", "book"),
    yaqf: src("Subul al-Salam: zakat al-fitra", "سبل السلام: زکات فطره", "https://yaqoobi.com/arabic/index.php/new_design/permalink/844121.html", "ar", "book"),
    yaqf2: src("Subul al-Salam: what is given for fitra", "سبل السلام: جنس فطره", "https://yaqoobi.com/arabic/index.php/new_design/permalink/844122.html", "ar", "book"),
    noori: src("Tawdih al-Masa'il on noorihamedani.ir: khums", "توضیح المسائل در noorihamedani.ir: خمس", "https://noorihamedani.ir/post/view?id=9575", "fa", "book"),
    makarem5: src("Summary of Rulings: khums", "خلاصهٔ احکام: خمس", "https://al-islam.org/summary-rulings-naser-makarem-shirazi/rules-khums", "en", "book"),
    makaremz: src("Summary of Rulings: zakat", "خلاصهٔ احکام: زکات", "https://al-islam.org/summary-rulings-naser-makarem-shirazi/rules-zakah", "en", "book"),
    makaremf: src("Summary of Rulings: fasting", "خلاصهٔ احکام: روزه", "https://al-islam.org/summary-rulings-naser-makarem-shirazi/rules-fasting", "en", "book"),
    makaremv: src("Summary of Rulings: vows and covenants", "خلاصهٔ احکام: نذر و عهد", "https://al-islam.org/summary-rulings-naser-makarem-shirazi/rules-vows-and-covenants", "en", "book"),
    khaz: src("Answers on farsi.khamenei.ir: zakat", "استفتائات در farsi.khamenei.ir: زکات", "https://farsi.khamenei.ir/treatise-content?id=260&pid=260&tid=-1", "fa", "office"),
    haeri: src("al-Fatawa al-Muntakhaba", "الفتاوی المنتخبة", "https://alhaeri.org/pages/book-detail.php?bid=4", "ar", "book"),
    anhar: src("Footnotes of the Maraji on khums (portal.anhar.ir)", "حاشیهٔ مراجع بر احکام خمس (portal.anhar.ir)", "https://portal.anhar.ir/node/1918", "fa", "reprint"),
    sadiqb: src("Tawdih al-Masa'il on alshirazi.org (open: رساله, then توضیح المسائل)", "توضیح المسائل در alshirazi.org (رساله، سپس توضیح المسائل)", "https://alshirazi.org/estefta?langs=FA", "fa", "book"),
    sadiq: src("Answers on alshirazi.net: khums", "استفتائات در alshirazi.net: خمس", "https://alshirazi.net/istftaa/05.htm", "ar", "office"),
    modar: src("Answers on almodarresi.com: khums", "استفتائات در almodarresi.com: خمس", "https://question.almodarresi.com/tags/%D8%A7%D9%84%D8%AE%D9%85%D8%B3/", "ar", "office"),
    pors: src("Porsman, notebook 10: khums, with each Marja's answer", "پرسمان، دفتر دهم: احکام خمس، با پاسخ هر مرجع", "https://www.porseman.com/article/%D8%AF%D9%81%D8%AA%D8%B1-%D8%AF%D9%87%D9%85-%D9%BE%D8%B1%D8%B3%D8%B4-%D9%87%D8%A7-%D9%88-%D9%BE%D8%A7%D8%B3%D8%AE-%D9%87%D8%A7-%C2%AB%D8%A7%D8%AD%DA%A9%D8%A7%D9%85-%D8%AE%D9%85%D8%B3%C2%BB---%D9%82%D8%B3%D9%85%D8%AA-%D8%AF%D9%88%D9%85/61146", "fa", "reprint"),
    hujjat: src("Khums dar Islam (Kabul, 1401 SH)", "خمس در اسلام (کابل، ۱۴۰۱)", "https://hojjat.org/fa/wp-content/uploads/2023/02/khoms-dar-Isalm.pdf", "fa", "book"),
    hujjatf: src("Answer on hojjat.org: amount of fitra and of food for a missed fast", "پاسخ در hojjat.org: مقدار فطریه و کفارهٔ روزه", "https://hojjat.org/fa/istifta/%D9%85%D9%82%D8%AF%D8%A7%D8%B1%D9%81%D8%B7%D8%B1%DB%8C%D9%87-%D9%88-%DA%A9%D9%81%D8%A7%D8%B1%D9%87-%D8%B1%D9%88%D8%B2%D9%87", "fa", "office"),
    javadif: src("His answer on fitra (reprinted on hadana.ir)", "پاسخ ایشان دربارهٔ فطریه (به نقل سایت هدانا)", HAD + H.fitrakg, "fa", "reprint")
  };
  Object.keys(H).forEach(function (k) { SOURCES["h_" + k] = src(ADAD[0], ADAD[1], HAD + H[k], "fa", "reprint"); SOURCES["a_" + k] = src(AJW[0], AJW[1], HAD + H[k], "fa", "reprint"); });

  var F = "fatwa", W = "wajib", X = "mixed", REC = "mustahabb";
  var TEXT = {
    "KH-INCOME": { std: [F, "One fifth is owed on what is left of the year's income after the living costs of the person and those they support.", "یک‌پنجم آنچه از درآمد سال، پس از مخارج خود و عائله باقی بماند، خمس دارد.", { }, { "khums.part": 5 }] },
    "KH-INCIDENTAL": {
      yes: [F, "Gifts, prizes and the like are income too. What is left of them after the year's costs is liable.", "هدیه، جایزه و مانند آن نیز درآمد است و آنچه پس از مخارج سال بماند خمس دارد."],
      prec: [W, "By obligatory precaution, what is left of gifts after the year's costs is liable.", "بنا بر احتیاط واجب، آنچه از هدیه پس از مخارج سال بماند خمس دارد."],
      notable: [F, "A gift is liable if it is a valuable one and is left over after the year's costs. Small gifts aren't.", "هدیهٔ باارزش اگر از مخارج سال زیاد بیاید خمس دارد. هدیهٔ کم‌ارزش خمس ندارد.", { gift: "notable" }],
      no: [F, "A gift isn't liable.", "هدیه خمس ندارد.", { gift: "no" }],
      standing: [F, "A gift isn't liable unless it is more than suits the person's standing.", "هدیه خمس ندارد، مگر بیش از شأن باشد.", { gift: "standing" }]
    },
    "KH-INHERIT": {
      std: [X, "Inheritance that could be expected isn't liable. Inheritance from a relative the heir didn't expect is liable by obligatory precaution, if left over.", "ارث مورد انتظار خمس ندارد. ارث غیرمنتظره، اگر زیاد بیاید، بنا بر احتیاط واجب خمس دارد.", { far: "prec" }],
      liable: [F, "Inheritance that could be expected isn't liable. Unexpected inheritance is liable if left over after the year's costs.", "ارث مورد انتظار خمس ندارد. ارث غیرمنتظره اگر از مخارج سال زیاد بیاید خمس دارد.", { far: "yes" }],
      none: [F, "Inheritance isn't liable, whoever it comes from.", "ارث خمس ندارد، از هر کس که باشد.", { far: "no" }],
      expected: [F, "Inheritance that could be expected isn't liable.", "ارث مورد انتظار خمس ندارد.", { far: "?" }]
    },
    "KH-LIVING": {
      std: [F, "What is spent during the year on food, clothes, a home, furniture, marriage, pilgrimage and similar needs isn't liable, if it suits the person's standing and isn't excessive.", "آنچه در بین سال صرف خوراک، پوشاک، خانه، اثاثیه، ازدواج، زیارت و مانند آن شود، اگر در شأن باشد و زیاده‌روی نباشد، خمس ندارد."],
      short: [F, "Khums is only owed after the year's living costs.", "خمس پس از مصارف سالانه واجب است."]
    },
    "KH-EXCESS": { std: [F, "What is spent above the person's standing isn't a living cost, so that part is liable.", "آنچه بیش از شأن صرف شود از مؤونه نیست و همان مقدار خمس دارد."] },
    "KH-WORKCOST": { std: [F, "What is spent to earn the income, such as transport and brokerage, comes off it first.", "خرج به دست آوردن درآمد، مانند باربری و دلالی، از آن کم می‌شود."] },
    "KH-UNUSED": {
      std: [F, "Food and other things bought from the year's income and left at the end of the year are liable. If the value is paid, it is the value at the end of the year.", "خوراک و چیزهایی که از درآمد سال خریده شده و در آخر سال مانده خمس دارد. اگر قیمت داده شود، قیمت آخر سال حساب می‌شود."],
      paid: [F, "Things bought for use at home and left at the end of the year are liable at the price that was paid.", "چیزهایی که برای مصرف خریده شده و در آخر سال مانده، به قیمت خرید خمس دارد.", { price: "paid" }]
    },
    "KH-HOMEBUILD": {
      no: [F, "Money saved for a later need, and a home built in stages, are liable each year until the home is lived in.", "پس‌انداز برای نیاز آینده و خانه‌ای که به‌تدریج ساخته می‌شود، تا سکونت در آن هر سال خمس دارد.", { home: "no" }],
      custom: [F, "Materials for a home gathered over several years are liable, unless that is the customary way for people like them.", "مصالح خانه که طی چند سال تهیه شود خمس دارد، مگر آنکه برای امثال او متعارف باشد.", { home: "only" }],
      only: [F, "A home built step by step isn't liable if that is the only way the person could own one.", "خانه‌ای که به‌تدریج ساخته می‌شود، اگر تنها راه خانه‌دار شدن باشد، خمس ندارد.", { home: "only" }],
      saving: [F, "Savings for a real need in the near future aren't liable if, after paying khums on them, the person could no longer get what they need.", "پس‌انداز برای نیاز واقعی در آیندهٔ نزدیک، اگر با پرداخت خمس دیگر نتوان آن نیاز را تهیه کرد، خمس ندارد.", { home: "only", save: "need" }]
    },
    "KH-MIXED": { share: [F, "For something used for both work and home, the share used for work is liable. The share for personal use that suits the person's standing isn't.", "چیزی که هم برای کار و هم برای زندگی استفاده می‌شود، سهم کار آن خمس دارد و سهم شخصیِ در شأن خمس ندارد.", { mix: "share" }] },
    "KH-DEPOSIT": { all: [F, "Money lent to a landlord to lower the rent is liable, even if the home couldn't be rented without it. It can be paid in instalments.", "پولی که برای کم شدن اجاره به صاحب‌خانه قرض داده می‌شود خمس دارد، حتی اگر بدون آن خانه فراهم نشود. می‌توان آن را قسطی داد.", { dep: "all" }], need: [F, "A deposit paid to rent a home isn't liable while the person can't rent one without it.", "پول پیش خانه تا وقتی که بدون آن نتوان خانه اجاره کرد خمس ندارد.", { dep: "need" }] },
    "KH-CAPITAL": {
      all: [F, "Capital taken from the year's income is liable.", "سرمایه‌ای که از درآمد سال فراهم شود خمس دارد.", { cap: "all" }],
      need: [F, "Capital the person can't do without to live at their standing isn't liable. If paying wouldn't harm their livelihood, it is.", "سرمایه‌ای که بدون آن زندگی در حد شأن اداره نمی‌شود خمس ندارد، ولی اگر پرداخت خمس لطمه‌ای نزند خمس دارد.", { cap: "need" }],
      profit: [F, "Capital is liable, except the part whose profits are spent on living costs.", "سرمایه خمس دارد، مگر مقداری که سود آن صرف مخارج زندگی می‌شود.", { cap: "profit" }]
    },
    "KH-GAIN-TRADE": {
      year: [F, "If goods held for trade have risen in price and could be sold by the end of the year, the rise is liable then, even unsold. A rise that is gone again before the year ends isn't.", "اگر قیمت کالای تجارت بالا رفته و تا آخر سال قابل فروش باشد، افزایش آن حتی بدون فروش خمس دارد. افزایشی که پیش از پایان سال از بین برود خمس ندارد."],
      infl: [F, "If goods held for trade have risen in price and a buyer can be found, the rise is liable at the end of the year. What is only inflation isn't counted. If they can't be sold yet, the gain belongs to the year of sale.", "اگر قیمت کالای تجارت بالا رفته و مشتری داشته باشد، افزایش آن در آخر سال خمس دارد. مقدار تورم حساب نمی‌شود. اگر فعلاً فروش نرود، سود آن از درآمد سال فروش است.", { infl: "out" }],
      sale: [F, "A rise in price isn't liable until the thing is sold. Then the gain is income of that year.", "افزایش قیمت تا فروش خمس ندارد. پس از فروش، سود آن از درآمد همان سال است.", { when: "sale" }]
    },
    "KH-GAIN-KEEP": {
      rise: [F, "If something that isn't a living cost rises in value, the rise is liable, even if the thing itself isn't, such as an inheritance or something khums was paid on.", "اگر قیمت مالی که از مؤونه نیست بالا رود، افزایش آن خمس دارد، حتی اگر خود مال خمس نداشته یا خمسش داده شده باشد.", { rise: "yes" }],
      bought: [F, "Something kept and not traded isn't valued each year. If it was bought, the gain is income when it is sold. If it was inherited or a gift that wasn't liable, the gain isn't.", "مالی که برای تجارت نیست هر سال قیمت‌گذاری نمی‌شود. اگر خریداری شده باشد سودش هنگام فروش درآمد است و اگر ارث یا هدیهٔ بدون خمس باشد خمس ندارد."],
      all: [F, "Something kept and not traded isn't valued each year. When it is sold, the gain is income, also if it was inherited.", "مالی که برای تجارت نیست هر سال قیمت‌گذاری نمی‌شود. هنگام فروش، افزایش آن درآمد است، حتی اگر ارث باشد."],
      none: [F, "A rise in the value of something inherited or given isn't liable, even on sale, unless it was kept to trade or to gain value.", "افزایش قیمت ارث و هدیه، حتی هنگام فروش، خمس ندارد، مگر برای تجارت یا افزایش قیمت نگه داشته شده باشد."],
      sold: [F, "Something kept and not traded isn't valued each year. The gain is income in the year it is sold.", "مالی که برای تجارت نیست هر سال قیمت‌گذاری نمی‌شود و سود آن درآمد سال فروش است."]
    },
    "KH-RECEIVABLE": {
      std: [F, "Income that others owe you counts once you can collect it.", "درآمدی که از دیگران طلب دارید، هرگاه قابل وصول باشد حساب می‌شود."],
      received: [F, "Money owed to you is liable when you receive it, not before.", "طلب هنگام دریافت خمس دارد، نه پیش از آن.", { when: "received" }],
      prec: [W, "By obligatory precaution, money owed to you that can be collected is counted.", "بنا بر احتیاط واجب، طلب قابل وصول حساب می‌شود."]
    },
    "KH-DEBT": {
      deduct: [F, "A debt taken for this year's living costs comes off the year's income, even if it isn't repaid yet.", "قرضی که برای مخارج همین سال گرفته شده از درآمد سال کم می‌شود، حتی اگر هنوز پرداخت نشده باشد.", { lasting: "no" }],
      paid: [F, "An unpaid debt isn't taken off. What is repaid during the year out of its income is already spent, so no khums is owed on it.", "بدهی پرداخت‌نشده کم نمی‌شود. آنچه در بین سال از درآمد پرداخت شود خمس ندارد.", { mode: "paid" }],
      after: [F, "A debt for living costs comes off only if it was taken after the profit was made. An earlier one may be repaid during the year from that year's income.", "قرض مخارج زندگی فقط اگر پس از به دست آمدن سود گرفته شده باشد کم می‌شود. قرض پیشین را می‌توان در بین سال از درآمد آن پرداخت.", { mode: "after", lasting: "no" }]
    },
    "KH-LOSS": {
      same: [X, "A loss may be made up only from profit in the same line of business.", "ضرر فقط از سود همان رشتهٔ کسب جبران می‌شود.", { scope: "same" }],
      all: [F, "All sources of income are added up together, so a loss in one is made up from another.", "همهٔ درآمدها یک‌جا حساب می‌شود و ضرر یک رشته از رشتهٔ دیگر جبران می‌شود.", { scope: "all" }]
    },
    "KH-DEBT-ASSET": { std: [F, "Something bought on credit that isn't a living cost becomes liable as its price is repaid from income.", "چیزی که نسیه یا با وام خریده شده و از مؤونه نیست، به نسبت پرداخت بها از درآمد خمس دارد."] },
    "KH-PAST": { std: [F, "Someone who hasn't paid for years owes khums on what was bought from income and wasn't needed. Things that were needed and bought in the year the money was earned aren't liable.", "کسی که سال‌ها خمس نداده، باید خمس آنچه را از درآمد خریده و نیاز نداشته بدهد. آنچه نیاز داشته و در همان سال درآمد خریده خمس ندارد."] },
    "KH-PAST-DOUBT": { std: [W, "Where it isn't known if khums was due, settle with a qualified jurist or his representative.", "در موارد مشکوک با مجتهد جامع‌الشرایط یا وکیل او مصالحه شود."] },
    "KH-DELAY": { std: [F, "Once the year has passed, khums has to be paid without delay, unless a qualified jurist allows time.", "پس از گذشت سال، خمس باید بدون تأخیر پرداخت شود، مگر با اجازهٔ مجتهد."] },
    "KH-INKIND": { std: [F, "Khums can be paid from the thing itself or as its value in money.", "خمس را می‌توان از خود مال یا به قیمت آن به پول داد."] },
    "KH-YEAR-JOB": {
      work: [F, "The year of someone with work begins when they start to work.", "سال کسی که شغل دارد از شروع به کار حساب می‌شود.", { start: "work" }],
      profit: [F, "The year begins with the first profit or income, not with the first day of work.", "سال از اولین سود یا درآمد شروع می‌شود، نه از روز شروع به کار.", { start: "profit" }],
      kind: [F, "The year begins on the first day of work for a worker or employee, with the first sale or income for a trader, and with the harvest for a farmer.", "سال برای کارگر و کارمند از اولین روز کار یا درآمد، برای کاسب از شروع کسب و برای کشاورز از برداشت محصول است.", { start: "either" }]
    },
    "KH-YEAR-NOJOB": {
      each: [F, "For income that comes by chance to someone without work, the year runs from the day it was received.", "برای کسی که شغل ندارد و اتفاقاً سودی می‌برد، سال از روز به دست آمدن آن حساب می‌شود."],
      one: [F, "One year covers all of a person's income. It runs from the first of it.", "یک سال برای همهٔ درآمدهای شخص کافی است و از اولین درآمد شروع می‌شود.", { nojob: "one" }]
    },
    "KH-YEAR-CAL": {
      any: [F, "A lunar or a solar year may be used.", "سال قمری یا شمسی هر دو جایز است."],
      lunar: [F, "The year is a lunar one.", "سال خمسی قمری است.", { cal: "lunar" }],
      lunarprec: [W, "By obligatory precaution the year is a lunar one.", "بنا بر احتیاط واجب سال خمسی قمری است.", { cal: "lunar" }]
    },
    "KH-SPLIT": {
      imam: [F, "Khums has two halves. The Imam's share goes to a qualified jurist or is used with his permission. The sayyids' share may be given to them directly.", "خمس دو نصف است. سهم امام به مجتهد جامع‌الشرایط داده یا با اجازهٔ او مصرف می‌شود. سهم سادات را می‌توان مستقیم به آنان داد.", { perm: "imam" }],
      both: [F, "Khums has two halves, the Imam's share and the sayyids' share. Both go to a qualified jurist or are used with his permission.", "خمس دو نصف است: سهم امام و سهم سادات. هر دو به مجتهد جامع‌الشرایط داده یا با اجازهٔ او مصرف می‌شود.", { perm: "both" }],
      prec: [X, "Khums has two halves. The Imam's share needs a qualified jurist's permission. By obligatory precaution so does the sayyids' share.", "خمس دو نصف است. سهم امام با اجازهٔ مجتهد جامع‌الشرایط مصرف می‌شود و سهم سادات نیز بنا بر احتیاط واجب.", { perm: "both" }],
      given: [F, "Khums has two halves. Both need the jurist's permission. For the sayyids' share he has given it to everyone who follows him, so it may be given directly to those who qualify.", "خمس دو نصف است و هر دو به اجازهٔ مجتهد نیاز دارد. ایشان برای سهم سادات به همهٔ مقلدان اجازه داده‌اند، پس می‌توان آن را مستقیم به مستحق داد.", { perm: "imam" }]
    },
    "KH-SADAT": { std: [F, "The sayyids' share goes to sayyids who are poor, orphaned and poor, or stranded on a journey. No one gets more than a year's costs.", "سهم سادات به سید فقیر، یتیم فقیر یا در سفر درمانده می‌رسد و به کسی بیش از مخارج یک سال داده نمی‌شود."] },

    "ZK-ITEMS": {
      nine: [F, "Zakat is obligatory on nine things: wheat, barley, dates, raisins, gold and silver coins, camels, cattle and sheep.", "زکات در نه چیز واجب است: گندم، جو، خرما، کشمش، سکهٔ طلا و نقره، شتر، گاو و گوسفند."],
      money: [X, "Zakat is obligatory on nine things: wheat, barley, dates, raisins, gold and silver coins, camels, cattle and sheep. By obligatory precaution it also applies to today's money if it meets the conditions for coins.", "زکات در نه چیز واجب است: گندم، جو، خرما، کشمش، طلا، نقره، شتر، گاو و گوسفند. بنا بر احتیاط واجب، پول رایج امروز نیز اگر شرایط طلا و نقره را داشته باشد زکات دارد.", { cash: "prec" }],
      wide: [X, "The well-known nine things owe zakat. He also advises it, by precaution, on other grains that are measured or weighed, on today's money kept for a year and on goods held for trade.", "نه چیز معروف زکات دارد. ایشان بنا بر احتیاط، زکات دیگر حبوبات پیمانه‌ای و وزنی، پول رایجی که یک سال نگه داشته شود و کالای تجارت را نیز توصیه می‌کند.", { trade: "prec", cash: "prec" }]
    },
    "ZK-TRADE": { rec: [REC, "Zakat on goods held for trade is recommended, not obligatory.", "زکات مال‌التجاره مستحب است، نه واجب."] },
    "ZK-YEAR": { std: [F, "Animals, gold and silver owe zakat when eleven full lunar months have passed and the twelfth begins.", "زکات چهارپایان، طلا و نقره پس از گذشت یازده ماه قمری و ورود به ماه دوازدهم واجب می‌شود."], twelve: [F, "Animals, gold and silver owe zakat after twelve lunar months of ownership. From the start of the twelfth the owner may not use them up to avoid it.", "زکات چهارپایان، طلا و نقره پس از دوازده ماه قمری مالکیت واجب است و از آغاز ماه دوازدهم نمی‌توان آن را از بین برد.", { months: 12 }], prec: [W, "Animals, gold and silver owe zakat, by obligatory precaution, from the start of the twelfth lunar month.", "زکات چهارپایان، طلا و نقره بنا بر احتیاط واجب از آغاز ماه دوازدهم قمری واجب می‌شود."] },
    "ZK-OWNER": { std: [F, "Zakat is owed by an owner who is adult, sane and able to use the property.", "زکات بر مالکی واجب است که بالغ و عاقل باشد و بتواند در مال تصرف کند."] },
    "ZK-CROP-NISAB": { std: [F, "The minimum for crops is about 847 kg of dried weight.", "نصاب غلات حدود ۸۴۷ کیلوگرم وزن خشک است.", {}, { "crops.min": 847 }] },
    "ZK-CROP-RATE": {
      std: [F, "One tenth for crops watered by rain, rivers or ground moisture, and one twentieth for crops watered with pumps or buckets. If both are used alike, half is counted at each rate, which makes 7.5%.", "یک‌دهم برای زراعتی که با باران، نهر یا رطوبت زمین آبیاری شود و یک‌بیستم برای آبیاری با پمپ یا دلو. اگر هر دو یکسان باشد، نیمی با هر نرخ حساب می‌شود که ۷٫۵ درصد است.", {}, { "crops.natural": 0.1, "crops.pumped": 0.05, "crops.both": 0.075 }]
    },
    "ZK-CROP-COST": {
      none: [F, "What was spent on growing the crop isn't taken off.", "مخارج زراعت از حاصل کم نمی‌شود.", { cost: "none" }],
      noneprec: [W, "By obligatory precaution, what was spent on growing the crop isn't taken off.", "بنا بر احتیاط واجب، مخارج زراعت از حاصل کم نمی‌شود.", { cost: "none" }],
      deduct: [F, "What was spent on growing the crop is taken off first. Zakat is owed if what is left reaches the minimum.", "مخارج زراعت ابتدا کم می‌شود و اگر باقی‌مانده به نصاب برسد زکات دارد.", { cost: "deduct" }],
      after: [F, "The whole harvest is measured against the minimum. Then the growing costs are taken off, and zakat is paid on the rest.", "نصاب با کل حاصل سنجیده می‌شود، سپس مخارج زراعت کم و زکات باقی‌مانده داده می‌شود.", { cost: "after" }]
    },
    "ZK-GOLD": { std: [F, "Gold coins: 15 common mithqals (about 69 g), and then every further 3. One fortieth is paid.", "سکهٔ طلا: ۱۵ مثقال معمولی (حدود ۶۹ گرم) و سپس هر ۳ مثقال بیشتر. یک‌چهلم داده می‌شود.", {}, { "metal.gold.first": 69120, "metal.gold.step": 13824 }] },
    "ZK-SILVER": { std: [F, "Silver coins: 105 common mithqals (about 484 g), and then every further 21. One fortieth is paid.", "سکهٔ نقره: ۱۰۵ مثقال معمولی (حدود ۴۸۴ گرم) و سپس هر ۲۱ مثقال بیشتر. یک‌چهلم داده می‌شود.", {}, { "metal.silver.first": 483840, "metal.silver.step": 96768 }] },
    "ZK-COIN": {
      none: [F, "Only coins that people use as money owe zakat. Jewellery, bars and coins out of use don't.", "فقط سکه‌ای که با آن معامله رایج باشد زکات دارد. زیورآلات، شمش و سکهٔ غیررایج زکات ندارد.", { worn: "no" }, { zakatPart: 40 }],
      prec: [X, "Only coins that people use as money owe zakat. If such coins are worn as ornaments, zakat is an obligatory precaution.", "فقط سکه‌ای که با آن معامله رایج باشد زکات دارد. اگر همان سکه زیور شود، زکات آن احتیاط واجب است.", {}, { zakatPart: 40 }],
      yes: [F, "Only coins that people use as money owe zakat, also when they are worn as ornaments but still in use as money.", "فقط سکه‌ای که با آن معامله رایج باشد زکات دارد، حتی اگر زیور شود ولی هنوز رایج باشد.", { worn: "yes" }, { zakatPart: 40 }],
      plain: [F, "Gold and silver owe zakat only as coins that people use as money.", "طلا و نقره فقط اگر سکهٔ رایج باشد زکات دارد.", { worn: "?" }, { zakatPart: 40 }]
    },
    "ZK-CAMEL": { std: [F, "Camels have twelve minimums. From 5 to 25, one sheep for every five. From 26, a camel whose age depends on the number. From 121, one for every 40 or 50.", "شتر دوازده نصاب دارد. از ۵ تا ۲۵ برای هر پنج شتر یک گوسفند، از ۲۶ شتری که سن آن به تعداد بستگی دارد و از ۱۲۱ برای هر ۴۰ یا ۵۰ شتر یکی."] },
    "ZK-COW": {
      male: [X, "From 30 cattle, a calf in its second year, a male one by obligatory precaution. From 40, a female calf in its third year. From 60, counted in thirties and forties.", "از ۳۰ گاو، گوسالهٔ داخل سال دوم که بنا بر احتیاط واجب نر باشد. از ۴۰، گوسالهٔ مادهٔ داخل سال سوم. از ۶۰ سی‌تایی و چهل‌تایی حساب می‌شود."],
      isMale: [F, "From 30 cattle, a male calf in its second year. From 40, a female calf in its third year. From 60, counted in thirties and forties.", "از ۳۰ گاو، گوسالهٔ نر داخل سال دوم. از ۴۰، گوسالهٔ مادهٔ داخل سال سوم. از ۶۰ سی‌تایی و چهل‌تایی حساب می‌شود.", { calf: "fixed" }],
      either: [F, "From 30 cattle, a calf in its second year. From 40, a female calf in its third year. From 60, counted in thirties and forties.", "از ۳۰ گاو، گوسالهٔ داخل سال دوم. از ۴۰، گوسالهٔ مادهٔ داخل سال سوم. از ۶۰ سی‌تایی و چهل‌تایی حساب می‌شود.", { calf: "either" }],
      third: [F, "From 30 cattle, a calf in its third year. From 40, a female calf that has entered its third year or is older, as he sets it. From 60, counted in thirties and forties.", "از ۳۰ گاو، گوسالهٔ داخل سال سوم و از ۴۰ گوسالهٔ ماده به سنی که ایشان تعیین کرده است. از ۶۰ سی‌تایی و چهل‌تایی حساب می‌شود.", { calf: "third" }]
    },
    "ZK-SHEEP": { std: [F, "Sheep and goats: one from 40, two from 121, three from 201, four from 301, and from 400 one for every hundred.", "گوسفند و بز: از ۴۰ یک رأس، از ۱۲۱ دو، از ۲۰۱ سه، از ۳۰۱ چهار و از ۴۰۰ به بالا برای هر صد رأس یک رأس."] },
    "ZK-GRAZE": {
      std: [F, "Only animals that graze on open pasture all year and aren't used for work owe zakat.", "فقط چهارپایانی زکات دارند که همهٔ سال در چراگاه طبیعی بچرند و بیکار باشند."],
      paid: [F, "Only animals that graze on open pasture all year and aren't used for work owe zakat. Open pasture that was paid for counts as grazing.", "فقط چهارپایانی زکات دارند که همهٔ سال در چراگاه طبیعی بچرند و بیکار باشند. چراگاه طبیعیِ خریده یا اجاره‌شده نیز چریدن حساب می‌شود.", { rented: "yes" }],
      rentprec: [X, "Only animals that graze on open pasture all year and aren't used for work owe zakat. On pasture that was bought or rented, it is an obligatory precaution.", "فقط چهارپایانی زکات دارند که همهٔ سال در چراگاه طبیعی بچرند و بیکار باشند. در چراگاه خریده یا اجاره‌شده احتیاط واجب است.", { rented: "prec" }],
      fed: [X, "Animals that aren't used for work owe zakat when they graze. By obligatory precaution, animals fed by the owner owe it too.", "چهارپایان بیکار اگر بچرند زکات دارند و بنا بر احتیاط واجب، چهارپایانی که مالک علوفه می‌دهد نیز زکات دارند.", { fed: "prec", rented: "yes" }],
      work: [F, "Animals that graze on open pasture all year owe zakat. He doesn't accept the common condition that they must not be working animals.", "چهارپایانی که همهٔ سال در چراگاه طبیعی بچرند زکات دارند. ایشان شرط مشهورِ بیکار بودن را نمی‌پذیرد.", { work: "ok" }]
    },

    "FT-WHO": { std: [F, "Someone who can cover a year's costs pays for themselves and for everyone who is their dependant at sunset before Eid. Someone who can't doesn't owe it.", "کسی که مخارج سال خود را دارد، برای خود و هر کس که هنگام غروب شب عید نان‌خور اوست فطره می‌دهد. کسی که ندارد بر او واجب نیست."] },
    "FT-FOOD": { std: [F, "One sa', about 3 kg, of a staple food such as wheat or rice for each person, or its price.", "برای هر نفر یک صاع، حدود ۳ کیلوگرم، از خوراک رایج مانند گندم یا برنج، یا قیمت آن.", {}, { fitraKg: 3 }] },
    "FT-GUEST": {
      no: [F, "A guest who arrives before sunset and counts as the host's dependant is the host's to pay for. A guest who arrives after sunset, or is only invited for iftar, isn't.", "فطرهٔ مهمانی که پیش از غروب برسد و نان‌خور میزبان حساب شود بر میزبان است. مهمانی که پس از غروب برسد یا فقط برای افطار دعوت شده باشد بر او نیست.", { late: "no" }],
      prec: [X, "A guest who arrives before sunset and counts as the host's dependant is the host's to pay for. For one who arrives after sunset the host pays by obligatory precaution.", "فطرهٔ مهمانی که پیش از غروب برسد و نان‌خور میزبان حساب شود بر میزبان است. برای مهمانی که پس از غروب برسد، میزبان بنا بر احتیاط واجب می‌دهد."]
    },
    "FT-TIME": {
      std: [X, "Someone who prays the Eid prayer pays or sets it aside before it. Otherwise it can wait until noon of Eid day.", "کسی که نماز عید می‌خواند پیش از نماز بدهد یا کنار بگذارد و دیگران تا ظهر روز عید فرصت دارند."],
      early: [X, "It may be paid during Ramadan. At the latest it is paid before the Eid prayer, or by noon of Eid day if you don't pray it.", "می‌توان آن را در ماه رمضان داد. آخرین وقت، پیش از نماز عید یا برای کسی که نماز عید نمی‌خواند ظهر روز عید است."],
      noon: [F, "The time for it is up to noon of Eid day.", "وقت آن تا ظهر روز عید فطر است."]
    },
    "FT-SAYYID": { std: [F, "Someone who isn't a sayyid can't give fitra to a sayyid.", "غیر سید نمی‌تواند به سید فطره بدهد."] },

    "KF-RAMADAN": {
      std: [F, "For each day of Ramadan broken on purpose: fast two months in a row or feed sixty poor people. The choice is yours.", "برای هر روز ماه رمضان که عمداً باطل شود: دو ماه روزهٔ پی‌درپی یا طعام به شصت فقیر، به انتخاب خود.", {}, { "kaf.ramadan.feed": 60, "kaf.ramadan.fast": 60, "kaf.ramadan.free": 1 }]
    },
    "KF-LATEQADA": { std: [F, "For breaking a Ramadan make-up fast after noon: feed ten poor people one mudd each, or if that isn't possible fast three days.", "برای باطل کردن روزهٔ قضای رمضان بعد از ظهر: طعام به ده فقیر، هر کدام یک مد، و اگر نتواند سه روز روزه.", {}, { "kaf.qada.feed": 10, "kaf.qada.then": 3 }] },
    "KF-VOW": {
      sixty: [F, "For breaking a vow: feed sixty poor people or fast two months in a row.", "برای شکستن نذر: طعام به شصت فقیر یا دو ماه روزهٔ پی‌درپی.", {}, { "kaf.vow.feed": 60, "kaf.vow.fast": 60, "kaf.vow.free": 1 }],
      oath: [F, "For breaking a vow: feed or clothe ten poor people, or if that isn't possible fast three days.", "برای شکستن نذر: طعام یا پوشاک به ده فقیر، و اگر نتواند سه روز روزه.", {}, { "kaf.vow.feed": 10, "kaf.vow.clothe": 10, "kaf.vow.then": 3 }]
    },
    "KF-COVENANT": { std: [F, "For breaking a covenant with God: feed sixty poor people or fast two months in a row.", "برای شکستن عهد با خدا: طعام به شصت فقیر یا دو ماه روزهٔ پی‌درپی.", {}, { "kaf.covenant.feed": 60, "kaf.covenant.fast": 60, "kaf.covenant.free": 1 }] },
    "KF-FOOD": { std: [F, "Each poor person gets one mudd of food, about 750 g.", "به هر فقیر یک مد طعام، حدود ۷۵۰ گرم، داده می‌شود.", {}, { mudd: 0.75 }] },
    "KF-UNABLE": { forgive: [F, "Someone who can't do any of it asks God's forgiveness.", "کسی که هیچ‌کدام را نمی‌تواند، از خدا آمرزش می‌خواهد."] },
    "FD-FOOD": { std: [F, "One mudd of food, about 750 g, for each day.", "برای هر روز یک مد طعام، حدود ۷۵۰ گرم.", {}, { mudd: 0.75 }] },
    "FD-OLD": { std: [F, "An old person for whom fasting is hard may leave it and gives one mudd of food for each day.", "سالخورده‌ای که روزه برایش سخت است می‌تواند نگیرد و برای هر روز یک مد طعام بدهد."] },
    "FD-THIRST": { std: [F, "Someone with an illness of constant thirst for whom fasting is hard may leave it and gives one mudd of food for each day.", "کسی که بیماری تشنگی دارد و روزه برایش سخت است می‌تواند نگیرد و برای هر روز یک مد طعام بدهد."] },
    "FD-PREG": { std: [F, "A woman close to giving birth whose fast would harm the child doesn't fast. She gives one mudd for each day and makes the days up.", "زنی که زایمانش نزدیک است و روزه برای فرزندش ضرر دارد روزه نمی‌گیرد، برای هر روز یک مد می‌دهد و قضا می‌کند."] },
    "FD-NURSE": { std: [F, "A nursing mother with little milk whose fast would harm the child doesn't fast. She gives one mudd for each day and makes the days up.", "مادر شیرده کم‌شیر که روزه برای فرزندش ضرر دارد روزه نمی‌گیرد، برای هر روز یک مد می‌دهد و قضا می‌کند."] },
    "FD-ILLNESS": { std: [F, "If an illness lasts until the next Ramadan, the days aren't made up. One mudd is given for each.", "اگر بیماری تا رمضان بعد طول بکشد، قضا ندارد و برای هر روز یک مد داده می‌شود."] },
    "FD-OTHER": { std: [W, "If another excuse such as travel lasts until the next Ramadan, the days are made up, and by precaution one mudd is given for each.", "اگر عذر دیگری مانند سفر تا رمضان بعد بماند، قضا لازم است و بنا بر احتیاط برای هر روز یک مد داده می‌شود."] },
    "FD-DELAY": { std: [F, "If the days could have been made up before the next Ramadan and weren't, they are made up and one mudd is given for each.", "اگر ممکن بوده تا رمضان بعد قضا شود و نشده، قضا می‌شود و برای هر روز یک مد داده می‌شود."] }
  };
  // Mahr, khul' and blood money: each scholar's position is put together from its parts. Nothing is said about a part we didn't find.
  var PART = { mahr: ["Mahr", "مهریه"], khul: ["A khul' payment", "عوض طلاق خلع"], blood: ["Blood money", "دیه"] }, SAY = { no: ["isn't liable", "خمس ندارد"], yes: ["is liable if left over after the year's costs", "اگر از مخارج سال زیاد بیاید خمس دارد"], over: ["isn't liable as far as it suits the person's standing. The part above that is", "تا حد شأن خمس ندارد و مازاد آن خمس دارد"] };
  TEXT["KH-TOOLS"] = TEXT["KH-CAPITAL"];
  function exempt(o) {
    var k = Object.keys(PART).filter(function (x) { return o[x]; }), say = function (n) { return k.map(function (x) { return PART[x][n] + " " + SAY[o[x]][n] + "."; }).join(" "); }, all = {};
    Object.keys(PART).forEach(function (x) { all[x] = o[x] || "?"; }); return [F, say(0), say(1), all];
  }
  var NUM = function (o) { return { params: o }; }, N = function (en, fa, o) { return Object.assign({ note: en, noteFa: fa }, o || {}); };
  var EX = function (o) { return { text: exempt(o) }; };

  var PACKS = {
    hakim: [
      ["KH-INCOME", "std", "hakim", "Khums, item 7"], ["KH-INCIDENTAL", "yes", "hakim", "Khums, item 7; 26"], ["KH-EXEMPT", "", "hakim", "Khums, item 7", EX({ mahr: "yes", khul: "yes" })], ["KH-INHERIT", "liable", "hakim", "Khums, item 7"],
      ["KH-LIVING", "std", "hakim", "36–41, 43–44"], ["KH-EXCESS", "std", "hakim", "36–40"], ["KH-WORKCOST", "std", "hakim", "47–48"], ["KH-UNUSED", "std", "hakim", "53"], ["KH-HOMEBUILD", "no", "hakim", "57"],
      ["KH-CAPITAL", "all", "hakim", "42"], ["KH-TOOLS", "all", "hakim", "42"], ["KH-GAIN-TRADE", "sale", "hakim", "32"], ["KH-GAIN-KEEP", "bought", "hakim", "32"], ["KH-RECEIVABLE", "std", "hakim", "67"],
      ["KH-DEBT", "deduct", "hakim", "45", N("Debts from earlier years come off only once they are paid.", "بدهی سال‌های پیش فقط پس از پرداخت کم می‌شود.")], ["KH-DEBT-ASSET", "std", "hakim", "46, 65"], ["KH-LOSS", "all", "hakim", "59–60"],
      ["KH-PAST", "std", "hakim", "63–64"], ["KH-DELAY", "std", "hakim", "70"], ["KH-INKIND", "std", "hakim", "72"], ["KH-YEAR-JOB", "profit", "hakim", "49"], ["KH-YEAR-NOJOB", "one", "hakim", "49"], ["KH-YEAR-CAL", "lunar", "hakim", "50", N("If a solar year was used, settle the difference with a jurist.", "اگر سال شمسی به کار رفته، تفاوت آن با مجتهد مصالحه شود.")],
      ["KH-SPLIT", "given", "hakim", "82–84"], ["KH-SADAT", "std", "hakim", "82"],
      ["ZK-ITEMS", "nine", "hakim", "Zakat, second topic"], ["ZK-TRADE", "rec", "hakim", "Zakat, second topic"], ["ZK-OWNER", "std", "hakim", "Zakat, first topic"], ["ZK-YEAR", "std", "hakim", "Zakat, 8"],
      ["ZK-CROP-NISAB", "std", "hakim", "Zakat, before 23", { params: { "crops.min": 1044.25 }, text: [F, "The minimum for crops is about 1,044.25 kg of dried weight.", "نصاب غلات حدود ۱۰۴۴٫۲۵ کیلوگرم وزن خشک است.", {}] }], ["ZK-CROP-RATE", "std", "hakim", "Zakat, 34"], ["ZK-CROP-COST", "none", "hakim", "Zakat, 31"],
      ["ZK-GOLD", "std", "hakim", "Zakat, 5", { params: { "metal.gold.first": 85000, "metal.gold.step": 17000 }, text: [F, "Gold coins: 20 dinars of 4.25 g (85 g), and then every further 4 (17 g). One fortieth is paid.", "سکهٔ طلا: ۲۰ دینار ۴٫۲۵ گرمی (۸۵ گرم) و سپس هر ۴ دینار بیشتر (۱۷ گرم). یک‌چهلم داده می‌شود.", {}] }],
      ["ZK-SILVER", "std", "hakim", "Zakat, 5", { params: { "metal.silver.first": 595000, "metal.silver.step": 119000 }, text: [F, "Silver coins: 200 dirhams of 2.975 g (595 g), and then every further 40 (119 g). One fortieth is paid.", "سکهٔ نقره: ۲۰۰ درهم ۲٫۹۷۵ گرمی (۵۹۵ گرم) و سپس هر ۴۰ درهم بیشتر (۱۱۹ گرم). یک‌چهلم داده می‌شود.", {}] }],
      ["ZK-COIN", "none", "hakim", "Zakat, 7"], ["ZK-CAMEL", "std", "hakim", "Zakat, 10"], ["ZK-COW", "male", "hakim", "Zakat, 13"], ["ZK-SHEEP", "std", "hakim", "Zakat, 15"], ["ZK-GRAZE", "paid", "hakim", "Zakat, 19–20"],
      ["FT-WHO", "std", "hakim", "Fitra, 94–98"], ["FT-GUEST", "no", "hakim", "Fitra, 98"], ["FT-FOOD", "std", "hakim", "Fitra, 107, 109", { params: { fitraKg: 3.48 }, text: [F, "One sa', about 3.48 kg, of a staple food for each person, or its price.", "برای هر نفر یک صاع، حدود ۳٫۴۸ کیلوگرم، از خوراک رایج، یا قیمت آن.", {}] }], ["FT-TIME", "early", "hakim", "Fitra, 110–112"], ["FT-SAYYID", "std", "hakim", "Fitra, 118"],
      ["KF-RAMADAN", "std", "hakim", "Fasting, 46–47"], ["KF-LATEQADA", "std", "hakim", "Fasting, 48"], ["KF-UNABLE", "forgive", "hakim", "Fasting, 52"], ["KF-FOOD", "std", "hakim", "Fasting, 48, 62–64", { params: { mudd: 0.87 }, text: [F, "Each poor person gets one mudd of food, about 870 g.", "به هر فقیر یک مد طعام، حدود ۸۷۰ گرم، داده می‌شود.", {}] }],
      ["FD-FOOD", "std", "hakim", "Fasting, 97–98", { params: { mudd: 0.87 }, text: [F, "One mudd of food, about 870 g, for each day.", "برای هر روز یک مد طعام، حدود ۸۷۰ گرم.", {}] }], ["FD-OLD", "std", "hakim", "Fasting, before 97"], ["FD-THIRST", "std", "hakim", "Fasting, before 97"], ["FD-PREG", "std", "hakim", "Fasting, before 97"], ["FD-NURSE", "std", "hakim", "Fasting, before 97"], ["FD-DELAY", "std", "hakim", "Fasting, 105"]
    ],
    fayyad: [
      ["KH-INCOME", "std", "fayyad", "Khums, heading 7"], ["KH-INCIDENTAL", "yes", "fayyad", "Khums, heading 7"], ["KH-EXEMPT", "", "fayyad", "Khums, heading 7", EX({ mahr: "over", khul: "yes" })], ["KH-INHERIT", "liable", "fayyad", "Khums, heading 7"],
      ["KH-LIVING", "std", "fayyad", "Khums, 132, 135"], ["KH-EXCESS", "std", "fayyad", "Khums, 132, 135"], ["KH-UNUSED", "std", "fayyad", "Khums, 138, 161"], ["KH-HOMEBUILD", "only", "fayyad", "Khums, 143"], ["KH-CAPITAL", "need", "fayyad", "Khums, 134"], ["KH-TOOLS", "need", "fayyad", "Khums, 134"],
      ["KH-GAIN-TRADE", "year", "fayyad", "Khums, 128, 130–131"], ["KH-GAIN-KEEP", "bought", "fayyad", "Khums, 128"], ["KH-DEBT", "paid", "fayyad", "Khums, 146, 161–162", { cls: W }], ["KH-LOSS", "same", "fayyad", "Khums, 147–148", N("The loss has to come at the same time as the profit or after it.", "ضرر باید همراه سود یا پس از آن باشد.")],
      ["KH-PAST", "std", "fayyad", "Khums, 159"], ["KH-YEAR-JOB", "profit", "fayyad", "Khums, 133"], ["KH-YEAR-NOJOB", "one", "fayyad", "Khums, 133"], ["KH-YEAR-CAL", "any", "fayyad", "Khums, 160"], ["KH-SPLIT", "both", "fayyad", "Khums, 175, 180–181"], ["KH-SADAT", "std", "fayyad", "Khums, 175–176"],
      ["ZK-ITEMS", "nine", "fayyad", "Zakat, second topic"], ["ZK-TRADE", "rec", "fayyad", "Zakat, second topic"], ["ZK-OWNER", "std", "fayyad", "Zakat, first topic"], ["ZK-YEAR", "std", "fayyad", "Zakat, first section"], ["ZK-CROP-NISAB", "std", "fayyad", "Zakat, 30"], ["ZK-CROP-RATE", "std", "fayyad", "Zakat, 35"], ["ZK-CROP-COST", "none", "fayyad", "Zakat, 37"],
      ["ZK-GOLD", "std", "fayyad", "Zakat, section on coins"], ["ZK-SILVER", "std", "fayyad", "Zakat, section on coins"], ["ZK-COIN", "none", "fayyad", "Zakat, section on coins"], ["ZK-CAMEL", "std", "fayyad", "Zakat, section on livestock"], ["ZK-COW", "isMale", "fayyad", "Zakat, section on livestock"], ["ZK-SHEEP", "std", "fayyad", "Zakat, section on livestock"], ["ZK-GRAZE", "std", "fayyad", "Zakat, section on livestock"],
      ["FT-WHO", "std", "fayyad", "Fitra, before 84"], ["FT-GUEST", "prec", "fayyad", "Fitra, 84"], ["FT-FOOD", "std", "fayyad", "Fitra, 89–90"], ["FT-TIME", "early", "fayyad", "Fitra, 91"], 
      ["KF-RAMADAN", "std", "fayyad1", "1028"], ["KF-LATEQADA", "std", "fayyad1", "1028"], ["KF-FOOD", "std", "fayyad1", "1028"], ["FD-FOOD", "std", "fayyad1", "1076–1077"], ["FD-OLD", "std", "fayyad1", "Who may leave the fast"], ["FD-THIRST", "std", "fayyad1", "Who may leave the fast"], ["FD-ILLNESS", "std", "fayyad1", "1076"], ["FD-DELAY", "std", "fayyad1", "1076"]
    ],
    vahid: [
      ["KH-INCOME", "std", "vahid", "1769"], ["KH-INCIDENTAL", "notable", "vahid", "1770"], ["KH-EXEMPT", "", "vahid", "1771", EX({ mahr: "no", khul: "no" })], ["KH-INHERIT", "liable", "vahid", "1771–1772"], ["KH-LIVING", "std", "vahid", "1792–1795"], ["KH-EXCESS", "std", "vahid", "1792"], ["KH-WORKCOST", "std", "vahid", "1791"], ["KH-UNUSED", "std", "vahid", "1797"],
      ["KH-CAPITAL", "all", "pors", "Questions 76, 89", N("If paying would leave you without a livelihood, arrange time with a jurist.", "اگر پرداخت آن مانع امرار معاش شود، با مجتهد دست‌گردان کنید.")], ["KH-GAIN-TRADE", "year", "vahid", "1785–1786"], ["KH-GAIN-KEEP", "bought", "vahid", "1787"], ["KH-DEBT", "after", "vahid", "1803–1805"], ["KH-LOSS", "same", "vahid", "1801", N("The loss may be made up from profit made before it. We found no ruling on other lines of business.", "ضرر از سودی که پیش از آن به دست آمده جبران می‌شود. حکم رشته‌های دیگر را نیافتیم.")],
      ["KH-PAST", "std", "vahid", "1813, 1815"], ["KH-PAST-DOUBT", "std", "vahid", "1815"], ["KH-DELAY", "std", "vahid", "1807–1808"], ["KH-INKIND", "std", "vahid", "1806"], ["KH-YEAR-JOB", "profit", "vahid", "1782"], ["KH-YEAR-NOJOB", "each", "vahid", "1782"], ["KH-YEAR-CAL", "lunarprec", "vahid", "1783"], ["KH-SPLIT", "prec", "vahid", "1852"], ["KH-SADAT", "std", "vahid", "1852–1862"],
      ["ZK-ITEMS", "nine", "vahid", "1870"], ["ZK-TRADE", "rec", "vahid", "1871"], ["ZK-OWNER", "std", "vahid", "1872, 1878"], ["ZK-YEAR", "std", "vahid", "1873"], ["ZK-CROP-NISAB", "std", "vahid", "1881"], ["ZK-CROP-RATE", "std", "vahid", "1892–1893"], ["ZK-CROP-COST", "noneprec", "vahid", "1898–1901"], ["ZK-GOLD", "std", "vahid", "1913"], ["ZK-SILVER", "std", "vahid", "1914"], ["ZK-COIN", "prec", "vahid", "1916–1917"],
      ["ZK-GRAZE", "rentprec", "vahid", "1925–1926"], ["ZK-CAMEL", "std", "vahid", "1927"], ["ZK-COW", "isMale", "vahid", "1929"], ["ZK-SHEEP", "std", "vahid", "1930"],
      ["FT-WHO", "std", "vahid", "2008, 2010"], ["FT-GUEST", "no", "vahid", "2012, 2014"], ["FT-FOOD", "std", "vahid", "2008"], ["FT-TIME", "std", "vahid", "2042, 2046"], ["FT-SAYYID", "std", "vahid", "2026"],
      ["KH-RECEIVABLE", "std", "pors", "Question 96"],
      ["KH-DEBT-ASSET", "std", "pors", "Question 93"],
      ["KH-MIXED", "share", "pors", "Question 88"], ["KH-DEPOSIT", "need", "pors", "Question 78"],
      ["KH-TOOLS", "all", "pors", "Question 89"],
      ["KH-HOMEBUILD", "no", "pors", "Questions 64, 66"]
    ],
    najafi: [
      ["KH-INCOME", "std", "najafi", "1761"], ["KH-INCIDENTAL", "yes", "najafi", "1762"], ["KH-EXEMPT", "", "najafiqa", "233; book 1763", { text: [X, "His later answers say mahr is liable if left over. A khul' payment isn't.", "بنا بر پاسخ‌های اخیر ایشان، مهریه اگر زیاد بیاید خمس دارد. عوض طلاق خلع خمس ندارد.", { mahr: "yes", khul: "no", blood: "?" }], note: "The book says mahr isn't liable. We follow the answers on his site, which are later.", noteFa: "در کتاب آمده مهریه خمس ندارد. ما از پاسخ‌های سایت ایشان که جدیدتر است پیروی می‌کنیم." }], ["KH-INHERIT", "std", "najafi", "1763"],
      ["KH-LIVING", "std", "najafi", "1784–1787"], ["KH-EXCESS", "std", "najafi", "1784"], ["KH-WORKCOST", "std", "najafi", "1783"], ["KH-UNUSED", "paid", "najafi", "1789"], ["KH-CAPITAL", "all", "najafiqa", "232"], ["KH-GAIN-TRADE", "year", "najafiqa", "232; book 1777–1778"], ["KH-GAIN-KEEP", "sold", "najafi", "1779"], ["KH-RECEIVABLE", "received", "najafiqa", "233"],
      ["KH-DEBT", "paid", "najafi", "1795"], ["KH-LOSS", "same", "najafi", "1782, 1793", { cls: W }], ["KH-PAST", "std", "najafi", "1798–1800"], ["KH-INKIND", "std", "najafi", "1797"], ["KH-YEAR-JOB", "profit", "najafi", "1774"], ["KH-YEAR-NOJOB", "each", "najafi", "1774"], ["KH-YEAR-CAL", "lunar", "najafi", "1775"], ["KH-SPLIT", "given", "najafiqa", "234"], ["KH-SADAT", "std", "najafi", "1853"],
      ["ZK-ITEMS", "nine", "najafi", "1861"], ["ZK-OWNER", "std", "najafi", "1863"], ["ZK-YEAR", "std", "najafi", "1864"], ["ZK-CROP-NISAB", "std", "najafi", "1872"], ["ZK-CROP-RATE", "std", "najafi", "1883–1884"], ["ZK-CROP-COST", "after", "najafi", "1889–1891", N("Tax taken by the government in kind comes off too.", "مالیات جنسی حکومت نیز کم می‌شود.", { opts: { cost: "after", tax: "yes" } })],
      ["ZK-GOLD", "std", "najafi", "1902"], ["ZK-SILVER", "std", "najafi", "1903"], ["ZK-COIN", "yes", "najafi", "1905–1906"], ["ZK-GRAZE", "std", "najafi", "1914–1915"], ["ZK-CAMEL", "std", "najafi", "1916"], ["ZK-COW", "male", "najafi", "1918"], ["ZK-SHEEP", "std", "najafi", "1919"],
      ["FT-WHO", "std", "najafiqa", "230"], ["FT-FOOD", "std", "najafiqa", "230"], ["FT-GUEST", "no", "najafiqa", "230"], ["FT-TIME", "noon", "najafiqa", "230", { text: [F, "It becomes due once the Eid moon is confirmed. Before that it can only be given as a loan and counted later.", "پس از ثبوت هلال عید واجب می‌شود. پیش از آن فقط می‌توان به عنوان قرض داد و بعد حساب کرد.", {}] }]
    ],
    yaqoobi: [
      ["KH-INCOME", "std", "yaq1", "1521"], ["KH-INCIDENTAL", "yes", "yaq1", "1521"], ["KH-EXEMPT", "", "yaq1", "1521", EX({ mahr: "no", khul: "yes", blood: "no" })], ["KH-INHERIT", "liable", "yaq1", "1521, 1525–1526"], ["KH-LIVING", "std", "yaq2", "1529–1534, 1550"], ["KH-EXCESS", "std", "yaq2", "1529"], ["KH-UNUSED", "std", "yaq3", "1544–1547"], ["KH-HOMEBUILD", "custom", "yaq3", "1553"], ["KH-CAPITAL", "all", "yaq3", "1543"], ["KH-TOOLS", "all", "yaq3", "1587", { cls: W }],
      ["KH-GAIN-TRADE", "year", "yaq1", "1523, 1552"], ["KH-GAIN-KEEP", "sold", "yaq1", "1523"], ["KH-RECEIVABLE", "prec", "yaq3", "1589"], ["KH-DEBT", "paid", "yaq3", "1557, 1559", N("Unpaid debts of the business itself are taken off, so enter stock less what you still owe for it.", "بدهی خودِ کسب کم می‌شود، پس ارزش کالا را پس از کسر بدهی آن وارد کنید.")], ["KH-LOSS", "all", "yaq3", "1561"], ["KH-PAST", "std", "yaq2", "1541"], ["KH-DELAY", "std", "yaq3", "1579–1580"],
      ["KH-YEAR-JOB", "kind", "yaq2", "1535"], ["KH-YEAR-NOJOB", "each", "yaq2", "1535–1536"], ["KH-YEAR-CAL", "any", "yaq2", "1537"], ["KH-SPLIT", "both", "yaq3", "1588"],
      ["ZK-ITEMS", "wide", "yaqz", "What zakat applies to"], ["ZK-OWNER", "std", "yaqo", "General conditions; 1619–1625"], ["ZK-YEAR", "std", "yaqh", "1642"], ["ZK-CROP-NISAB", "std", "yaqc", "1654"], ["ZK-CROP-RATE", "std", "yaqc", "1659"], ["ZK-CROP-COST", "none", "yaqc", "1665", N("He allows some costs from before the crop is due, within limits. We leave them in, which gives the larger amount.", "ایشان برخی مخارج پیش از تعلق زکات را با حدودی کم می‌کند. ما آن را کم نمی‌کنیم که مقدار بیشتری به دست می‌دهد.")],
      ["ZK-GOLD", "std", "yaqm", "1645–1647", { params: { "metal.gold.first": 69000, "metal.gold.step": 13800 }, text: [F, "Gold coins: 20 dinars of 3.45 g (69 g), and then every further 4 (13.8 g). One fortieth is paid.", "سکهٔ طلا: ۲۰ دینار ۳٫۴۵ گرمی (۶۹ گرم) و سپس هر ۴ دینار بیشتر (۱۳٫۸ گرم). یک‌چهلم داده می‌شود.", {}] }], ["ZK-SILVER", "std", "yaqm", "1645–1647", { params: { "metal.silver.first": 483000, "metal.silver.step": 96600 }, text: [F, "Silver coins: 200 dirhams of 2.415 g (483 g), and then every further 40 (96.6 g). One fortieth is paid.", "سکهٔ نقره: ۲۰۰ درهم ۲٫۴۱۵ گرمی (۴۸۳ گرم) و سپس هر ۴۰ درهم بیشتر (۹۶٫۶ گرم). یک‌چهلم داده می‌شود.", {}] }], ["ZK-COIN", "none", "yaqm", "1645–1648"],
      ["ZK-CAMEL", "std", "yaqh", "1627"], ["ZK-COW", "isMale", "yaqh", "1628"], ["ZK-SHEEP", "std", "yaqh", "1629"], ["ZK-GRAZE", "work", "yaqh", "1638–1641"],
      ["FT-WHO", "std", "yaqf", "1736–1738"], ["FT-GUEST", "no", "yaqf", "1738"], ["FT-FOOD", "std", "yaqf2", "1745, 1748"], ["FT-TIME", "noon", "yaqf2", "1750", N("During Ramadan it can be given as a loan and counted later.", "در ماه رمضان می‌توان آن را به عنوان قرض داد و بعد حساب کرد.")]
    ],
    noori: [
      ["KH-INCOME", "std", "noori", "1748"], ["KH-INCIDENTAL", "no", "noori", "1749"], ["KH-EXEMPT", "", "noori", "1750", EX({ mahr: "no" })], ["KH-INHERIT", "none", "noori", "1750"], ["KH-LIVING", "std", "noori", "1771"], ["KH-EXCESS", "std", "noori", "1771"], ["KH-WORKCOST", "std", "noori", "1770"], ["KH-UNUSED", "std", "noori", "1776"], ["KH-CAPITAL", "need", "pors", "Questions 76, 89"],
      ["KH-GAIN-TRADE", "year", "noori", "1764–1765"], ["KH-GAIN-KEEP", "all", "noori", "1766"], ["KH-DEBT", "deduct", "noori", "1782–1784"], ["KH-LOSS", "all", "noori", "1769, 1780"], ["KH-PAST", "std", "noori", "1792–1793"], ["KH-YEAR-JOB", "work", "noori", "1761"], ["KH-YEAR-NOJOB", "each", "noori", "1761"], ["KH-YEAR-CAL", "any", "noori", "1762"], ["KH-SPLIT", "prec", "noori", "1830"], ["KH-SADAT", "std", "noori", "1831–1840"],
      ["ZK-ITEMS", "nine", "h_zakat", "1853"], ["ZK-OWNER", "std", "h_zakat", "1855"], ["ZK-YEAR", "twelve", "h_zakat", "1856"], ["ZK-CROP-NISAB", "std", "h_crops", "1864"], ["ZK-CROP-RATE", "std", "h_crops", "1875–1876"], ["ZK-CROP-COST", "deduct", "h_crops", "1880"], ["ZK-GOLD", "std", "h_coins", "1896"], ["ZK-SILVER", "std", "h_coins", "1897"], ["ZK-COIN", "prec", "h_coins", "1899–1900"],
      ["ZK-GRAZE", "std", "h_herd", "1908", N("Up to a week of fodder in the year doesn't change this.", "تا یک هفته علوفه در سال مانع نیست.")], ["ZK-CAMEL", "std", "h_herd", "1910"], ["ZK-COW", "either", "h_herd", "1912"], ["ZK-SHEEP", "std", "h_herd", "1913"],
      ["KH-TOOLS", "need", "pors", "Question 89"],
      ["KH-HOMEBUILD", "saving", "pors", "Questions 64, 66"],
      ["KH-RECEIVABLE", "std", "pors", "Question 96"],
      ["KH-DEBT-ASSET", "std", "pors", "Question 93"],
      ["KH-MIXED", "share", "pors", "Question 88"], ["KH-DEPOSIT", "need", "pors", "Question 78"],
      ["FT-FOOD", "std", "h_fitrakg", "His office's notice on fitra"]
    ],
    makarem: [
      ["KH-INCOME", "std", "makarem5", "613"], ["KH-INCIDENTAL", "prec", "makarem5", "615"], ["KH-INHERIT", "std", "makarem5", "615"], ["KH-LIVING", "std", "h_live", "1775"], ["KH-EXCESS", "std", "h_live", "1775"], ["KH-WORKCOST", "std", "h_live", "1774"], ["KH-UNUSED", "std", "h_live", "1780"], ["KH-CAPITAL", "need", "h_capital", "1510 (his own numbering)"], ["KH-TOOLS", "need", "h_capital", "1510 (his own numbering)"],
      ["KH-GAIN-TRADE", "year", "anhar", "1769"], ["KH-GAIN-KEEP", "sold", "anhar", "1770"], ["KH-DEBT", "deduct", "pors", "Question 15"], ["KH-LOSS", "all", "h_loss", "1773, 1784", N("A loss through theft or accident isn't a business loss.", "زیان ناشی از سرقت یا حادثه، ضرر کسب حساب نمی‌شود.")], ["KH-PAST", "std", "h_past", "1797"],
      ["KH-YEAR-JOB", "profit", "h_year", "1765"], ["KH-YEAR-NOJOB", "each", "h_year", "1765"], ["KH-YEAR-CAL", "any", "h_year", "1766"], ["KH-SPLIT", "prec", "makarem5", "649–652"], ["KH-SADAT", "std", "makarem5", "650, 654"],
      ["ZK-ITEMS", "nine", "makaremz", "657"], ["ZK-TRADE", "rec", "makaremz", "657"], ["ZK-OWNER", "std", "makaremz", "658"], ["ZK-YEAR", "prec", "makaremz", "658"], ["ZK-CROP-NISAB", "std", "makaremz", "661"], ["ZK-CROP-RATE", "std", "makaremz", "665–666"], ["ZK-CROP-COST", "noneprec", "makaremz", "667", N("Some answers on his site allow the costs to come off. We follow the book, which is more cautious.", "برخی پاسخ‌های سایت ایشان کسر مخارج را اجازه می‌دهد. ما از کتاب پیروی می‌کنیم که محتاطانه‌تر است.")],
      ["ZK-GOLD", "std", "makaremz", "668"], ["ZK-SILVER", "std", "makaremz", "669"], ["ZK-COIN", "plain", "makaremz", "670", N("Paying it on banknotes too is a recommended precaution.", "پرداخت آن از اسکناس نیز احتیاط مستحب است.")], ["ZK-GRAZE", "fed", "makaremz", "673–675"], ["ZK-SHEEP", "std", "makaremz", "676"], ["ZK-COW", "either", "makaremz", "677"], ["ZK-CAMEL", "std", "makaremz", "678"],
      ["FT-WHO", "std", "makaremz", "696–698"], ["FT-GUEST", "no", "makaremz", "700"], ["FT-FOOD", "std", "makaremz", "696, 709–710"], ["FT-TIME", "std", "makaremz", "711"], ["FT-SAYYID", "std", "makaremz", "701"],
      ["KF-RAMADAN", "std", "makaremf", "588–592", N("At least 31 of the 60 days are in a row, by precaution.", "بنا بر احتیاط، دست‌کم ۳۱ روز از ۶۰ روز پشت سر هم باشد.")], ["KF-VOW", "sixty", "makaremv", "942"], ["KF-COVENANT", "std", "makaremv", "942"], ["KF-FOOD", "std", "makaremf", "590"], ["FD-FOOD", "std", "makaremf", "598, 604"], ["FD-OLD", "std", "makaremf", "604"], ["FD-PREG", "std", "makaremf", "606"], ["FD-NURSE", "std", "makaremf", "607"], ["FD-ILLNESS", "std", "makaremf", "598"], ["FD-OTHER", "std", "makaremf", "598"], ["FD-DELAY", "std", "makaremf", "599"],
      ["KH-RECEIVABLE", "std", "pors", "Question 96"],
      ["KH-DEBT-ASSET", "std", "pors", "Question 93"],
      ["KH-MIXED", "share", "pors", "Question 88"], ["KH-DEPOSIT", "need", "pors", "Question 78"],
      ["KH-EXEMPT", "", "pors", "Question 60", EX({ mahr: "no" })],
      ["KH-HOMEBUILD", "no", "pors", "Questions 64, 66"],
      ["KF-UNABLE", "forgive", "makaremf", "591", { text: [F, "Someone who can't do either gives what food they can, or else fasts eighteen days, and if that isn't possible asks God's forgiveness.", "کسی که هیچ‌کدام را نمی‌تواند، هر قدر می‌تواند طعام بدهد، وگرنه هجده روز روزه بگیرد و اگر نتواند از خدا آمرزش بخواهد.", {}] }]
    ],
    safi: [
      ["KH-INCOME", "std", "h_year", "1765"], ["KH-INCIDENTAL", "yes", "h_gift", "1753"], ["KH-EXEMPT", "", "h_heir", "1754", EX({ mahr: "no", khul: "no" })], ["KH-INHERIT", "std", "h_heir", "1754–1755"], ["KH-LIVING", "std", "h_live", "1775–1776"], ["KH-EXCESS", "std", "h_live", "1775"], ["KH-WORKCOST", "std", "h_live", "1774"], ["KH-UNUSED", "std", "h_live", "1780"], ["KH-CAPITAL", "all", "pors", "Questions 76, 89", N("If paying would leave you without a livelihood, arrange time with a jurist.", "اگر پرداخت آن مانع امرار معاش شود، با مجتهد دست‌گردان کنید.")],
      ["KH-GAIN-TRADE", "year", "anhar", "1769"], ["KH-GAIN-KEEP", "all", "anhar", "1770"], ["KH-DEBT", "paid", "pors", "Questions 14–15"], ["KH-LOSS", "same", "h_loss", "1773, 1784", N("Two trades may make up each other's losses. Different kinds of work, by obligatory precaution, may not.", "ضرر دو تجارت از یکدیگر جبران می‌شود، ولی رشته‌های متفاوت بنا بر احتیاط واجب نه.")], ["KH-PAST", "std", "h_past", "1797"], ["KH-INKIND", "std", "h_past", "1789"],
      ["KH-YEAR-JOB", "work", "h_year", "1765"], ["KH-YEAR-NOJOB", "each", "h_year", "1765"], ["KH-YEAR-CAL", "any", "h_year", "1766"], ["KH-SPLIT", "imam", "h_pay", "1834"],
      ["ZK-ITEMS", "nine", "h_zakat", "1853"], ["ZK-OWNER", "std", "h_zakat", "1855"], ["ZK-YEAR", "std", "h_zakat", "1856"], ["ZK-CROP-NISAB", "std", "h_crops", "1864", { params: { "crops.min": 885 }, text: [F, "The minimum for crops is about 885 kg of dried weight, by the calculation he refers to.", "نصاب غلات، بنا بر محاسبه‌ای که ایشان به آن اشاره می‌کند، حدود ۸۸۵ کیلوگرم وزن خشک است.", {}], note: "Another collection gives about 855 kg. Between the two, ask the office.", noteFa: "در مجموعه‌ای دیگر حدود ۸۵۵ کیلوگرم آمده است. در میان این دو از دفتر بپرسید.", opts: { near: 855 } }],
      ["ZK-CROP-RATE", "std", "h_crops", "1875–1876"], ["ZK-CROP-COST", "after", "h_crops", "1880–1881", N("Costs normally paid out of the crop itself also come off before the minimum is measured.", "مخارجی که معمولاً از خود محصول داده می‌شود، پیش از سنجش نصاب نیز کم می‌شود.")], ["ZK-GOLD", "std", "h_coins", "1896"], ["ZK-SILVER", "std", "h_coins", "1897"], ["ZK-COIN", "prec", "h_coins", "1899–1900"], ["ZK-GRAZE", "std", "h_herd", "1908"], ["ZK-CAMEL", "std", "h_herd", "1910"], ["ZK-COW", "male", "h_herd", "1912"], ["ZK-SHEEP", "std", "h_herd", "1913"],
      ["FT-WHO", "std", "h_safif", "1999–2001"], ["FT-FOOD", "std", "h_safif", "1999, 2010"], ["FT-GUEST", "no", "h_safif", "2003–2005"], ["FT-TIME", "early", "h_safif", "2033, 2037"],
      ["KH-RECEIVABLE", "std", "pors", "Question 96"],
      ["KH-DEBT-ASSET", "std", "pors", "Question 93"],
      ["KH-MIXED", "share", "pors", "Question 88"], ["KH-DEPOSIT", "need", "pors", "Question 78"],
      ["KH-TOOLS", "all", "pors", "Question 89"],
      ["KH-HOMEBUILD", "only", "pors", "Question 64", { opts: { save: "need" } }],
      ["FT-SAYYID", "std", "h_safif", "2017"],
      ["KF-FOOD", "std", "h_fitrakg", "His office's notice on fitra and kaffarah"],
      ["FD-FOOD", "std", "h_fitrakg", "His office's notice on fitra and kaffarah"]
    ],
    shubairi: [
      ["KH-INCOME", "std", "h_year", "1765"], ["KH-INCIDENTAL", "notable", "h_gift", "1753"], ["KH-EXEMPT", "", "h_heir", "1754", Object.assign(EX({ mahr: "no" }), { note: "This is for permanent marriage. Mahr from a temporary marriage is liable by obligatory precaution: enter it as a gift.", noteFa: "این دربارهٔ ازدواج دائم است. مهریهٔ ازدواج موقت بنا بر احتیاط واجب خمس دارد؛ آن را به عنوان هدیه وارد کنید." })], ["KH-INHERIT", "std", "h_heir", "1754–1755"], ["KH-LIVING", "std", "h_live", "1775–1776"], ["KH-EXCESS", "std", "h_live", "1775"], ["KH-WORKCOST", "std", "h_live", "1774"], ["KH-UNUSED", "std", "h_live", "1780"],
      ["KH-CAPITAL", "need", "h_capital", "1793"], ["KH-TOOLS", "need", "h_capital", "1793"], ["KH-GAIN-TRADE", "infl", "anhar", "1769–1770"], ["KH-GAIN-KEEP", "all", "anhar", "1770", N("What is only inflation isn't counted.", "مقدار تورم حساب نمی‌شود.")], ["KH-DEBT", "after", "h_capital", "1786–1788"], ["KH-LOSS", "same", "h_loss", "1773, 1784", { cls: W }], ["KH-PAST", "std", "h_past", "1797"],
      ["KH-YEAR-JOB", "profit", "h_year", "1765"], ["KH-YEAR-NOJOB", "each", "h_year", "1765"], ["KH-YEAR-CAL", "any", "h_year", "1766"],
      ["ZK-ITEMS", "money", "h_zakat", "1853"], ["ZK-OWNER", "std", "h_zakat", "1855"], ["ZK-YEAR", "std", "h_zakat", "1856"], ["ZK-CROP-NISAB", "std", "h_crops", "1864", { params: { "crops.min": 1041 }, text: [F, "The minimum for wheat is about 1,041 kg, or 1,098 kg by another measure. The well-known figure is about 849 kg.", "نصاب گندم حدود ۱۰۴۱ کیلوگرم یا بنا بر معیار دیگر ۱۰۹۸ کیلوگرم است. مقدار مشهور حدود ۸۴۹ کیلوگرم است.", {}], opts: { near: 849 } }], ["ZK-CROP-RATE", "std", "h_crops", "1875–1876"], ["ZK-CROP-COST", "noneprec", "h_crops", "1880; his own 1892–1893", { opts: { cost: "none", tax: "yes" } }],
      ["ZK-GOLD", "std", "h_coins", "1896"], ["ZK-SILVER", "std", "h_coins", "1897"], ["ZK-COIN", "plain", "h_coins", "1899"], ["ZK-GRAZE", "std", "h_herd", "1908"], ["ZK-CAMEL", "std", "h_herd", "1910"], ["ZK-COW", "third", "h_herd", "1912"], ["ZK-SHEEP", "std", "h_herd", "1913"]
    ],
    khamenei: [
      ["KH-INCOME", "std", "a_capital", "947, 951"], ["KH-INCIDENTAL", "no", "a_gift", "851–853"], ["KH-EXEMPT", "", "a_mahr", "862", EX({ mahr: "no" })], ["KH-INHERIT", "none", "a_gift", "858–859"], ["KH-LIVING", "std", "a_capital", "951, 961"], ["KH-HOMEBUILD", "saving", "a_gift", "861"], ["KH-WORKCOST", "std", "a_capital", "951"], ["KH-CAPITAL", "need", "a_capital", "952"], ["KH-TOOLS", "need", "a_capital", "952, 972"],
      ["KH-GAIN-TRADE", "infl", "a_capital", "960; on inflation 993"], ["KH-GAIN-KEEP", "none", "a_gift", "858–859"], ["KH-RECEIVABLE", "std", "pors", "Question 96"], ["KH-DEBT", "paid", "a_debt", "877; Porsman 15"], ["KH-PAST-DOUBT", "std", "a_capital", "928"], ["KH-YEAR-JOB", "kind", "a_start", "994, 997"], ["KH-YEAR-CAL", "any", "a_cal", "1000"], ["KH-SPLIT", "both", "a_pay", "1002–1006"],
      ["ZK-CROP-RATE", "std", "khaz", "Zakat answers: crops"], ["ZK-COIN", "plain", "khaz", "Zakat answers: coins"],
      ["FT-FOOD", "std", "khaz", "Zakat answers: fitra"],
      ["KH-DEBT-ASSET", "std", "pors", "Question 93"],
      ["KH-MIXED", "share", "pors", "Question 88"], ["KH-DEPOSIT", "need", "pors", "Question 78"],
      ["KH-UNUSED", "std", "pors", "Question 12"],
      ["KH-YEAR-NOJOB", "each", "pors", "Question 6"]
    ],
    haeri: [
      ["KH-INCOME", "std", "haeri", "1–2, 11"], ["KH-INCIDENTAL", "yes", "haeri", "1–3, 92"], ["KH-EXEMPT", "", "haeri", "79", EX({ mahr: "no" })], ["KH-INHERIT", "expected", "haeri", "104"], ["KH-LIVING", "std", "haeri", "2, 11, 99"], ["KH-UNUSED", "std", "haeri", "48, 50"], ["KH-HOMEBUILD", "no", "haeri", "42"], ["KH-CAPITAL", "profit", "haeri", "54, 77, 88"], ["KH-TOOLS", "profit", "haeri", "54, 86, 88"],
      ["KH-GAIN-TRADE", "sale", "haeri", "66"], ["KH-GAIN-KEEP", "bought", "haeri", "66, 69–70"], ["KH-RECEIVABLE", "std", "haeri", "100"], ["KH-DEBT", "deduct", "haeri", "11, 99", N("Debts for earlier years' costs aren't taken off.", "بدهی مخارج سال‌های پیش کم نمی‌شود.")], ["KH-DEBT-ASSET", "std", "haeri", "5, 35"], ["KH-LOSS", "all", "haeri", "121"], ["KH-PAST-DOUBT", "std", "haeri", "37"], ["KH-DELAY", "std", "haeri", "58"], ["KH-YEAR-NOJOB", "each", "haeri", "14"], ["KH-SPLIT", "both", "haeri", "114, 136, 140"]
    ],
    mazaheri: [
      ["KH-INCOME", "std", "anhar", "1753, 1773"], ["KH-INCIDENTAL", "standing", "anhar", "1753; his own 1332"], ["KH-EXEMPT", "", "anhar", "1753–1754", EX({ mahr: "no" })], ["KH-INHERIT", "none", "anhar", "1753–1754"], ["KH-LIVING", "std", "anhar", "1775, 1777–1778"], ["KH-EXCESS", "std", "anhar", "1775"], ["KH-WORKCOST", "std", "anhar", "1774"], ["KH-CAPITAL", "all", "anhar", "1775"], ["KH-TOOLS", "all", "anhar", "1775"],
      ["KH-GAIN-TRADE", "year", "anhar", "1768"], ["KH-GAIN-KEEP", "sold", "anhar", "1770"], ["KH-LOSS", "all", "anhar", "1773"], ["KH-PAST", "std", "anhar", "1797"], 
    ],
    sadiqshirazi: [
      ["KH-INCOME", "std", "sadiqb", "1914–1915, 1919", N("Someone who has no khums date pays on each income at once, before using it.", "کسی که سر سال خمسی ندارد، خمس هر درآمد را همان هنگام و پیش از تصرف می‌دهد.")], ["KH-INCIDENTAL", "yes", "sadiqb", "1916, 1929"], ["KH-EXEMPT", "", "sadiqb", "1916–1917", EX({ mahr: "no", blood: "yes" })], ["KH-INHERIT", "liable", "sadiqb", "1917–1918"],
      ["KH-LIVING", "std", "sadiqb", "1939–1942"], ["KH-EXCESS", "std", "sadiqb", "1939–1940", N("Spending on recommended acts, such as religious rites and family ties, is apparently not liable even above it.", "هزینه در مستحبات مانند تعظیم شعائر و صلهٔ ارحام، حتی بیش از شأن، ظاهراً خمس ندارد.")], ["KH-WORKCOST", "std", "sadiqb", "1938"],
      ["KH-UNUSED", "std", "sadiqb", "1944", N("For food that only lasts a few more days it is a recommended precaution.", "برای آذوقهٔ اندکِ چند روزه، احتیاط مستحب است.")], ["KH-HOMEBUILD", "no", "sadiq", "Answers 7, 10, 26"], ["KH-CAPITAL", "all", "sadiqb", "1951, 1958"],
      ["KH-DEPOSIT", "all", "sadiqb", "1939"], ["KH-GAIN-TRADE", "year", "sadiqb", "1932–1933, 1951"], ["KH-GAIN-KEEP", "rise", "sadiqb", "1934–1935"], ["KH-SHARES", "std", "sadiq", "Answer 20", { text: [F, "Shares are valued at the end of the khums year.", "سهام در پایان سال خمسی قیمت‌گذاری می‌شود.", {}] }], ["KH-BANK", "std", "sadiq", "Answer 32", { text: [F, "Profit on deposits is income and is liable if left over.", "سود سپرده درآمد است و اگر زیاد بیاید خمس دارد.", {}] }],
      ["KH-DEBT", "paid", "sadiqb", "1947, 1950", N("Once the khums date has come, khums is paid first and the debt after it.", "اگر سر سال خمسی برسد، ابتدا خمس و سپس بدهی پرداخت می‌شود.")], ["KH-DEBT-ASSET", "std", "sadiqb", "1952"], ["KH-LOSS", "all", "sadiqb", "1937, 1948", N("Losing something that isn't capital doesn't reduce khums.", "تلف شدن مالی که سرمایه نیست از خمس کم نمی‌کند.")],
      ["KH-PAST", "", "sadiqb", "1960–1961", { text: [F, "Someone who has never paid khums owes it on what was bought from income and not used, at today's price for property bought to trade or earn. What was needed and used is settled with a qualified jurist.", "کسی که از اول تکلیف خمس نداده، باید خمس آنچه را از درآمد خریده و استفاده نکرده بدهد و ملکِ خریده‌شده برای تجارت یا کسب را به قیمت روز پرداخت حساب کند. آنچه نیاز داشته و استفاده کرده با حاکم شرع مصالحه می‌شود.", { need: "settle" }] }],
      ["KH-DELAY", "std", "sadiqb", "1955–1956"], ["KH-INKIND", "std", "sadiqb", "1953"],
      ["KH-YEAR-JOB", "", "sadiqb", "1915, 1929–1930", { text: [F, "Anyone with income has to set a khums date and pay on it each year. He names no day it must start from. Income may also be settled earlier, during the year.", "هر کس درآمد دارد باید سر سال خمسی قرار دهد و هر سال در آن خمس بدهد. ایشان روز معینی برای آغاز آن نگفته است. می‌توان خمس را زودتر، در بین سال، نیز داد.", {}] }], ["KH-YEAR-NOJOB", "", "sadiqb", "1929–1930", { text: [F, "Someone without a business also sets one khums date for everything they receive. Without one, khums is paid on each amount at once.", "کسی که شغل ندارد نیز یک سر سال خمسی برای همهٔ درآمدهایش قرار می‌دهد. اگر نداشته باشد، خمس هر مبلغ را همان هنگام می‌دهد.", { nojob: "one" }] }],
      ["KH-SPLIT", "prec", "sadiqb", "1999"], ["KH-SADAT", "std", "sadiqb", "1999–2009"],
      ["ZK-ITEMS", "nine", "sadiqb", "2017"], ["ZK-OWNER", "std", "sadiqb", "2019"], ["ZK-YEAR", "std", "sadiqb", "2020, 2066"], ["ZK-CROP-NISAB", "std", "sadiqb", "2028, 2035", { params: { "crops.min": 847.207 } }], ["ZK-CROP-RATE", "std", "sadiqb", "2039–2041"], ["ZK-CROP-COST", "deduct", "sadiqb", "2044–2052"],
      ["ZK-GOLD", "std", "sadiqb", "2060"], ["ZK-SILVER", "std", "sadiqb", "2061"], ["ZK-COIN", "none", "sadiqb", "2063–2064"], ["ZK-CAMEL", "std", "sadiqb", "2074"], ["ZK-COW", "either", "sadiqb", "2076"], ["ZK-SHEEP", "std", "sadiqb", "2077–2078"],
      ["ZK-GRAZE", "", "sadiqb", "2072–2073", { text: [X, "Only animals that graze on open pasture all year and aren't used for work owe zakat. On open pasture that was bought or rented it isn't established that zakat is due. If a levy is paid for grazing there, it is, by obligatory precaution.", "فقط چهارپایانی زکات دارند که همهٔ سال در بیابان بچرند و بیکار باشند. در چراگاه طبیعیِ خریده یا اجاره‌شده، وجوب زکات معلوم نیست. اگر برای چرا باج داده شود، بنا بر احتیاط واجب زکات دارد.", { rented: "no" }] }],
      ["FT-WHO", "std", "sadiqb", "2155–2157"], ["FT-FOOD", "std", "sadiqb", "2155"], ["FT-GUEST", "no", "sadiqb", "2159–2161"], ["FT-SAYYID", "std", "sadiqb", "2173"],
      ["FT-TIME", "", "sadiqb", "2189, 2193", { text: [X, "It can't be paid before Ramadan, and is better not paid during it. Someone who prays the Eid prayer had better pay before it. Otherwise it can wait until noon.", "پیش از ماه رمضان صحیح نیست و بهتر است در ماه رمضان نیز داده نشود. کسی که نماز عید می‌خواند بهتر است پیش از نماز بدهد و دیگران تا ظهر فرصت دارند.", {}] }],
      ["KF-RAMADAN", "std", "sadiqb", "1807–1808", N("If it was broken with something forbidden, all of them are owed, by precaution (1812).", "اگر با چیز حرام باطل شده باشد، بنا بر احتیاط همهٔ آن‌ها واجب است (۱۸۱۲).")], ["KF-LATEQADA", "std", "sadiqb", "1834"], ["KF-VOW", "oath", "sadiqb", "3145–3146, 3169"],
      ["KF-OATH", "", "sadiqb", "3162, 3169", { params: { "kaf.oath.feed": 10, "kaf.oath.clothe": 10, "kaf.oath.then": 3 }, text: [F, "For breaking an oath on purpose: feed or clothe ten poor people, or if that isn't possible fast three days.", "برای شکستن عمدی قسم: طعام یا پوشاک به ده فقیر، و اگر نتواند سه روز روزه.", {}] }],
      ["KF-COVENANT", "", "sadiqb", "3161, 3169", { params: { "kaf.covenant.feed": 10, "kaf.covenant.clothe": 10, "kaf.covenant.then": 3 }, text: [F, "For breaking a covenant with God: feed or clothe ten poor people, or if that isn't possible fast three days.", "برای شکستن عهد با خدا: طعام یا پوشاک به ده فقیر، و اگر نتواند سه روز روزه.", {}] }],
      ["KF-UNABLE", "", "sadiqb", "1807, 3179", { text: [F, "Someone who can't do any of these for a Ramadan fast fasts eighteen days in a row or gives what food they can, and if neither is possible asks God's forgiveness.", "کسی که برای روزهٔ رمضان هیچ‌کدام را نمی‌تواند، هجده روز پی‌درپی روزه می‌گیرد یا هر قدر می‌تواند طعام می‌دهد و اگر نتواند استغفار می‌کند.", {}] }], ["KF-FOOD", "std", "sadiqb", "1807, 3175"],
      ["KF-WHO", "", "sadiqb", "1833, 3175–3176", { text: [F, "The poor people have to be different ones. Each gets one mudd or one meal, and no one is counted twice. The children of a poor person each count when they are given a mudd.", "فقیران باید متفاوت باشند. به هر کدام یک مد یا یک وعده می‌رسد و هیچ‌کس دو بار حساب نمی‌شود. برای هر یک از عیال فقیر، حتی کودک، می‌توان یک مد داد.", {}] }],
      ["FD-FOOD", "std", "sadiqb", "1850, 1861"], ["FD-ILLNESS", "std", "sadiqb", "1850, 1854"], ["FD-OTHER", "", "sadiqb", "1850", { text: [F, "If another excuse such as travel lasts until the next Ramadan, the days aren't made up. One mudd is given for each.", "اگر عذر دیگری مانند سفر تا رمضان بعد بماند، قضا ندارد و برای هر روز یک مد داده می‌شود.", { qada: "no" }] }], ["FD-DELAY", "std", "sadiqb", "1852–1853, 1856"],
      ["FD-OLD", "", "sadiqb", "1861–1862", { text: [X, "An old person who can't fast, or for whom it is hard, may leave it and gives one mudd of food for each day. If they could make the days up later and don't, another mudd is an obligatory precaution.", "سالخورده‌ای که نمی‌تواند روزه بگیرد یا برایش سخت است می‌تواند نگیرد و برای هر روز یک مد طعام بدهد. اگر بعداً بتواند و قضا نکند، بنا بر احتیاط واجب یک مد دیگر می‌دهد.", { cant: "pay", again: "yes" }] }],
      ["FD-THIRST", "", "sadiqb", "1863", { text: [X, "Someone with an illness of constant thirst still fasts, but may drink water as needed and gives one mudd of food for each day. If they could make the days up later and don't, another mudd is an obligatory precaution.", "کسی که بیماری تشنگی دارد روزه می‌گیرد، ولی می‌تواند به قدر نیاز آب بنوشد و برای هر روز یک مد طعام می‌دهد. اگر بعداً بتواند و قضا نکند، بنا بر احتیاط واجب یک مد دیگر می‌دهد.", { cant: "pay", again: "yes" }] }],
      ["FD-PREG", "std", "sadiqb", "1864, 1866", { cls: X, opts: { again: "yes" }, note: "If pregnancy and nursing last until the next Ramadan, the days aren't made up, and another mudd is an obligatory precaution.", noteFa: "اگر بارداری و شیردهی تا رمضان بعد ادامه یابد قضا ندارد و یک مد دیگر بنا بر احتیاط واجب است." }], ["FD-NURSE", "std", "sadiqb", "1865–1866", { cls: X, opts: { again: "yes", other: "ok" }, note: "She doesn't have to hand the child to another nurse. If this lasts until the next Ramadan, the days aren't made up, and another mudd is an obligatory precaution.", noteFa: "لازم نیست کودک را به دایه بسپارد. اگر تا رمضان بعد ادامه یابد قضا ندارد و یک مد دیگر بنا بر احتیاط واجب است." }],
      ["ND-FORM", "", "sadiqb", "3132–3133", { text: [F, "A vow has to be said aloud for God. It doesn't have to be in Arabic.", "نذر باید با نام خدا بر زبان جاری شود و لازم نیست به عربی باشد.", {}] }], ["ND-PERSON", "", "sadiqb", "3134–3135", { text: [F, "The person has to be of age and sane, and make the vow freely and with intent.", "نذرکننده باید بالغ و عاقل باشد و با اختیار و قصد نذر کند.", {}] }], ["ND-ABLE", "", "sadiqb", "3139", { text: [F, "Only something the person is able to do can be vowed.", "فقط کاری را می‌توان نذر کرد که انجام آن ممکن باشد.", {}] }],
      ["ND-MERIT", "", "sadiqb", "3138, 3140–3142", { text: [F, "The thing vowed has to be good to do, or good to leave. A father can undo his child's vow if it was made without his permission.", "آنچه نذر می‌شود باید انجام یا ترک آن بهتر باشد. پدر می‌تواند نذری را که فرزند بی‌اجازهٔ او کرده باز کند.", {}] }], ["ND-FULFIL", "", "sadiqb", "3143–3149", { text: [F, "A vow is kept exactly as it was made. Breaking it by choice needs kaffarah. Forgetting or being forced doesn't.", "نذر باید همان‌گونه که شده انجام شود. ترک اختیاری آن کفاره دارد و فراموشی یا ناچاری کفاره ندارد.", {}] }],
      ["ND-MONEY", "", "sadiqb", "3144, 3150–3151", { text: [F, "Charity vowed without an amount is met by any gift that counts as charity. A named poor person can't be replaced by another.", "صدقهٔ نذرشدهٔ بدون مقدار، با هر چه صدقه به شمار آید ادا می‌شود. فقیر معین را نمی‌توان با دیگری عوض کرد.", {}] }], ["ND-COVENANT", "", "sadiqb", "3159–3161", { text: [F, "A covenant with God has to be said aloud, like a vow, and be for worship or something better done than left.", "عهد با خدا نیز مانند نذر باید بر زبان جاری شود و برای عبادت یا کاری باشد که انجامش بهتر است.", {}] }],
      ["ND-OATH", "", "sadiqb", "3162, 3166", { text: [F, "An oath has to be kept. Breaking it on purpose needs kaffarah. Forgetting or being forced doesn't.", "به قسم باید عمل شود. مخالفت عمدی کفاره دارد و فراموشی یا ناچاری کفاره ندارد.", {}] }], ["ND-OATHCOND", "", "sadiqb", "3163–3165", { text: [F, "An oath binds an adult of sound mind who swears aloud by God's name, freely, about something possible that isn't bad to do. A father or husband can undo it if it was made without his permission.", "قسم کسی معتبر است که بالغ و عاقل باشد و با اختیار، بر زبان و به نام خدا، بر کاری ممکن و بدون مرجوحیت قسم بخورد. پدر و شوهر می‌توانند قسم بی‌اجازه را باز کنند.", {}] }],
      ["SQ-GOOD", "", "sadiqb", "2599–2608", { text: [REC, "Giving charity is recommended. It has to be for God, and giving it quietly is better.", "صدقه دادن مستحب است، باید با قصد قربت باشد و پنهانی دادن آن بهتر است.", {}] }], ["SQ-WHO", "", "sadiqb", "2602–2603, 2609", { text: [REC, "Recommended charity can go to anyone, also a sayyid or someone well off. Relatives and neighbours come first.", "صدقهٔ مستحب را می‌توان به هر کس داد، حتی سید یا ثروتمند. خویشان و همسایگان مقدم‌اند.", {}] }]
    ],
    modarresi: [
      ["KH-INCOME", "std", "modar", "484, 487"], ["KH-INCIDENTAL", "yes", "modar", "487"], ["KH-INHERIT", "expected", "modar", "490"], ["KH-LIVING", "std", "modar", "488, 500–501"], ["KH-HOMEBUILD", "saving", "modar", "488, 500–501", { text: [F, "Savings for real needs, such as a home or marriage, aren't liable if people normally have to save for them.", "پس‌انداز برای نیازهای واقعی مانند خانه یا ازدواج، اگر مردم معمولاً ناچار به پس‌انداز برای آن باشند، خمس ندارد.", { home: "only", save: "need" }] }],
      ["KH-CAPITAL", "need", "modar", "480"], ["KH-RECEIVABLE", "received", "modar", "482"], ["KH-DEBT", "deduct", "modar", "483"], ["KH-YEAR-JOB", "work", "modar", "497"], ["KH-YEAR-NOJOB", "each", "modar", "497"], ["KH-YEAR-CAL", "any", "modar", "496"]
    ],
    hujjat: [
      ["KH-INCOME", "std", "hujjat", "pp. 7, 31, 34"], ["KH-LIVING", "short", "hujjat", "p. 34"], ["KH-SPLIT", "both", "hujjat", "pp. 56, 62–63", { text: [F, "Khums has two halves. The Imam's share is in the charge of a qualified jurist. The other half is for orphans, the needy and stranded travellers among the sayyids.", "خمس دو نصف است. سهم امام بر عهدهٔ فقیه جامع‌الشرایط است و نصف دیگر برای یتیمان، درماندگان و در راه ماندگان بنی‌هاشم.", { perm: "imam" }] }], ["KH-PAST-DOUBT", "std", "hujjat", "p. 63"],
      ["FT-FOOD", "std", "hujjatf", "Answer on fitra"], ["FD-FOOD", "std", "hujjatf", "Answer on fitra"]
    ],
    javadi: [
      ["FT-WHO", "std", "javadif", "Answer 2", { text: [F, "You pay for everyone who is your dependant when night falls before Eid.", "فطریهٔ کسی که اول مغرب شب عید نان‌خور شما حساب شود بر شماست.", {}] }], ["FT-GUEST", "no", "javadif", "Answer 2", { text: [F, "A guest who only breaks the fast with you isn't your dependant, so you don't pay for them.", "مهمانی که فقط افطار می‌خورد و نان‌خور شما حساب نمی‌شود، فطریه‌اش بر شما نیست.", { late: "no" }] }], ["FT-FOOD", "std", "javadif", "Answer 1"], ["FT-TIME", "noon", "javadif", "Answer 3"]
    ]
  };

  var RULES = [];
  Object.keys(PACKS).forEach(function (id) { PACKS[id].forEach(function (p) {
    var o = p[4] || {}, t = o.text || TEXT[p[0]][p[1]], s = SOURCES[p[2]], j = function (a, b) { return b ? a + " " + b : a; };
    RULES.push({ marja: id, rule: p[0], no: p[3], url: s.url, ed: s.title, lang: s.lang, kind: s.kind, checked: s.seen, cls: o.cls || t[0], plain: j(t[1], o.note), plainFa: j(t[2], o.noteFa), params: o.params || t[4] || (TEXT[p[0]] && TEXT[p[0]][p[1]] || [])[4] || {}, opts: Object.assign({}, t[3], o.opts), method: "std" });
  }); });
  return { SOURCES: SOURCES, RULES: RULES, NONE: {
    // Looked for on 1 January 2027 and not readable: what exists, and why we don't have it.
    alavi: ["His book of rulings (633 pages) is published online, but the sites that carry it couldn't be read. None of his rulings are in the app yet.", "رسالهٔ ایشان (۶۳۳ صفحه) در اینترنت منتشر شده، ولی سایت‌های آن قابل خواندن نبود. هنوز هیچ حکمی از ایشان در برنامه نیست."],
    mohaqiq: ["His office's site and a collection of his answers exist online, but couldn't be read. None of his rulings are in the app yet.", "سایت دفتر ایشان و مجموعه‌ای از استفتائات در اینترنت هست، ولی قابل خواندن نبود. هنوز هیچ حکمی از ایشان در برنامه نیست."],
    javadi: ["We could read only his answer on fitra. His khums and zakat rulings are online, but the sites couldn't be read.", "فقط پاسخ ایشان دربارهٔ فطریه قابل خواندن بود. احکام خمس و زکات ایشان در اینترنت هست، ولی سایت‌ها قابل خواندن نبود."] } };
});
