// Khums & Zakat: the religious rules database. DATA ONLY, no calculations and no page code.
//
// Every entry points to a page on the official site (sistani.org) that was opened and read when the
// entry was written. `plain` is our own short summary, never a quotation: read the official wording at `url`.
//
//   id        permanent id, used by the calculator, the reports, saved calculations and the tests
//   no        ruling (mas'ala) number in the source      ed   which book: J = Persian comprehensive edition, E = English Islamic Laws
//   cls       fatwa   = stated as a ruling without a precaution marker
//             wajib   = the source marks it as obligatory precaution (ihtiyat wajib)
//             rec     = the whole entry is a recommended precaution          mustahabb = recommended, never owed
//             mixed   = a ruling with one part marked as obligatory precaution (that part is in `prec`)
//   cond/exc  conditions and exceptions           prec   exactly which part is a precaution
//   rec       a part the source marks as recommended precaution (ihtiyat mustahabb)
//   calc      how the calculator uses it. The numbers themselves are in PARAMS and DUTIES below, never in the engines
//   review    "machine" until a knowledgeable person has compared the entry with the source, then "human"
(function (root, make) {
  if (typeof module === "object" && module.exports) module.exports = make();
  else root.KZ_RULES = make();
})(typeof self !== "undefined" ? self : this, function () {
  var P = "https://www.sistani.org/persian/book/26576/", E = "https://www.sistani.org/english/book/48/";
  var P3 = "https://www.sistani.org/persian/book/26577/", QA = "https://www.sistani.org/persian/qa/";
  var CHECKED = "2026-12-22";
  var EDITIONS = {
    J: { en: "Tawdih al-Masa'il Jami', vol. 2 (1403 SH edition)", fa: "توضیح المسائل جامع، جلد ۲ (چاپ ۱۴۰۳)", published: "1403 SH" },
    J3: { en: "Tawdih al-Masa'il Jami', vol. 3 (1403 SH edition)", fa: "توضیح المسائل جامع، جلد ۳ (چاپ ۱۴۰۳)", published: "1403 SH" },
    Q: { en: "Questions and answers on sistani.org", fa: "پرسش و پاسخ در sistani.org", published: "" },
    E: { en: "Islamic Laws (English edition on sistani.org)", fa: "", published: "" }
  };
  var CLASSES = {
    fatwa: { en: "Ruling", fa: "فتوا" },
    wajib: { en: "Obligatory precaution", fa: "احتیاط واجب" },
    rec: { en: "Recommended precaution", fa: "احتیاط مستحب" },
    mustahabb: { en: "Recommended", fa: "مستحب" },
    mixed: { en: "Ruling, part is obligatory precaution", fa: "فتوا، همراه با احتیاط واجب" }
  };
  function r(id, subject, ed, no, page, cls, fa, en, plain, more) {
    var o = { id: id, subject: subject, ed: ed, no: no, url: { J: P, J3: P3, Q: QA, E: E }[ed] + page + "/", cls: cls, fa: fa, en: en, plain: plain,
      cond: [], exc: [], prec: "", rec: "", calc: "", published: EDITIONS[ed].published, checked: CHECKED, review: "machine" };
    for (var k in more || {}) o[k] = more[k];
    return o;
  }
  var LIST = [
    /* ---------------- khums: the year ---------------- */
    r("KH-YEAR-JOB", "year", "J", "563", 6001, "fatwa", "سال خمسی افراد شاغل", "Khums year of people who work",
      "If you work, your khums year starts on the first day you started working or trading. One year later you owe khums on whatever is left from that year's income, even income that arrived the day before.",
      { cond: ["You have a job or business that supports you"], exc: ["You can't give each source of profit its own year (see ruling 565 for several separate occupations)"] }),
    r("KH-YEAR-JOBS", "year", "J", "565–566", 6003, "fatwa", "فرد شاغلی که چند نوع کسب دارد", "Several occupations",
      "If you have clearly separate occupations with separate accounts and each brings in a substantial income, each may have its own khums year. A small side income joins the year of the main one."),
    r("KH-YEAR-NOJOB", "year", "J", "573–575", 6008, "fatwa", "سال خمسی غیر شاغلین", "Khums year without a job",
      "If you have no job that covers your living costs, each amount you receive has its own year, counted from the day you became its owner. What is left of it a year later is liable."),
    r("KH-YEAR-CAL", "year", "J", "577", 6010, "fatwa", "قمری، شمسی یا میلادی قرار دادن سال خمسی", "Solar, lunar or Gregorian year",
      "You may keep your khums year by the solar, lunar or Gregorian calendar."),
    r("KH-YEAR-MOVE", "year", "J", "578–579", 6011, "fatwa", "تغییر سال خمسی", "Changing your khums date",
      "Wanting a new date is not enough. You settle khums on what you hold on the way: to move it earlier, pay on the new date; to move it later, pay on the old date and again on the new one."),
    r("KH-YEAR-UNKNOWN", "year", "J", "571–572", 6007, "fatwa", "پایان سال خمسی (ساعت خمسی)", "You don't know when you started",
      "If you don't know your start date and kept no yearly account, you settle with the religious authority or a representative and pay what is due up to then. That moment becomes your khums date from then on.",
      { cond: ["Needs a settlement with the authority or an authorised representative"] }),
    r("KH-INCIDENTAL", "year", "J", "569–570", 6006, "fatwa", "درآمدهای اتّفاقی افراد شاغل", "Gifts and one-off income of people who work",
      "If you work, gifts, prizes and other one-off income join your normal khums year. They don't get a year of their own."),

    /* ---------------- khums: what counts as income ---------------- */
    r("KH-INCOME", "income", "J", "584–585", 6151, "fatwa", "درآمدهایی که خمس آنها واجب است", "Income that khums applies to",
      "Khums applies to what is left of your earnings after a year's living costs: wages, trade, farming, rent. It also applies to income you didn't work for, such as gifts and prizes, even if the giver had already paid khums on it.",
      { exc: ["Mahr, the payment for a khul' divorce, blood money, and ordinary inheritance"] }),
    r("KH-EXEMPT", "income", "E", "1771", 2306, "mixed", "مهریّه، عوض خلع، دیه", "Mahr, khul' payment, blood money",
      "Khums does not apply to a wife's mahr, what a husband receives for a khul' divorce, or blood money. Ordinary inheritance is also exempt.",
      { prec: "Unexpected inheritance from someone other than your father or son" }),
    r("KH-INHERIT", "income", "J", "588–591", 6154, "mixed", "ارث", "Inheritance",
      "Lawful inheritance is exempt, even after a year. If the property itself owed khums, or the person who died owed khums, the heir may have to pay it first.",
      { prec: "Unexpected inheritance from someone other than a father or child: khums on what is left after the year's living costs. Also when you know khums was due and doubt it was paid.",
        exc: ["No duty on the heir if the deceased did not believe in khums, or deliberately or carelessly didn't pay, and left no instruction in a will"] }),

    /* ---------------- khums: living costs ---------------- */
    r("KH-LIVING", "expenses", "J", "598", 6160, "fatwa", "مؤونه سال (مؤونه زندگی شخصی و خانوادگی)", "Yearly living costs (mu'nah)",
      "Money spent during the year on you and your family is exempt: food, home, furniture, clothes, car, gifts, charity, travel, weddings, medical care, fulfilling vows, kaffarah, and paying off living debts.",
      { cond: ["Paid from this year's income", "In line with your normal standard of living (sha'n)", "Not wasteful or spent on something forbidden", "Needed during the year", "Food used up, belongings used, and bills paid before the year ends"] }),
    r("KH-EXCESS", "expenses", "J", "599", 6161, "mixed", "مصرف مال در مسیر حرام یا بیشتر از شأن", "Forbidden, wasteful or above-standard spending",
      "Khums is due on money spent on something forbidden or wasteful, and on the part of unusual spending that goes beyond your normal standard, even if it was charity.",
      { prec: "The part about going beyond your normal standard" }),
    r("KH-WORKCOST", "expenses", "E", "1791", 2306, "fatwa", "مؤونه تحصیل درآمد (مؤونه کسب و کار)", "Costs of earning",
      "Costs of earning the profit, such as commission and transport, and damage to your tools, come off your profit before khums."),
    r("KH-LEFTOVER", "expenses", "J", "603", 6164, "fatwa", "خمس مقدار باقیمانده از کالاهای مصرفی", "Leftover food and supplies",
      "Leftover supplies with a value are liable if you bought more than the smallest size sold. If you couldn't have bought less, the remainder is exempt."),
    r("KH-UNUSED", "assets", "J", "604", 6165, "fatwa", "محاسبه شدن خمس اموالی که با درآمد بین سال تهیّه شده و مؤونه نشده، به «قیمت فعلی»", "Unused things are counted at today's value",
      "Things bought from this year's income that did not become living costs are counted at their value on your khums date."),
    r("KH-SETASIDE", "assets", "J", "605", 6166, "fatwa", "خمس اموالی که در معرض استفاده بوده، ولی استفاده نشده", "Needed things you kept ready but didn't use",
      "Something kept ready but never used by your khums date is still liable.",
      { exc: ["People like you normally get it in advance, and lacking it would be beneath you", "Getting it later would be impossible or extremely hard"] }),
    r("KH-MIXED", "assets", "J", "610", 6171, "fatwa", "خمس اشیائی که هم مورد استفادۀ شخصی و هم کسبی است", "Things used for both home and work",
      "If your personal use is real enough that people would call it a living cost, it is exempt. If it is the kind people only buy for work, khums is due on the price difference from a normal personal one. If personal use is minimal, khums is due on all of it."),
    r("KH-HOMEBUILD", "assets", "J", "614", 6174, "fatwa", "خمس ساخت تدریجی مسکن و پس‌انداز مسکن", "Building a home over several years",
      "Land and materials bought over several years are liable each year unless building bit by bit is the only way you could own a home and is normal for people like you. Money saved for a home is always liable.",
      { cond: ["Bit-by-bit is your only realistic way", "It is customary for people in your position", "Not doing it would be seen as neglecting your family"] }),
    r("KH-SELLHOME", "assets", "J", "632–633", 6190, "mixed", "خمس فروش مؤونه", "Selling your home, car or belongings",
      "A rise in the value of something you live with is not liable while you keep it. If you bought it and sell it in a later year, the gain is income of the year you sell.",
      { prec: "When it is sold within its first khums year and the money is still there at year end: the original price, and the gain on things you received as a gift" }),

    /* ---------------- khums: business and investments ---------------- */
    r("KH-CAPITAL", "assets", "J", "640", 6352, "fatwa", "خمس سرمایۀ اساسی و سرمایۀ توسعه ای", "Business capital",
      "Capital bought from this year's income is liable, whether it is the minimum you need to live or extra to grow.",
      { exc: ["Minimum capital only: if paying, even in instalments over some years, would make living at your normal standard impossible or extremely hard. If you can pay part, you pay that part"] }),
    r("KH-TOOLS", "assets", "J", "641", 6353, "fatwa", "خمس مغازه، مکان تجاری و ابزار کسب و کار", "Shops, workplaces and tools",
      "Shops, workplaces, tools, machines and work vehicles follow the same rule as business capital."),
    r("KH-GAIN-TRADE", "assets", "J", "645", 6356, "fatwa", "ترقّی قیمت مال التّجاره", "Rise in value of things held for trade",
      "If something you hold to sell for profit was already settled for khums, its later rise in value is liable at year end if you could sell at that price, even if you haven't sold."),
    r("KH-GAIN-KEEP", "assets", "J", "646", 6357, "fatwa", "ترقّی قیمت غیر مال التّجاره", "Rise in value of things not held for trade",
      "If it is settled for khums and not held for trade, a rise in value is not liable while you keep it. If you bought it, the gain counts as income in the year you sell. If you inherited it, the gain is not liable at all."),
    r("KH-INFLATION", "assets", "J", "647", 6358, "wajib", "ترقّی قیمت ناشی از تورّم", "Rise in value caused by inflation",
      "Where a rise only reflects the currency losing value and people wouldn't call it profit, khums on that part is an obligatory precaution, so you may follow another qualified jurist on it (the next most learned).",
      { prec: "The whole ruling" }),
    r("KH-PRESERVE", "assets", "J", "649", 6360, "mixed", "تبدیل پول مخمّس به طلا، ملک و مانند آن به جهت حفظ مالیّت آن", "Gold or property bought only to protect savings",
      "If you turn settled money into gold or land only to protect its value, it is not treated as trade goods, so its yearly rise is not liable. A gain when you sell is income of that year.",
      { prec: "The part of the gain that is only inflation (see ruling 647)" }),
    r("KH-SHARES", "assets", "J", "679–683", 6382, "fatwa", "خمس سهام و سود آن", "Shares and dividends",
      "Shares bought from this year's income are liable at their year-end price. Shares bought with settled money: if held for trading, the rise is liable each year; if not, only when you sell. Dividends you received are income."),
    r("KH-BANK", "assets", "J", "676–678", 6381, "fatwa", "خمس سرمایه‌گذاری بانکی و سود آن", "Bank investments and their profit",
      "The deposit follows the rule for capital. Profit follows separate rules depending on whether you made the bank your agent and what kind of bank it is.",
      { exc: ["Profit from an account without a valid agency has its own rules and may not belong to you: ask before counting it"] }),
    r("KH-RECEIVABLE", "assets", "J", "715–716", 6388, "fatwa", "مطالبات", "Money owed to you",
      "Income owed to you that you could collect on request is liable at year end. If you can't collect yet, you may wait and pay when it arrives (as income of the past year), or pay now on its present value. Settled money you lent out is not liable."),
    r("KH-DEPOSIT", "assets", "J", "717", 6389, "fatwa", "خمس پول رهن منزل", "Rent deposit (rahn)",
      "A deposit paid to a landlord from this year's income is not exempt. It is treated like other money owed to you."),

    /* ---------------- khums: debts ---------------- */
    r("KH-DEBT", "debts", "J", "703–711", 6386, "fatwa", "بدهکاری‌ها - قاعدۀ کسر", "Debts that reduce khums",
      "Having a debt does not cancel khums. Only a debt for living or business costs can be set against surplus income, and only when the timing matches.",
      { cond: ["The debt was for living or business costs", "One-off costs: the cost and the income fall in the same khums year", "Things still in use, like a home or car: only the part not already set against an earlier year's income", "You were already working when the cost arose"],
        exc: ["If you don't have a job, the income must already have existed when the cost arose, within 12 months"] }),
    r("KH-DEBT-ASSET", "debts", "J", "712–714", 6387, "fatwa", "سایر احکام بدهکاری‌ها", "Things bought with a loan",
      "A home or other need bought on credit and used is exempt. Something that isn't a need becomes liable only as you repay it from income: repay a quarter and a quarter of its current value counts."),
    r("KH-REPLACE", "debts", "J", "691–700", 6384, "mixed", "جبران مال مخمّس صرف شده در مؤونه", "Settled money you spent on living",
      "If you work and spent already-settled money on living costs, you may take the same amount out of this year's income before khums.",
      { exc: ["Not for lasting goods still in use", "Not across years: costs of a year without income can't come off the next year", "Without a job, only income that already existed when you spent the money"], prec: "Using a higher price than you paid for goods" }),
    r("KH-LOSS", "debts", "E", "1790, 1801", 2306, "mixed", "جبران خسارت", "Business losses",
      "Capital lost in business can come off the profit of the same year.",
      { prec: "Losses in one business can't be set against profits in a different kind of business, or one with separate accounts" }),

    /* ---------------- khums: past years and paying ---------------- */
    r("KH-PAST", "past", "J", "737", 6551, "mixed", "تقسیم بندی اموال افرادی که مدّتی خمس نداده اند جهت محاسبۀ خمس", "People who haven't paid for some years",
      "Things you needed and used in the year you earned the money are exempt. Things that weren't a need are liable at today's price. Things bought with money that was already a year old are usually liable at the price you paid, or today's price if held for trade.",
      { prec: "If the currency has lost a great deal of value (around 20 times or more), settle for a larger amount" }),
    r("KH-PAST-DOUBT", "past", "E", "1814", 2306, "wajib", "مصالحه در موارد مشکوک", "You aren't sure what you owe",
      "If you don't know whether something was bought and used in the same year, you settle with a qualified jurist in proportion to how likely it is that khums is due.",
      { prec: "The settlement for doubtful items" }),
    r("KH-SETTLE", "past", "J", "719–723", 6391, "mixed", "احکام مربوط به مصالحه یا دستگردان و قاعدۀ رُبع", "Settlement and paying in instalments",
      "If you can't pay at once without severe hardship, the authority or a representative may turn the khums into a debt that you pay off as you are able. Paying from a later year's income has extra rules.",
      { cond: ["Needs the authority or an authorised representative", "Pay as soon as you are able, without neglect"], prec: "When you know the money won't be spent before year end, pay on it at once" }),
    r("KH-DELAY", "past", "J", "725", 6393, "fatwa", "شرایط مربوط به جواز تأخیر در پرداخت خمس با اجازه حاکم شرع", "Paying late",
      "Delaying khums needs permission from the authority or a representative, and is allowed only when paying now is impossible or severely hard."),
    r("KH-SPLIT", "paying", "E", "1851", 2312, "mixed", "سهم امام و سهم سادات", "Where khums goes",
      "Khums has two halves. One half goes to a sayyid who is poor, a poor orphan, or stranded on a journey. The other half, the Imam's share, goes to a fully qualified jurist or is spent as he authorises.",
      { prec: "The jurist should be the most learned and aware of public affairs" }),
    r("KH-SADAT", "paying", "E", "1852–1861", 2312, "mixed", "شرایط کسانی که مستحقّ سهم سادات‌اند", "Who can receive the sayyids' share",
      "The recipient must be a Twelver Shia sayyid in genuine need, known or confirmed to be a sayyid, and must not use it for sin.",
      { prec: "No more than one year's living costs to one person, not to your own dependants for costs you must cover, and not to someone who drinks, abandons prayer or sins openly" }),
    r("KH-INKIND", "paying", "E", "1805, 1864", 2306, "mixed", "پرداخت خمس از عین مال یا قیمت آن", "Paying in money or goods",
      "Khums can be paid from the property itself or as money.",
      { prec: "Paying with other goods needs a qualified jurist's permission" }),

    /* ---------------- zakat on wealth ---------------- */
    r("ZK-ITEMS", "zakat", "E", "1871", 2314, "mixed", "موارد وجوب زکات مال", "What zakat applies to",
      "Zakat applies to wheat, barley, dates, raisins, gold, silver, camels, cattle, and sheep and goats, plus trade goods. Ordinary cash and bank balances are not on this list.",
      { prec: "Trade goods" }),
    r("ZK-YEAR", "zakat", "J", "860–862", 6874, "fatwa", "سال زکاتی", "The zakat year",
      "Livestock, gold and silver: zakat falls due after 11 full lunar months. Trade goods: after 12 full lunar months. The zakat year is always lunar. Crops have no one-year condition."),
    r("ZK-OWNER", "zakat", "E", "1874, 1878", 2315, "fatwa", "شرایط واجب شدن زکات", "Conditions on the owner",
      "For gold, silver and trade goods the owner must be adult and sane all year. For everything except crops, you must have been able to use the property freely."),
    r("ZK-CROP-NISAB", "zakat", "J", "871–872", 6883, "fatwa", "غلّات مذکور، به حدّ نصاب معیّن برسد", "Minimum harvest",
      "Zakat applies once the dried crop reaches 300 sa', about 847 kg. If it falls below that after drying, nothing is due."),
    r("ZK-CROP-RATE", "zakat", "J", "883, 886–893", 6888, "fatwa", "مقدار زکات غلّات چهار‌گانه", "Rate for crops",
      "10% if watered by rain, rivers or ground moisture. 5% if watered by pump, bucket or similar. 7.5% if people would say it was watered by both."),
    r("ZK-CROP-COST", "zakat", "J", "898–902", 6890, "mixed", "مخارج و هزینه‌های محصول زکوی", "Growing costs",
      "Costs and seed can't be taken off before checking the minimum. Crop the government takes as tax in kind is left out of what you pay on.",
      { prec: "Not taking growing costs off the zakat either" }),
    r("ZK-GOLD", "zakat", "E", "1912", 2317, "fatwa", "نصاب طلا", "Minimum for gold coins",
      "First minimum: 15 common mithqals of gold coin (69.12 g). After that, each full 3 mithqals more is counted. The rate is 1/40 (2.5%)."),
    r("ZK-SILVER", "zakat", "E", "1913", 2318, "mixed", "نصاب نقره", "Minimum for silver coins",
      "First minimum: 105 common mithqals of silver coin. After that, each full 21 mithqals more is counted. The rate is 1/40 (2.5%).",
      { prec: "If unsure whether you reach the minimum, check" }),
    r("ZK-COIN", "zakat", "J", "921–924", 6901, "mixed", "طلا یا نقره، مسکوک بوده و معامله با آن رایج باشد", "Only coins in use as money",
      "Zakat applies only to gold or silver coins that people actually use as money. Jewellery and bars have none, and neither do banknotes. The source notes that gold and silver aren't used as money today, so in practice this zakat doesn't currently arise.",
      { prec: "Coins worn as ornaments that are also in use as money" }),
    r("ZK-CAMEL", "zakat", "J", "940", 6909, "fatwa", "نصاب شتر", "Camel table",
      "Starts at 5 camels (one sheep) and goes up in steps. From 121, one camel in its third year for every 40, or one in its fourth year for every 50, or a mix, leaving no more than 9 uncounted."),
    r("ZK-COW", "zakat", "J", "942", 6909, "mixed", "نصاب گاو", "Cattle table",
      "30 cattle: one calf in its second year. 40: one female calf in its third year. From 60, count in groups of 30 and 40, leaving no more than 9 uncounted.",
      { prec: "The calf for 30 should be male" }),
    r("ZK-SHEEP", "zakat", "J", "943–944", 6909, "fatwa", "نصاب گوسفند", "Sheep and goats table",
      "40: one. 121: two. 201: three. 301: four. From 400: one for every full hundred. Numbers between steps add nothing."),
    r("ZK-SHEEP-AGE", "zakat", "E", "1932", 2322, "wajib", "سن گوسفند زکات", "Age of the sheep you give",
      "A sheep given as zakat should be at least in its second year, a goat in its third.", { prec: "The whole ruling" }),
    r("ZK-GRAZE", "zakat", "J", "933–937", 6907, "mixed", "حیوانات مذکور در تمام سال از چراگاه‌های طبیعی چرا نمایند", "Grazing",
      "Livestock must live on natural pasture all year. If they eat cut fodder or planted crops for more than a little of the year, no zakat is due.",
      { prec: "Pasture you bought or rented that nobody planted" }),
    r("ZK-WORKING", "zakat", "E", "1923", 2319, "wajib", "حیوانات کاری", "Working animals",
      "Light work doesn't matter. If the animals work a lot, zakat should still be paid as an obligatory precaution.", { prec: "Zakat on animals that work a lot" }),
    r("ZK-TRADE", "zakat", "E", "Business goods", 2323, "wajib", "زکات مال التّجاره", "Trade goods",
      "As an obligatory precaution, zakat of 1/40 (2.5%) is due on goods bought to sell for profit.",
      { cond: ["Owner is adult and sane", "Got by an exchange such as buying", "Worth at least 15 mithqals of gold coin or 105 mithqals of silver coin", "A full lunar year since you decided to trade in them", "You meant to trade in them all year", "You could use them freely all year", "All year they could be sold for at least what they cost"], prec: "The whole ruling" }),
    r("ZK-TRADE-NISAB", "zakat", "J", "962", 6919, "wajib", "مال التّجاره به حدّ نصاب برسد", "Minimum for trade goods",
      "The minimum is the same as for gold and silver coins.", { prec: "Zakat on trade goods as a whole" }),
    r("ZK-TRADE-COST", "zakat", "J", "965", 6922, "wajib", "مال التّجاره در تمام سال، به اندازۀ قیمت اصل آن یا بیشتر، قابل فروش باشد", "Trade goods must hold their cost price",
      "If for part of the year the goods couldn't be sold for what they cost, no zakat is due on them.", { prec: "Zakat on trade goods as a whole" }),

    /* ---------------- zakat al-fitra ---------------- */
    r("FT-WHO", "fitra", "E", "2003–2005", 2328, "fatwa", "شرایط واجب شدن زکات فطره", "Who pays",
      "An adult, sane person who isn't poor at sunset on the eve of Eid pays for themselves and everyone they support, whatever their age or faith. Someone who can't cover a year's living costs, and has no work that does, doesn't owe it."),
    r("FT-FOOD", "fitra", "J", "1055–1057", 7354, "mixed", "فطریه برای هر نفر یک صاع از خوراکی‌های معمول و رایج در شهر یا روستایش باشد", "How much",
      "One sa', about 3 kg, per person of a food that is a common staple where you live, or its price there. Half the weight of a food that costs twice as much is not enough.",
      { prec: "Don't give a food that isn't a common staple locally" }),
    r("FT-GUEST", "fitra", "J", "1042–1043", 7209, "mixed", "زکات فطرۀ مهمان", "Guests",
      "You pay for a guest who arrives before sunset, stays the night and is counted as in your care. A guest invited only for iftar doesn't count.",
      { prec: "A guest who arrives after sunset and is counted as in your care" }),
    r("FT-TIME", "fitra", "J", "1062–1069", 7359, "mixed", "زمان ادای زکات فطره یا کنار گذاشتن آن", "When to pay",
      "If you don't pray the Eid prayer, you have until noon (zuhr) on Eid day. Paying before Ramadan isn't valid.",
      { prec: "If you pray the Eid prayer, pay or set it aside before it. If you missed noon, still pay, without calling it on time or late" }),
    r("FT-SAYYID", "fitra", "E", "2018", 2328, "fatwa", "فطریۀ غیر سیّد به سیّد", "Sayyids",
      "Someone who isn't a sayyid can't give their fitra to a sayyid."),
    r("FT-MOVE", "fitra", "E", "2044", 2330, "wajib", "انتقال زکات فطره", "Keep it local",
      "Don't send it elsewhere if someone eligible lives near you.", { prec: "The whole ruling" }),

    /* ---------------- kaffarah ---------------- */
    r("KF-FAST", "kaf", "J", "156–159", 5766, "mixed", "مواردی که قضا و کفّارۀ روزه واجب است", "When a broken fast needs kaffarah",
      "You owe kaffarah, as well as making up the day, if you broke a Ramadan fast on purpose by eating, drinking, intercourse, masturbation, or staying in janabah until dawn. Not knowing that kaffarah applies doesn't cancel it.",
      { cond: ["Done on purpose and by your own choice"], exc: ["You were forced or had no choice", "You were sure, without any doubt, that it doesn't break the fast"],
        prec: "Staying without ghusl after menstruation or childbirth bleeding until dawn. Also when you neglected to learn the ruling and suspected that the act breaks the fast", rec: "Pay it also for vomiting on purpose, or for a false statement about God, the Prophet or the Imams" }),
    r("KF-RAMADAN", "kaf", "J", "165–170", 5770, "mixed", "کفّارۀ افطار عمدی در ماه مبارک رمضان", "Breaking a Ramadan fast on purpose",
      "For each day, either fast two months in a row or give sixty poor people one mudd (about 750 g) of food each. The third choice, freeing a slave, isn't possible today. If you can do neither, give a mudd to as many poor people as you can, and if you can't do that, ask God's forgiveness.",
      { prec: "If you become able later, complete it", rec: "If the fast was broken with something forbidden, do all that is possible of the three, not just one" }),
    r("KF-ONEDAY", "kaf", "J", "172–178", 5770, "mixed", "کفّارۀ افطار عمدی در ماه مبارک رمضان", "Several acts on one day, and a spouse who was forced",
      "One day needs one kaffarah, however many times the fast was broken. If husband and wife both agreed, each pays one. A wife who was forced owes none.",
      { prec: "A husband who forces his fasting wife into intercourse pays a second kaffarah for that" }),
    r("KF-LATEQADA", "kaf", "J", "1094–1095", 7366, "fatwa", "کفّاره‌های ترتیبی", "Breaking a Ramadan make-up fast after noon",
      "Feed ten poor people. Only if you can't, fast three days. If you can't do that either, ask God's forgiveness.", { rec: "Fast the three days in a row" }),
    r("KF-COVENANT", "kaf", "J", "1098–1099", 7367, "fatwa", "کفّاره‌های تخییری", "Breaking a covenant, or i'tikaf",
      "For breaking a valid covenant with God, or ending an obligatory i'tikaf by intercourse: fast two months in a row or feed sixty poor people. The choice is yours."),
    r("KF-OATH", "kaf", "J", "1100–1101", 7368, "fatwa", "کفّاره‌های مرکّب از تخییری و ترتیبی", "Breaking an oath or a vow",
      "Feed ten poor people or clothe them. Only if you can't do either, fast three days in a row. If you can't do that, ask God's forgiveness."),
    r("KF-DISAVOW", "kaf", "J", "1103", 7369, "fatwa", "کفّاره‌های معیّنه", "Swearing by disowning God or the religion",
      "Swearing this way is forbidden. Someone who does and then breaks it feeds ten poor people, or asks God's forgiveness if unable."),
    r("KF-GRAVE", "kaf", "J", "1105–1106", 7370, "mixed", "کفّاره‌های جمع", "Killing, abortion and zihar",
      "Killing, deliberate abortion and zihar have heavier kaffarahs of their own, and may also involve blood money. The app doesn't work them out. Speak to the office.", { prec: "The kaffarah for abortion before the soul has entered the fetus" }),
    r("KF-UNABLE", "kaf", "J", "1122–1128", 7375, "mixed", "ناتوانی از انجام تمام یا بعضی از موارد کفّاره", "When you aren't able",
      "You are unable to fast if it would harm you or be extremely hard. You are unable to feed or clothe if you have nothing beyond your own and your family's needs and your debts. You needn't wait to become able, unless the obstacle will soon pass. If you can do nothing for a covenant or i'tikaf, fast eighteen days, and if you can't, ask God's forgiveness.",
      { prec: "For accidental killing, fast eighteen days and also ask forgiveness", rec: "Fast the eighteen days in a row" }),
    r("KF-FOOD", "kaf", "J", "1129–1134", 7376, "mixed", "کیفیّت اطعام فقرا جهت کفّاره", "How to feed the poor",
      "Give each person one mudd (about 750 g) of food to keep, such as bread, rice, wheat, dates or pulses, or feed them until they are full. You can't give more to fewer people: sixty means sixty different people.",
      { prec: "For an oath or vow, food you hand over should be wheat or wheat flour. When children and adults eat together, two children count as one", rec: "Give each person two mudd" }),
    r("KF-CLOTHES", "kaf", "J", "1139–1142", 7377, "mixed", "مسائل مربوط به اعطای لباس به فقرا بابت کفّاره", "Clothing the poor",
      "Give each person one proper garment to keep, such as a shirt or trousers. Used clothes are fine if they aren't worn out. Shoes, socks and hats don't count.",
      { prec: "A garment for a baby of a month or two, or a pure silk one for a man, isn't enough", rec: "Give each person two garments" }),
    r("KF-MONEY", "kaf", "J", "1143–1146", 7378, "mixed", "اعطای پول کفّاره به فقرا و وکیل گرفتن برای آن", "Giving money instead of food",
      "Handing over money doesn't count. You may give the money to the person, or to someone you trust, to buy the food for you, and your duty ends only once that has really been done.",
      { prec: "If you aren't confident that it was done, don't rely on the agent's word alone. An agent who acts for several people must intend each payment for a particular one of them" }),
    r("KF-WHO", "kaf", "J", "1147–1152", 8054, "mixed", "شرایط مستحقّین کفّاره", "Who can receive kaffarah",
      "A poor Muslim you don't have to support yourself. Parents, children and a permanent wife can't receive it from you. Other relatives can. It mustn't be spent on sin.",
      { prec: "The person should be a Twelver Shia, and not someone who abandons prayer, drinks alcohol or sins openly", rec: "Give it to someone who isn't a sayyid, if you aren't one" }),
    r("KF-TIME", "kaf", "J", "1153–1157", 7379, "mixed", "مسائل متفرّقه کفّارات", "When to pay, and paying for someone else",
      "You may pay later as long as you aren't neglecting it. Nobody can do a living person's fasts for them. After a death the heirs only have to pay it if the will says so, from a third of the estate.",
      { prec: "A payment someone makes for you without your permission doesn't count", rec: "Pay as soon as you can" }),
    r("KF-MOURN", "kaf", "J", "1114–1116", 7372, "rec", "کفّارات متفرّقه", "Recommended kaffarahs",
      "For a few other acts, such as some extreme forms of mourning, kaffarah is a recommended precaution only. The app doesn't count these as owed.", { rec: "The whole ruling" }),

    /* ---------------- fidya ---------------- */
    r("FD-ILLNESS", "fid", "J", "185–190", 5771, "fatwa", "فدیۀ سالانه", "Illness that lasts until the next Ramadan",
      "If the same illness keeps you from making up the days until the next Ramadan, you don't make them up. You give a poor person one mudd (about 750 g) of food for each day. If it lasts for years, only the last Ramadan is made up.",
      { cond: ["Paying before the time for making up has passed doesn't count"] }),
    r("FD-OTHER", "fid", "E", "1672–1673", 2294, "mixed", "ادامۀ عذر غیر بیماری تا ماه رمضان بعد", "Another excuse that lasts until the next Ramadan",
      "If the reason was something other than illness, such as travel, or a mix of the two, you still make up the days.", { prec: "Also giving one mudd of food for each day" }),
    r("FD-DELAY", "fid", "J", "193–198", 5772, "mixed", "کفّارۀ تأخیر", "Not making up the days before the next Ramadan",
      "If you could have made up the days and left it on purpose until the next Ramadan, you make them up and give a poor person one mudd (about 750 g) of food for each day. Not knowing about this payment doesn't cancel it.",
      { exc: ["You didn't know you had to make them up, and weren't at fault for not knowing"], prec: "When the fast was missed without any excuse, and when you meant to make it up but a new excuse came first" }),
    r("FD-ONCE", "fid", "J", "207–209", 5778, "fatwa", "احکام دیگر کفّاره روزه", "It doesn't grow with the years",
      "However many years you delay, you owe one mudd for each day, once. You can give the food for several days to one poor person. You needn't pay at once, but don't neglect it."),
    r("FD-OLD", "fid", "J", "199–202", 5774, "fatwa", "گروه اوّل از موارد فدیۀ روزانه", "Old age",
      "If fasting is extremely hard because of old age, you don't have to fast. You give one mudd of food for each day. If you can't fast at all, nothing is owed.", { rec: "Make up the days if you become able after Ramadan" }),
    r("FD-THIRST", "fid", "J", "203", 5775, "fatwa", "گروه دوّم از موارد فدیۀ روزانه", "An illness that causes severe thirst",
      "If the illness makes fasting extremely hard, you give one mudd of food for each day and don't make the days up. If you can't bear the thirst at all, nothing is owed."),
    r("FD-PREG", "fid", "J", "204", 5776, "fatwa", "گروه سوم از موارد فدیۀ روزانه", "Close to giving birth",
      "A woman close to giving birth, when fasting would harm her or the baby, doesn't fast. She gives one mudd of food for each day and makes the days up later."),
    r("FD-NURSE", "fid", "J", "205–206", 5777, "mixed", "گروه چهارم از موارد فدیۀ روزانه", "Breastfeeding",
      "A nursing woman with little milk, when fasting would harm her or the child, doesn't fast. She gives one mudd of food for each day and makes the days up later.",
      { exc: ["Days missed for menstruation or travel need making up but no fidya"], prec: "She may leave the fast only if there is no other way to feed the child, such as formula or another nurse" }),
    r("FD-FOOD", "fid", "J", "1104", 7369, "fatwa", "کفّاره‌های معیّنه", "It must be food the person keeps",
      "Hand over one mudd (about 750 g) of food for each day so that it belongs to the poor person. Serving them a meal isn't enough."),

    /* ---------------- radd al-mazalim ---------------- */
    r("RM-WHAT", "radd", "Q", "Questions 1–2", "0927", "mixed", "ردّ مظالم", "What radd al-mazalim is",
      "Property you took or damaged unjustly and never paid back. If you know the owner, return it to them. If you don't, or have lost hope of finding them, it goes to a needy, devout person as charity.",
      { prec: "Get permission from the religious authority before giving it away" }),
    r("RM-ABSENT", "radd", "J3", "925–926", 7005, "mixed", "کیفیّت ادای بدهی به طلبکاری که در دسترس نیست", "The owner is known but can't be reached",
      "While there is real hope of finding them or their heirs, keep looking and write the debt in your will. Once you have lost hope, pay it to eligible poor people as radd al-mazalim.",
      { prec: "Pay with the permission of the religious authority or a representative" }),
    r("RM-UNKNOWN", "radd", "J3", "929–930", 7007, "mixed", "نامعلوم بودن طلبکار", "You don't know who the owner is",
      "If a search could find them, you must search. If it is one of a few people, settle with all of them, or draw lots if that isn't possible. If it could be anyone and you have lost hope, give the amount to eligible poor people on the owner's behalf without delay.",
      { prec: "Getting the agreement of everyone in a small group, and the permission of the religious authority or a representative before giving it to the poor" }),
    r("RM-FOUND", "radd", "J3", "1456–1460", 7632, "mixed", "حکم مال مجهول المالک", "You still have something whose owner is unknown",
      "Look for the owner until you lose hope. Then give the thing itself, or its value, to a poor person on the owner's behalf.",
      { prec: "Permission of the religious authority for giving it, selling it or valuing it. If the owner appears later and doesn't accept what you did, you owe them" }),
    r("RM-MIXED", "radd", "E", "1830–1835", 2309, "mixed", "مال حلال مخلوط به حرام", "Lawful and unlawful money mixed together",
      "If you know neither the amount nor the owner, and can't tell if it is more or less than a fifth, paying one fifth makes the rest lawful. If you know the amount but not the owner, give that amount as charity on their behalf. If you know the owner but not the amount, agree on it, or give at least what you are sure of.",
      { prec: "The fifth goes to someone who can receive both khums and radd al-mazalim. Giving a known amount as charity needs the permission of a fully qualified jurist. If the mixing was your fault, give more than the amount you think likely" }),
    r("RM-WHO", "radd", "J3", "931–939", 7008, "mixed", "شرایط مستحقین ردّ مظالم", "Who can receive it",
      "A poor Twelver Shia you don't have to support yourself. It can't go to mosques, shrines, organisations or ceremonies, and you can't keep it even if you are poor.",
      { prec: "Not to someone who abandons prayer, drinks alcohol or sins openly", rec: "Give it to someone who isn't a sayyid, if you aren't one" }),

    /* ---------------- vows, oaths, covenants ---------------- */
    r("ND-FORM", "nadhr", "J", "1183–1187", 7389, "mixed", "کیفیّت محقّق شدن نذر", "How a vow is made",
      "A vow must be said aloud, in any language, and must be for God by name, such as “For God, I must fast one day”. An intention in the heart, or a vow in the name of the Prophet's family alone, isn't a vow. You can't make one for someone else.",
      { prec: "Wordings such as “O God, I must…” or “I vowed to God that…”" }),
    r("ND-PERSON", "nadhr", "J", "1191", 7391, "fatwa", "شرایط نذر کننده", "Who can make a vow",
      "An adult of sound mind who means it and isn't forced. A vow made in anger without really meaning it doesn't count."),
    r("ND-ABLE", "nadhr", "J", "1192–1193", 7392, "mixed", "قدرت عمل به نذر بدون مشقّت زیاد و ضرر قابل توجّه", "It must be possible",
      "A vow you can't carry out, or only with extreme hardship or real harm, isn't valid. If that happens later, the vow ends.",
      { prec: "For vowed fasts you became unable to do: one mudd of food for each day to a poor person, or two mudd to someone who fasts for you" }),
    r("ND-MERIT", "nadhr", "J", "1195–1202", 7393, "fatwa", "رجحان داشتن مورد نذر", "It must be something good",
      "You can vow to do something recommended or required, or to avoid something forbidden or disliked. An ordinary act counts only if you meant a good religious purpose by it. If a parent forbids it, it loses its merit and the vow ends."),
    r("ND-CONSENT", "nadhr", "J", "1203–1204", 7394, "mixed", "اجازۀ شوهر در مورد نذر همسر", "A wife's vow",
      "A wife's vow that conflicts with her husband's marital rights isn't valid without his agreement. Vows of charity, hajj, zakat, kindness to parents and keeping family ties don't need it.",
      { prec: "Other vows about her own property also need his agreement" }),
    r("ND-FULFIL", "nadhr", "J", "1205–1213", 7395, "mixed", "احکام وفای به نذر و تخلّف از عمل به آن", "Keeping a vow",
      "Do it exactly as you said, including the day. If you gave no amount, the least that counts is enough. Breaking it on purpose needs kaffarah, the same as for an oath. A vowed fast that was missed is also made up.",
      { prec: "Making up a vowed prayer whose time has passed" }),
    r("ND-MONEY", "nadhr", "J", "1214–1222", 7395, "fatwa", "احکام وفای به نذر و تخلّف از عمل به آن", "Money that was vowed",
      "It goes only where you vowed it. Money for a shrine with no stated use goes to its upkeep, or else to visitors in need. Someone named in the vow may refuse it, which ends the vow.",
      { rec: "If you die before paying, adult heirs give it from their own share" }),
    r("ND-DOUBT", "nadhr", "J", "1223–1229", 7396, "fatwa", "احکام شک در نذر", "You don't remember the details",
      "If you forgot the amount, the smallest you are sure of is enough. If you know the amount but not how much you have done, do the part you doubt.", { rec: "Give the larger amount" }),
    r("ND-OATH", "nadhr", "J", "1173–1180", 7387, "fatwa", "احکام وفای به قسم و تخلّف از عمل به آن", "Keeping an oath",
      "Do it as you swore. Breaking it on purpose needs kaffarah. Forgetting, a mistake, being forced or having no choice doesn't, but what is left of the oath still stands."),
    r("ND-OATHCOND", "nadhr", "E", "2688–2691", 8233, "mixed", "شرایط قسم", "A valid oath",
      "You were an adult of sound mind, free and meant it. You said it aloud by the name of God. It was possible, and not wrong or discouraged. A father can end his child's oath and a husband his wife's.", { prec: "An oath that was only written by someone able to speak" }),
    r("ND-COVENANT", "nadhr", "J", "1230–1235", 7397, "fatwa", "احکام عهد", "A covenant with God",
      "A covenant is a promise made aloud to God. The conditions are like those of an oath. Breaking it on purpose needs the larger kaffarah: two months of fasting or feeding sixty poor people."),

    /* ---------------- recommended charity ---------------- */
    r("SQ-GOOD", "sadaqa", "J3", "1319", 7587, "mustahabb", "استحباب صدقه در اول روز و شب", "Giving charity",
      "Charity is recommended, especially early in the day and early in the night. It is never a debt."),
    r("SQ-WHO", "sadaqa", "J3", "1331–1335", 7595, "mixed", "شرایط صدقه دهنده و صدقه گیرنده", "Who can give and receive charity",
      "Recommended charity can go to someone who isn't poor, though a poor person is better. Anyone may give it to a sayyid.",
      { prec: "A small amount given to ward off harm, when it would humiliate a sayyid who receives it from someone who isn't one" }),
    r("SQ-KEEP", "sadaqa", "J3", "1327", 7591, "wajib", "حقّ فسخ در صدقه", "Taking charity back", "Don't reserve a right to take charity back, and don't use one if you did.", { prec: "The whole ruling" }),
    r("SQ-CHARITY", "sadaqa", "J3", "1336–1337", 7596, "fatwa", "کیفیّت تصرّف مؤسّسات خیریّه در مبالغ دریافتی", "Giving through a charity",
      "A charity may use donations for its own running costs only if the donors meant to allow that. When it passes on kaffarah, khums, zakat or radd al-mazalim, the rules for each of those still apply.")

  ];
  LIST.forEach(function (x) { if (/^(KF|FD|RM|ND|SQ)-/.test(x.id)) x.checked = "2027-01-01"; });

  // How the calculator uses a ruling, in words. The values are in PARAMS and DUTIES.
  var CALC = {
    "KH-INCOME": "amount that counts × 20%", "KH-SPLIT": "khums ÷ 2 for each half", "ZK-CROP-NISAB": "due from 847 kg of dried crop", "ZK-CROP-RATE": "weight × 10%, 5% or 7.5%",
    "ZK-GOLD": "69.12 g, then every 13.824 g: weight × 1/40", "ZK-SILVER": "483.84 g, then every 96.768 g: weight × 1/40", "ZK-TRADE": "value × 1/40", "FT-FOOD": "people × 3 kg",
    "KF-RAMADAN": "days × 60 people × 0.75 kg, or two months of fasting for each day", "KF-LATEQADA": "days × 10 people × 0.75 kg, otherwise 3 days of fasting for each", "KF-COVENANT": "times × 60 people × 0.75 kg, or two months of fasting for each",
    "KF-OATH": "times × 10 people × 0.75 kg or 10 garments, otherwise 3 days of fasting for each", "KF-DISAVOW": "times × 10 people × 0.75 kg",
    "FD-FOOD": "days × 0.75 kg", "FD-ONCE": "days × 0.75 kg, once, whatever the number of years", "ND-ABLE": "days × 0.75 kg, for fasts only", "RM-MIXED": "mixed amount × 20%"
  };
  LIST.forEach(function (x) { x.calc = CALC[x.id] || ""; });

  // Every number the engines use. To follow a changed ruling, change it here, add a line to HISTORY and raise VERSION.
  var PARAMS = {
    khums: { part: 5 }, // one fifth
    crops: { min: 847, near: 830, rates: { natural: ["0.1", "10%"], pumped: ["0.05", "5%"], both: ["0.075", "7.5%"] } },
    // milligrams: 1 common mithqal = 24 nukhud x 0.192 g = 4.608 g
    metal: { gold: { first: 69120, step: 13824, label: "69.12 g (15 mithqals)" }, silver: { first: 483840, step: 96768, label: "483.84 g (105 mithqals)" } },
    zakatPart: 40, // one fortieth, for coins and trade goods
    fitraKg: 3, mudd: "0.75" // kg
  };
  // What each kaffarah asks for. feed / clothe = number of people, fast = days, free = the choice between them is yours,
  // then = days of fasting only if nothing before it is possible, rest = what is left when nothing is possible.
  var DUTIES = {
    kaf: {
      ramadan: { feed: 60, fast: 60, free: true, rest: "some", rules: ["KF-RAMADAN", "KF-FAST"] },
      qada: { feed: 10, then: 3, rest: "pray", rules: ["KF-LATEQADA"] },
      vow: { feed: 10, clothe: 10, then: 3, rest: "pray", wheat: true, rules: ["KF-OATH", "ND-FULFIL"] },
      oath: { feed: 10, clothe: 10, then: 3, rest: "pray", wheat: true, rules: ["KF-OATH", "ND-OATH"] },
      covenant: { feed: 60, fast: 60, free: true, rest: "eighteen", rules: ["KF-COVENANT", "ND-COVENANT"] },
      itikaf: { feed: 60, fast: 60, free: true, rest: "eighteen", rules: ["KF-COVENANT"] },
      disavow: { feed: 10, rest: "pray", rules: ["KF-DISAVOW"] },
      grave: { consult: true, rules: ["KF-GRAVE"] }
    }
  };
  // Which value a ruling asks for. This is not always today's market price.
  var BASIS = {
    date: ["Value on your khums date", "Savings, unused things, stock and investments from this year's income count at what they are worth on your khums date, not at what you paid.", ["KH-UNUSED", "KH-SHARES"]],
    rise: ["Only the rise since khums was settled", "For something already settled and held for trade, the price you could sell at on your khums date, less its value when it was last settled.", ["KH-GAIN-TRADE", "KH-INFLATION"]],
    sale: ["No yearly valuation", "Something already settled that you aren't trading isn't revalued each year. If you bought it, the gain is income in the year you sell.", ["KH-GAIN-KEEP", "KH-PRESERVE"]],
    paid: ["The price you paid", "Bought by card, transfer or credit with money that already owed khums: what you paid counts, not what it is worth now.", ["KH-PAST"]],
    share: ["The share you have repaid", "Bought on credit and not a need: today's value, multiplied by the share repaid from income.", ["KH-DEBT-ASSET"]],
    none: ["No valuation needed", "Something you need, use and can normally afford is exempt whatever it is worth.", ["KH-LIVING"]]
  };
  // What changed, newest first. kind: new = added, text = clearer wording only, ruling = the ruling or a number changed (saved figures may be out of date).
  var HISTORY = [
    { v: "2027-01-01", ids: LIST.filter(function (x) { return /^(KF|FD|RM|ND|SQ)-/.test(x.id); }).map(function (x) { return x.id; }), kind: "new", text: "Added the rulings on kaffarah, fidya, radd al-mazalim, vows and charity." },
    { v: "2027-01-01", ids: ["KH-LIVING"], kind: "text", text: "The summary now also names fulfilling vows and kaffarah, as the source does." },
    { v: "2026-12-22", ids: [], kind: "new", text: "First version." }
  ];
  // Questions the sources we read don't settle, or where we had to choose a reading. Shown in the app and in docs/khums-zakat.md.
  var OPEN = [
    ["Q1", "Gold between two steps", "The source says less than 3 extra mithqals add nothing and 3 or more do. For 19 mithqals we count 18 (whole steps). The page gives no example of this case.", "ZK-GOLD"],
    ["Q2", "Trade goods between two steps", "The source gives trade goods the same minimum as gold and silver coins but doesn't say whether amounts between steps are left out. We apply 1/40 to the full value, the larger figure.", "ZK-TRADE-NISAB"],
    ["Q3", "Gold or silver minimum for trade goods", "The source says either one. We use whichever is reached first (the lower).", "ZK-TRADE"],
    ["Q4", "Cryptocurrency", "We found no ruling on khums for cryptocurrency on the official site. The app treats it as savings or an investment under the general rules and marks it conditional.", "KH-INCOME"],
    ["Q5", "How much of a price rise is only inflation", "No formula is given. The app counts the whole rise and tells you that the inflation part is an obligatory precaution.", "KH-INFLATION"],
    ["Q6", "Large currency falls and old debts", "For a fall of around 20 times or more the source says to settle for more, without saying how much. The app doesn't calculate this.", "KH-PAST"],
    ["Q7", "Debts on lasting goods over several years", "What is still deductible after partial repayments and earlier set-offs needs a history we can't rebuild. You enter what was already set off, and the result stays conditional.", "KH-DEBT"],
    ["Q8", "Paying this year's khums from next year's income", "The quarter rule changes the amount in some cases. The app doesn't apply it: ask the office.", "KH-SETTLE"],
    ["Q9", "Income that arrives in the month your khums year changes", "The app stores income per month, not per day. You tell it how much arrived on or after your khums date.", "KH-YEAR-JOB"],
    ["Q10", "Profit from ordinary savings accounts", "The rules depend on the bank and on agency. The app doesn't decide it.", "KH-BANK"],
    ["Q11", "Goodwill, pensions, insurance, livestock farming, gardens and apartments under construction", "The official book has separate rulings on each. They are not in the calculator yet.", "KH-CAPITAL"],
    ["Q12", "The same animals or goods under both khums and zakat", "The order matters (ruling 583). The app shows the two separately and doesn't combine them.", "ZK-YEAR"],
    ["Q13", "Fresh dates and other special crop cases", "Rulings differ by type of date, two harvests a year and several farms. The app handles one dried harvest at a time.", "ZK-CROP-NISAB"],
    ["Q14", "Mines, treasure, diving and similar khums", "These are other kinds of khums with their own rules. They are not included.", "KH-INCOME"],
    ["Q15", "Every summary in the app", "Entries were written from machine-made summaries of the official pages. A knowledgeable person should compare each one with the source.", ""],
    ["Q16", "New excuse after neglecting make-up fasts", "The Persian book states the food payment as a ruling, and the English edition marks it as obligatory precaution. We show it as conditional.", "FD-DELAY"],
    ["Q17", "Fidya and radd al-mazalim as living costs", "The list of living costs names charity, vows and kaffarah, but not fidya or radd al-mazalim. We leave those two out of living costs, which gives the higher khums.", "KH-LIVING"],
    ["Q18", "Mixed money when you have a rough idea of the amount", "The one-fifth rule is for when you can't tell if the unlawful part is more or less than a fifth. If you know it is more, or less, but not how much, the app doesn't calculate it.", "RM-MIXED"],
    ["Q19", "Counting two months of fasting", "Two lunar months can be 58 to 60 days, and there are rules on days in a row that the app doesn't check. You tell it when the fasting is complete.", "KF-RAMADAN"],
    ["Q20", "Market price of pure metal and the price of coins", "Live prices are for pure metal. Coins usually cost more. The app shows the metal price as a guide only and never fills in the coin price.", "ZK-TRADE-NISAB"]
  ].map(function (q) { return { id: q[0], title: q[1], text: q[2], rule: q[3] }; });
  var BY = {}; LIST.forEach(function (x) { BY[x.id] = x; });
  var VERSION = HISTORY[0].v;
  // Changes after version `since`, and which of them touch the rulings in `ids` in a way that can change a figure.
  function changes(since, log) { return (log || HISTORY).filter(function (h) { return h.v > String(since || ""); }); }
  function affected(since, ids, log) { return changes(since, log).filter(function (h) { return h.kind === "ruling" && h.ids.some(function (i) { return (ids || []).indexOf(i) >= 0; }); }); }
  function history(id, log) { return (log || HISTORY).filter(function (h) { return h.ids.indexOf(id) >= 0; }); }
  return { VERSION: VERSION, LIST: LIST, OPEN: OPEN, CLASSES: CLASSES, EDITIONS: EDITIONS, PARAMS: PARAMS, DUTIES: DUTIES, BASIS: BASIS, HISTORY: HISTORY, changes: changes, affected: affected, history: history, get: function (id) { return BY[id] || null; } };
});
