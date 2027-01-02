// Kaffarah, fidya, radd al-mazalim, vows and charity: one separate engine for each. Pure functions, like engine.js.
// How much each duty asks for comes from rules.js (PARAMS, DUTIES). Nothing here turns one duty into another or treats them as equal.
// Result: {due, open, status, why, needs, rules, formula, give, units, unit, kg, money, ...}
//   units/unit   what has to be done, counted: "people", "garments", "days" (of fasting) or "portions" (one mudd of food)
//   money        what it costs to buy, when a price is known. Money is never the duty itself for kaffarah and fidya
(function (root, make) {
  if (typeof module === "object" && module.exports) module.exports = make(require("./engine.js"), require("./rules.js"));
  else root.KZ_DUTIES = make(root.KZ_ENGINE, root.KZ_RULES);
})(typeof self !== "undefined" ? self : this, function make(E, R) {
  var MUDD = R.PARAMS.mudd, GRAMS = "about " + Math.round(Number(MUDD) * 1000) + " g", OWN = E.own !== false;
  function gap(t, rules) { return res({ rules: rules || [], gap: [t] }); } // he was not found to say anything on this case
  function whole(x) { return Math.max(0, Math.floor(Number(x) || 0)); }
  function res(o) { return Object.assign({ due: false, open: false, status: "confirmed", why: "", needs: [], rules: [], formula: "", give: "", units: 0, unit: "", kg: 0, money: null }, o); }
  function wait(needs, rules) { return res({ open: true, status: "conditional", needs: needs, rules: rules, why: "Not worked out yet, because some answers are missing." }); }
  function missing(qs) { return qs.filter(function (q) { return !q[0]; }).map(function (q) { return q[1]; }); }
  function times(a, b) { return E.num(E.mul(E.dec(a), E.dec(b))); }
  function priced(units, each) { return E.dec(each) > 0n ? times(units, each) : null; }

  /* ---------- kaffarah ---------- */
  function kaffarah(i) {
    i = i || {}; var d = R.DUTIES.kaf[i.kind]; if (!d) return wait(["Choose what happened."], []);
    var rules = d.rules.slice(), cautious = [];
    if (d.consult) return res({ open: true, status: "consult", rules: rules, needs: ["Speak to the office."], why: "These have heavier kaffarahs of their own and may involve blood money. The app doesn't work them out." });
    if (i.kind === "ramadan" && E.soft && E.soft("KF-FAST") && (["excuse", "other", "blood"].indexOf(i.act) >= 0 || i.knew === "sure" || i.knew === "doubt")) return gap("KF-FAST", rules);
    if (i.kind === "ramadan" && !OWN && whole(i.forced) && ["yes", "rec"].indexOf(E.opt("KF-ONEDAY", "forced")) < 0) return gap("KF-ONEDAY", rules);
    if (i.kind === "ramadan") {
      var of = function (k) { return !OWN && E.opt("KF-FAST", k); };
      if (!OWN && ((i.act === "other" && !of("other")) || (i.act === "blood" && !of("blood")) || (i.act && i.act !== "excuse" && i.knew === "sure" && !of("sure")) || (i.knew === "doubt" && !of("doubt")))) return gap("KF-FAST", rules);
      if (of("other") === "split" && i.act === "other") return res({ open: true, status: "consult", rules: ["KF-FAST"], needs: ["Ask his office about a false statement."], why: "For vomiting on purpose, only the day is made up. For a false statement about God, the Prophet or the Imams, kaffarah is owed by obligatory precaution." });
      if (i.act === "excuse") return res({ rules: ["KF-FAST"], why: "No kaffarah, because you had a valid excuse or no choice. Check under fidya whether food is owed for the days." });
      if (i.act === "other" && of("other") === "prec") cautious.push("For this, kaffarah may be an obligatory precaution.");
      else if (i.act === "other" && !OWN && of("other") !== "yes") return res({ rules: ["KF-FAST"], why: "No kaffarah is owed for this, only making up the day." });
      else if (i.act === "other" && OWN) return res({ rules: ["KF-FAST"], why: "No kaffarah is owed for this, only making up the day. Paying it anyway is a recommended precaution." });
      if (of("sure") === "fault" && i.knew === "sure") return res({ open: true, status: "consult", rules: ["KF-FAST"], needs: ["Settle whether you could have learned the ruling."], why: "If you could have learned the ruling, kaffarah is owed: choose that you suspected it. If you couldn't, only the day is made up." });
      if (i.knew === "sure") return res({ rules: ["KF-FAST"], why: "No kaffarah, because you were sure it didn't break the fast. The day still has to be made up." });
      if (i.act === "blood" && OWN) cautious.push("For staying without ghusl until dawn, this is an obligatory precaution.");
      if (i.knew === "doubt" && (OWN || of("doubt") === "prec")) cautious.push("Because you suspected it and didn't check, this is an obligatory precaution.");
    }
    var n = whole(i.n), q = [[n > 0, i.kind === "ramadan" || i.kind === "qada" ? "Enter how many days." : "Enter how many times."]];
    if (i.kind === "ramadan") q.push([i.act, "How was the fast broken?"], [i.knew, "Did you know it breaks the fast?"]);
    q.push([i.way, "Choose what you can do."]);
    var need = missing(q); if (need.length) return wait(need, rules);
    var count = n; if (i.kind === "ramadan" && whole(i.forced) && E.opt("KF-ONEDAY", "forced") === "rec") { rules.push("KF-ONEDAY"); cautious.push("A second one for forcing a fasting wife is a recommended precaution and isn't counted here."); } else if (i.kind === "ramadan" && whole(i.forced)) { count += Math.min(n, whole(i.forced)); if (OWN) cautious.push("The extra one for forcing a fasting wife is an obligatory precaution."); rules.push("KF-ONEDAY"); }
    var base = { due: true, rules: rules, count: count };
    function end(o) {
      var r = Object.assign(res(base), o);
      if (cautious.length) { r.status = "conditional"; r.why += " " + cautious.join(" "); }
      if (i.haram === "yes" && i.kind === "ramadan") { if (OWN || E.opt("KF-RAMADAN", "haram") === "rec") r.why += " Because it was broken with something forbidden, doing both the fasting and the feeding is a recommended precaution."; else { r.why += E.opt("KF-RAMADAN", "haram") === "all" ? " Because it was broken with something forbidden, both the fasting and the feeding are owed, by obligatory precaution." : E.opt("KF-RAMADAN", "haram") === "sum" ? " Because it was broken with something forbidden, he requires all of the choices together. This counts only the one you chose." : " Because it was broken with something forbidden, more may be owed. Ask his office."; r.status = "conditional"; } }
      return r;
    }
    if (i.way === "feed" && d.feed && E.opt("KF-FOOD", "meal") === "yes") { var ml = count * d.feed; rules.push("KF-FOOD", "KF-MONEY", "KF-WHO"); // no weight is set
      return end({ units: ml, unit: "people", money: priced(ml, i.each), give: "food for " + ml + " people", formula: count + " × " + d.feed + " meals" + (E.dec(i.each) > 0n ? " × " + E.num(E.dec(i.each)) : ""), why: "Each of them is fed a meal. His book sets no weight for it." }); }
    if (i.way === "feed" && d.feed) { var p = count * d.feed, kg = times(p, MUDD); rules.push("KF-FOOD", "KF-MONEY", "KF-WHO");
      return end({ units: p, unit: "people", kg: kg, money: priced(kg, i.price), give: "food for " + p + " people", formula: count + " × " + d.feed + " people × " + MUDD + " kg" + (E.dec(i.price) > 0n ? " × " + E.num(E.dec(i.price)) + " per kg" : ""),
        why: (count > 1 ? "For each one, " + d.feed + " different people get a mudd of food (" + GRAMS + ")." : d.feed + " different people each get a mudd of food (" + GRAMS + ").") + (d.wheat ? " Hand over wheat or wheat flour, by obligatory precaution." : "") }); }
    if (i.way === "clothe" && d.clothe) { var g = count * d.clothe; rules.push("KF-CLOTHES", "KF-MONEY", "KF-WHO");
      return end({ units: g, unit: "garments", money: priced(g, i.each), give: "a garment for each of " + g + " people", formula: count + " × " + d.clothe + " garments" + (E.dec(i.each) > 0n ? " × " + E.num(E.dec(i.each)) : ""), why: "One proper garment for each person, to keep." }); }
    if (i.way === "fast" && d.free) return end({ units: count * d.fast, unit: "days", give: count === 1 ? "two months of fasting in a row" : "two months of fasting in a row, " + count + " times", formula: count + " × 2 months", why: "Two lunar months in a row, 58 to 60 days. Mark it as complete when you finish." });
    // Nothing above is possible.
    rules.push("KF-UNABLE");
    if (d.then) {
      if (!i.three) return wait(["Can you fast three days instead?"], rules);
      if (i.three === "yes") return end({ units: count * d.then, unit: "days", give: count * d.then + " days of fasting", formula: count + " × " + d.then + " days", why: E.opt(d.rules[0], "then") === "free" ? "Three days for each. For him this is a free choice." : d.feed !== 10 || d.then !== 3 ? "These fasts are only for someone who can't do any of the other choices." : d.wheat ? "Three days in a row for each, only because you can't feed or clothe ten people." : "Three days for each, only because you can't feed ten people." });
    }
    if (d.rest === "eighteen") {
      if (!i.eighteen) return wait(["Can you fast eighteen days instead?"], rules);
      if (i.eighteen === "yes") return end({ units: count * 18, unit: "days", give: count * 18 + " days of fasting", formula: count + " × 18 days", why: "Eighteen days for each, only because you can't do either of the two." });
    }
    if (d.rest === "ask") return end({ open: true, status: "consult", give: "", needs: ["Ask the office how to go on."], why: "None of the choices is possible for you." });
    return end({ open: true, status: "consult", give: "", needs: ["Ask the office how to go on."], why: d.rest === "some" ? "Give a mudd of food to as many poor people as you can, and if you can't, ask God's forgiveness. If you become able later, complete it, by obligatory precaution." : "You ask God's forgiveness, because you can't do any of the choices." });
  }

  /* ---------- fidya ---------- */
  function fidya(i) {
    i = i || {}; var RULE = { old: "FD-OLD", thirst: "FD-THIRST", preg: "FD-PREG", nurse: "FD-NURSE", ill: "FD-ILLNESS", other: "FD-OTHER", delay: "FD-DELAY" }[i.kind];
    if (!RULE) return wait(["Choose why the days were missed."], []);
    var rules = [RULE], n = whole(i.n), q = [[n > 0, "Enter how many days."]];
    function none(why, more) { return res(Object.assign({ rules: rules, why: why }, more)); }
    function owe(why, status, makeUp) {
      rules.push("FD-FOOD", "FD-ONCE", "KF-MONEY"); var kg = times(n, MUDD);
      return res({ due: true, status: status || "confirmed", units: n, unit: "portions", kg: kg, money: priced(kg, i.price), makeUp: makeUp ? n : 0, rules: rules, give: n + " portions of food", formula: n + " × " + MUDD + " kg" + (E.dec(i.price) > 0n ? " × " + E.num(E.dec(i.price)) + " per kg" : ""), why: why + (makeUp ? " The fasts themselves must also be made up." : " The fasts don't have to be made up.") });
    }
    if (i.kind === "old" || i.kind === "thirst") {
      var care = E.opt(RULE, "cant") === "prec", pays = care || E.opt(RULE, "cant") === "pay";
      if (i.hard === "cant" && !OWN && !pays && E.opt(RULE, "cant") !== "none") return gap(RULE, rules);
      if (i.hard === "cant" && !pays) return none("Nothing is owed, because fasting wasn't possible at all.");
      if (i.hard === "no") return none("Fidya doesn't apply, because fasting wasn't extremely hard. If days were missed, check the other choices or ask the office.", { status: "consult" });
      q.push([i.hard, "How hard was fasting?"]); var a = missing(q); if (a.length) return wait(a, rules);
      if (E.opt(RULE, "again") === "yes") return owe("One mudd of food (" + GRAMS + ") for each day. If you can fast later and don't make the days up, give another mudd for each day, by obligatory precaution.", "conditional");
      if (care && i.hard === "cant") return owe("One mudd of food (" + GRAMS + ") for each day. Because fasting wasn't possible at all, this is an obligatory precaution.", "conditional");
      return owe("One mudd of food (" + GRAMS + ") for each day, because fasting was extremely hard.");
    }
    if (i.kind === "preg" || i.kind === "nurse") {
      if (i.harm === "no") return none("This fidya is only for when fasting would harm you or the child. Days missed for another reason have their own rules.", { status: "consult" });
      if (i.kind === "preg" && i.near === "no") return none("This fidya is only for a woman close to giving birth. The days still have to be made up. If they aren't made up before the next Ramadan, check the delay payment.");
      q.push([i.harm, "Would fasting have harmed you or the child?"]); if (i.kind === "preg") q.push([i.near, "Were you close to giving birth?"]); else q.push([i.only, "Was there another way to feed the child?"]);
      var b = missing(q); if (b.length) return wait(b, rules);
      if (i.only === "no" && i.kind === "nurse" && !OWN && ["ok", "prec", "must"].indexOf(E.opt(RULE, "other")) < 0) return gap(RULE, rules);
      if (i.only === "no" && i.kind === "nurse" && E.opt(RULE, "other") === "must") return res({ open: true, status: "consult", rules: rules, needs: ["Ask the office about these days."], why: "When someone else can nurse the child, she has to hand the child over and fast." });
      if (i.only === "no" && i.kind === "nurse" && (OWN || E.opt(RULE, "other") === "prec")) return res({ open: true, status: "consult", rules: rules, needs: ["Ask the office about these days."], why: "When the child could be fed another way, leaving the fast isn't allowed, by obligatory precaution." });
      var self = E.opt(RULE, "self");
      if (self === "no") return owe("One mudd of food (" + GRAMS + ") for each day. If fasting would only harm you and not the child, only the days are made up and no food is owed.", "conditional", true);
      if (self) return owe("One mudd of food (" + GRAMS + ") for each day. " + (self === "rec" ? "If fasting would only harm you and not the child, the food is a recommended precaution." : "If fasting would only harm you and not the child, the food is an obligatory precaution."), "conditional", true);
      if (E.opt(RULE, "again") === "yes") return owe("One mudd of food (" + GRAMS + ") for each day. If this went on until the next Ramadan, the days don't have to be made up, but another mudd is given for each, by obligatory precaution.", "conditional", true);
      return owe("One mudd of food (" + GRAMS + ") for each day.", "confirmed", true);
    }
    // The rest depend on the next Ramadan having arrived.
    if (i.passed === "no") return none("Nothing is owed yet. It only becomes due once the next Ramadan arrives, and paying early doesn't count.", { later: true });
    q.push([i.passed, "Has the next Ramadan arrived since?"]); if (i.kind === "delay") q.push([i.late, "Why weren't they made up in time?"]);
    var c = missing(q); if (c.length) return wait(c, rules);
    if (i.kind === "ill") return owe("The illness lasted until the next Ramadan, so one mudd of food (" + GRAMS + ") is owed for each day.");
    if (i.kind === "other" && E.opt(RULE, "qada") === "no") return owe("The excuse lasted until the next Ramadan, so one mudd of food (" + GRAMS + ") is owed for each day.");
    if (i.kind === "other" && E.opt(RULE, "food") === "rec") return none("No food is owed, only making up the days. Giving one mudd for each is a recommended precaution.", { makeUp: n });
    if (i.kind === "other") return owe("The food is an obligatory precaution.", "conditional", true);
    if (!OWN && (i.late === "unaware" || (i.late === "new" && ["prec", "yes"].indexOf(E.opt(RULE, "late")) < 0))) return gap(RULE, rules);
    if (!OWN && i.late === "noexcuse") return owe("They weren't made up before the next Ramadan, so one mudd of food (" + GRAMS + ") is owed for each day. Fasts broken without an excuse also need kaffarah.", "conditional", true);
    if (i.late === "unaware") return none("No food is owed, because you didn't know they had to be made up and weren't at fault. The fasts must still be made up.", { status: "conditional", makeUp: n });
    if (i.late === "noexcuse") return owe("The food for the delay is an obligatory precaution. Fasts broken without an excuse also need kaffarah.", "conditional", true);
    if (i.late === "new" && E.opt(RULE, "late") === "yes") return owe("They weren't made up before the next Ramadan, so one mudd of food (" + GRAMS + ") is owed for each day.", "confirmed", true);
    if (i.late === "new") return owe("A new excuse came before you made them up, so the food is an obligatory precaution.", "conditional", true);
    return owe("You could have made them up before the next Ramadan, so one mudd of food (" + GRAMS + ") is owed for each day, once.", "confirmed", true);
  }

  /* ---------- radd al-mazalim ---------- */
  // hold: an amount is owed, but must not be given away yet.
  function radd(i) {
    i = i || {}; var A = i.amt, has = E.dec(A) > 0n, amount = E.num(E.dec(A || 0));
    if (!i.owner) return wait(["Do you know who the owner is?"], ["RM-WHAT"]);
    if (i.owner === "known") {
      if (!i.reach) return wait(["Can you reach them or their heirs?"], ["RM-WHAT", "RM-ABSENT"]);
      if (!i.sure) return wait(["Do you know the amount?"], ["RM-WHAT"]);
      if (!has) return wait([i.sure === "yes" ? "Enter the amount." : "Enter the least you are sure of."], ["RM-WHAT", "RM-MIXED"]);
      if (!OWN && i.reach === "yes" && i.sure === "no" && !E.opt("RM-MIXED", "known")) return gap("RM-MIXED", ["RM-WHAT"]);
      if (i.reach === "yes") return res({ due: true, money: amount, to: "owner", status: i.sure === "yes" ? "confirmed" : "conditional", rules: i.sure === "yes" ? ["RM-WHAT"] : ["RM-WHAT", "RM-MIXED"], why: i.sure === "yes" ? "Return it to the owner or their heirs. Giving it to charity instead doesn't count." : !OWN && E.opt("RM-MIXED", "known") === "sure" ? "Agree on the amount with the owner. If you can't, give what you are sure of." : !OWN && E.opt("RM-MIXED", "known") === "agree" ? "Agree on the amount with the owner." : !OWN && E.opt("RM-MIXED", "known") === "half" ? "Agree on the amount with the owner. If you can't, give what you are sure of and half of what is in doubt. If the mixing was your fault, give the larger amount." : "Agree on the amount with the owner. If you can't, give at least what you are sure of, and more if the mixing was your fault, by obligatory precaution." });
    }
    var few = E.opt("RM-MIXED", "few"), perm = i.owner === "unknown" && i.thing !== "yes" && E.opt("RM-UNKNOWN", "perm") === "prec"; // perm: the permission is itself a precaution
    if (i.owner === "few" && !OWN && few !== "split" && few !== "divide" && few !== "lots") return gap("RM-UNKNOWN", ["RM-UNKNOWN"]);
    if (i.owner === "few" && !OWN && few === "split") return res({ open: true, due: has, money: has ? amount : null, hold: true, status: "consult", rules: ["RM-UNKNOWN", "RM-MIXED"], needs: ["Settle it with each of them."], why: "It belongs to one of a few people. Get the agreement of all of them. If they don't agree and none of this was your fault, divide it equally between them." });
    if (i.owner === "few" && !OWN && few === "divide") return res({ open: true, due: has, money: has ? amount : null, hold: true, status: "consult", rules: ["RM-UNKNOWN", "RM-MIXED"], needs: ["Settle it with each of them."], why: "It belongs to one of a few people. Divide it between them. If it can't be divided, draw lots." });
    if (i.owner === "few") return res({ open: true, due: has, money: has ? amount : null, hold: true, status: "consult", rules: ["RM-UNKNOWN", "RM-MIXED"], needs: ["Ask the office how to settle it between them."], why: "It belongs to one of a few people. Get the agreement of all of them, by obligatory precaution. If that isn't possible, lots are drawn." });
    if (i.owner === "unknown" && i.sure === "no") {
      if (i.mixed !== "yes") return i.mixed ? res({ open: true, status: "consult", rules: ["RM-UNKNOWN"], needs: ["Settle the amount with the office."], why: "You don't know the amount or the owner. The app won't guess it." }) : wait(["Is it mixed into your own money, with no idea if it is more or less than a fifth?"], ["RM-MIXED"]);
      if (!(E.dec(i.total) > 0n)) return wait(["Enter the whole mixed amount."], ["RM-MIXED"]);
      return res({ due: true, money: E.num(E.div(E.dec(i.total), E.dec((R.PARAMS.radd || R.PARAMS.khums).part))), status: "conditional", rules: ["RM-MIXED"], formula: E.num(E.dec(i.total)) + " × " + ((R.PARAMS.radd || R.PARAMS.khums).part == 5 ? "20%" : "1/" + R.PARAMS.radd.part), why: !OWN ? "One fifth makes the rest lawful." : "One fifth makes the rest lawful. By obligatory precaution it goes to someone who can receive both khums and radd al-mazalim." });
    }
    if (i.owner === "unknown" && !i.sure) return wait(["Do you know the amount?"], ["RM-UNKNOWN"]);
    if (!has) return wait(["Enter the amount."], ["RM-UNKNOWN"]);
    var rl = [i.thing === "yes" ? "RM-FOUND" : i.owner === "known" ? "RM-ABSENT" : "RM-UNKNOWN", "RM-WHAT", "RM-WHO"];
    if (!i.hope) return wait(["Is there still real hope of finding the owner?"], rl);
    if (i.hope === "yes") return res({ due: true, hold: true, money: amount, status: "conditional", rules: rl, why: !OWN ? "Keep looking. Don't give it away while there is real hope of finding the owner." : "Keep looking, and write the debt in your will. Don't give it away while there is real hope of finding the owner." });
    if (i.perm !== "yes" && (OWN || E.opt(rl[0], "perm") !== "no")) return res({ due: true, hold: true, money: amount, status: "consult", rules: rl, needs: ["Get permission from the office or an authorised representative."], why: !OWN && !perm ? "It goes to the poor on the owner's behalf, but only with a qualified jurist's permission." : "It goes to eligible poor people on the owner's behalf, but permission is needed first, by obligatory precaution." });
    return res({ due: true, money: amount, to: "poor", status: "conditional", rules: rl, why: !OWN && !perm ? "Give it to the poor on the owner's behalf." : "Give it to eligible poor people on the owner's behalf. If the owner appears later and doesn't accept it, you owe them, by obligatory precaution." });
  }

  /* ---------- vows, oaths and covenants ---------- */
  // valid: "yes", "no" or "ask". breach: which kaffarah a deliberate breach leads to.
  function vow(i) {
    i = i || {}; var k = i.kind, name = { vow: "vow", oath: "oath", covenant: "covenant" }[k]; if (!name) return wait(["Is it a vow, an oath or a covenant?"], []);
    var form = { vow: "ND-FORM", oath: "ND-OATHCOND", covenant: "ND-COVENANT" }[k], keep = { vow: "ND-FULFIL", oath: "ND-OATH", covenant: "ND-COVENANT" }[k], cautious = false;
    function no(why, rule) { return res({ valid: "no", rules: [rule], why: why }); }
    if (i.said === "heart") return no("It wasn't said aloud, so it isn't binding.", form);
    if (i.said === "noname") return no("It wasn't made in God's name, so it isn't binding.", form);
    if (i.self === "no") return no("You have to be an adult of sound mind, free, and really mean it. It isn't binding.", k === "vow" ? "ND-PERSON" : "ND-OATHCOND");
    if (i.merit === "no") return no("What you promised isn't something that can be promised this way, so it isn't binding.", k === "vow" ? "ND-MERIT" : "ND-OATHCOND");
    if (i.able === "no") return no("You couldn't have done it without extreme hardship or real harm, so it isn't binding.", k === "vow" ? "ND-ABLE" : "ND-OATHCOND");
    if (i.consent === "forbid") return k === "vow" || k === "oath" ? no("A parent forbade it, so it has ended.", k === "vow" ? "ND-MERIT" : "ND-OATHCOND") : ask();
    if (i.consent === "rights") return k === "covenant" ? ask() : no("It needed your husband's agreement, so it isn't binding.", k === "vow" ? "ND-CONSENT" : "ND-OATHCOND");
    function ask() { return res({ valid: "ask", open: true, status: "consult", rules: [form], needs: ["Ask the office whether it still binds you."], why: "A parent or husband who forbids it may end it, depending on the case." }); }
    if (i.consent === "own" && k === "vow") return res({ valid: "ask", open: true, status: "consult", rules: ["ND-CONSENT"], needs: ["Ask the office whether it still binds you."], why: "A wife's vow about her own property, other than charity and the like, needs her husband's agreement by obligatory precaution." });
    var need = missing([[i.said, "How did you say it?"], [i.self, "Were you an adult, free, and did you mean it?"], [i.merit, "Is it something good?"], [i.able, "Can you do it?"], [i.what, "What did you promise?"]]); if (need.length) return wait(need, [form]);
    if (i.said === "oh") cautious = true;
    var rules = [form, keep], days = whole(i.days);
    if (i.able === "later") {
      if (k === "vow" && i.what === "fast" && E.opt("ND-ABLE", "later") === "none") return no("It has ended because you became unable.", "ND-ABLE");
      if (k === "vow" && i.what === "fast" && !OWN && E.opt("ND-ABLE", "later") !== "mudd") return gap("ND-ABLE", ["ND-ABLE"]);
      if (k === "vow" && i.what === "fast") { rules = ["ND-ABLE"]; if (!days) return wait(["Enter how many days."], rules); var kg = times(days, MUDD);
        return res({ valid: "no", due: true, status: "conditional", rules: rules, units: days, unit: "portions", kg: kg, money: priced(kg, i.price), give: days + " portions of food", formula: days + " × " + MUDD + " kg" + (E.dec(i.price) > 0n ? " × " + E.num(E.dec(i.price)) + " per kg" : ""), why: "The vow has ended because you became unable. For fasts, one mudd of food for each day is still owed, by obligatory precaution." }); }
      if (k === "oath") return res({ valid: "no", status: "conditional", rules: ["ND-OATH"], why: "It has ended because you became unable. If you delayed without an excuse until then, kaffarah is owed." });
      return no("It has ended because you became unable.", k === "vow" ? "ND-ABLE" : "ND-COVENANT");
    }
    if (i.cond === "wait") return res({ valid: "yes", later: true, status: cautious ? "conditional" : "confirmed", rules: rules, why: "It only becomes due if what you hoped for happens." });
    if (i.state === "broke") return res({ valid: "yes", breach: k, status: cautious ? "conditional" : "confirmed", rules: rules.concat(k === "covenant" ? "KF-COVENANT" : k === "vow" && R.kafVow || "KF-OATH"), why: "You broke it on purpose, so kaffarah is owed. Add it under Kaffarah." + (k === "vow" && i.what === "fast" ? " The vowed fasts must also be made up." : k === "vow" && i.what === "prayer" ? " Making up the vowed prayer is an obligatory precaution." : "") });
    var tail = (i.state === "slip" ? " Forgetting or being forced needs no kaffarah, but what is left still has to be done." : "") + (cautious ? " The way it was worded makes it binding by obligatory precaution." : ""), st = cautious ? "conditional" : "confirmed";
    if (i.what === "money") { rules.push("ND-MONEY"); if (i.sure === "no") rules.push("ND-DOUBT");
      if (i.sure === "none") return res({ valid: "yes", due: true, status: st, rules: rules, give: "any amount that counts as charity", why: "You gave no amount, so any gift that people would call charity is enough." + tail });
      if (!(E.dec(i.amt) > 0n)) return wait([i.sure === "no" ? "Enter the smallest amount you are sure of." : "Enter the amount."], rules);
      return res({ valid: "yes", due: true, status: st, rules: rules, money: E.num(E.dec(i.amt)), why: (i.sure === "no" ? "The smallest amount you are sure of is enough. Giving the larger one is a recommended precaution." : "It must go exactly where you promised it.") + tail }); }
    if (i.what === "fast") { if (!days) return wait(["Enter how many days."], rules); return res({ valid: "yes", due: true, status: st, rules: rules, units: days, unit: "days", give: days + " days of fasting", why: "Do it exactly as you promised, including the day if you named one." + tail }); }
    return res({ valid: "yes", due: true, status: st, rules: rules, why: "Do it exactly as you promised, including the day if you named one." + tail });
  }

  /* ---------- recommended charity: a record, never a debt ---------- */
  // gifts: [{date, amt}]
  function charity(gifts, year) {
    var months = [], years = {}, i;
    for (i = 0; i < 12; i++) months.push(0n);
    (gifts || []).forEach(function (g) { var y = String(g.date).slice(0, 4), v = E.dec(g.amt); years[y] = (years[y] || 0n) + v; if (y === String(year)) months[+String(g.date).slice(5, 7) - 1] += v; });
    return { year: String(year), months: months.map(E.num), total: E.num(years[year] || 0n), years: Object.keys(years).sort().reverse().map(function (y) { return { year: y, total: E.num(years[y]) }; }), rules: ["SQ-GOOD", "SQ-WHO", "SQ-KEEP", "SQ-CHARITY"] };
  }

  /* ---------- what has been done so far ---------- */
  // Payments may carry money (amt), a count (n: people, garments, days or portions) and full: true when they settle the whole thing.
  function progress(r, pays) {
    var gone = {}; (pays || []).forEach(function (p) { if (p.voids) gone[p.voids] = 1; });
    var l = (pays || []).filter(function (p) { return !p.voids && !gone[p.id]; }), n = l.reduce(function (a, p) { return a + whole(p.n); }, 0), full = l.some(function (p) { return p.full; });
    var paid = E.num(l.reduce(function (a, p) { return a + E.dec(p.amt || 0); }, 0n)), o = { paid: paid, n: n, full: full, unitsLeft: null, moneyLeft: null, done: false };
    if (!r.due) return o;
    if (r.units) { o.unitsLeft = full ? 0 : Math.max(0, r.units - n); if (r.money != null) o.moneyLeft = E.num(E.div(E.mul(E.dec(r.money), E.dec(o.unitsLeft)), E.dec(r.units))); o.done = o.unitsLeft === 0; }
    else { if (r.money != null) o.moneyLeft = full ? 0 : E.minusN(r.money, paid); o.done = full || o.moneyLeft === 0; }
    return o;
  }

  /* ---------- the overview ---------- */
  // rows: [{law, now, later, unpriced, paid}]. Voluntary charity is never part of what is owed.
  function overview(rows) {
    var o = rows.filter(function (r) { return r.law !== "gift"; }), add = function (k) { return E.plusN.apply(null, [0].concat(o.map(function (r) { return r[k] || 0; }))); };
    return { now: add("now"), later: add("later"), paid: add("paid"), unpriced: o.reduce(function (a, r) { return a + (r.unpriced || 0); }, 0) };
  }
  // An unverified duty gives no amount and no verdict (see guard in engine.js).
  var NIL = { due: false, open: true, hold: false, later: false, breach: "", valid: "", give: "", units: 0, unit: "", kg: 0, money: null, makeUp: 0 };
  function ok(f, uses) { return function (i) { return E.guard(f(i), NIL, uses && uses(i || {})); }; }
  return { make: make, kaffarah: ok(kaffarah), fidya: ok(fidya), radd: ok(radd), vow: ok(vow, function (i) { return i.kind === "vow" && i.what === "fast" && i.able === "later" ? ["FD-FOOD"] : []; }), charity: charity, progress: progress, overview: overview };
});
