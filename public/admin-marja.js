// Admin page: the Maraji, their rulings and the people who work on them. Every check that matters is made again on the
// server (server/marja-admin.mjs) and in the database (supabase/marja.sql).
window.HK_ADMIN_MARJA = function ({ api, run, el, $, users, after }) {
  const M = window.KZ_MARJA;
  const STAGE = { draft: "Draft", review: "Waiting for review", approved: "Reviewed, not in use", published: "In use", superseded: "Earlier version", disabled: "Withdrawn" };
  const CLS = { fatwa: "Ruling", wajib: "Obligatory precaution", rec: "Recommended precaution", mustahabb: "Recommended", mixed: "Ruling, part is obligatory precaution" };
  let me = null, data = { rulings: [], maraji: [], roles: [], requests: [] };
  const HK = window.HK_I18N, U = (s) => HK.u(s), ask = (s) => confirm(HK.plain(HK.t(s)));
  const AR = { ...window.KZ_AR, ...window.KZ_AR_UI.TOPICS }; // the titles of the topics, as in the Khums & Zakat tab
  const topic = (id) => (M.TOPICS[id] ? (HK.lang === "fa" ? M.TOPICS[id].fa : HK.lang === "ar" ? AR[id][0] : M.TOPICS[id].en) : id);
  const named = (m) => (HK.lang === "en" ? m.en : U(HK.lang === "ar" && m.ar || m.fa)), short = (m) => (HK.lang === "fa" ? m.short[1] : HK.lang === "ar" ? window.KZ_AR_UI.NAMES[m.id] || m.short[1] : m.short[0]);
  const kz = (t) => (HK.lang === "en" ? t : (HK.lang === "fa" ? window.KZ_FA : window.KZ_AR_UI).t(t)); // words of the Khums & Zakat tab
  const may = (...r) => me.admin || r.some((x) => me.roles.includes(x));
  const say = (t) => { $("mj-msg").textContent = t || ""; };

  async function load() {
    say("Loading…");
    try { me = await api("marja.me"); data = await api("marja.list"); } catch (e) { say(e.message); $("mj-role").textContent = me ? (me.admin ? "administrator" : me.roles.join(" · ")) : "–"; return; }
    $("mj-role").textContent = [me.admin && "administrator", ...me.roles].filter(Boolean).join(" · ");
    M.setRemote({ maraji: data.maraji, rulings: data.rulings.filter((r) => r.state === "published" || r.state === "disabled") });
    const sel = $("mj-marja"), was = sel.value || "sistani";
    sel.replaceChildren(...M.dir().map((m) => el("option", { value: m.id, textContent: U(short(m)) + (m.status === "living" ? "" : ` (${m.status === "deceased" ? "deceased" : "status not confirmed"})`) })));
    sel.value = was; $("mj-body").hidden = false; say(""); draw();
  }
  const act = async (action, params, done) => { const r = await run(() => api(action, params)); if (r) { say(done); await load(); after(); } return r; };

  function draw() {
    const id = $("mj-marja").value, st = $("mj-state").value, mine = data.rulings.filter((r) => r.marja === id);
    const c = M.coverage(id), low = (t) => (HK.lang === "en" ? t.toLowerCase() : kz(t));
    $("mj-cover").textContent = `${kz(M.COVER[c.status])}. ${c.modules.map((m) => `${kz(m.name)}: ${low(M.COVER[m.status])} (${m.has}/${m.need})`).join(" · ")}`;
    const list = mine.filter((r) => !st || (st === "old" ? r.state === "superseded" || r.state === "disabled" : r.state === st)).sort((a, b) => a.rule.localeCompare(b.rule) || b.version - a.version);
    $("mj-rows").replaceChildren(...(list.length ? list.map((r) => {
      const td = el("td", { className: "actions" }), b = (label, fn, cls = "small ghost") => { const x = el("button", { type: "button", className: cls, textContent: label }); x.addEventListener("click", fn); td.append(x); };
      const open = r.state === "draft" || r.state === "review", newer = mine.some((x) => x.rule === r.rule && x.version > r.version);
      b(open ? "Open" : "View", () => form(r));
      if (r.state === "draft" && may("researcher")) b("Ask for a review", () => act("marja.submit", { id: r.id }, "Sent for review."));
      if (me.admin && ["draft", "review", "approved"].includes(r.state)) b("Publish", () => ask(`Publish “${U(topic(r.rule))}”, version ${r.version}? It will be used for everyone who follows this Marja.\n\nPress OK only if you compared it with the source, including the numbers.`) && act("marja.publish", { id: r.id, compared: true }, "Published."), "small");
      if (me.admin && r.state === "published") b("Withdraw", () => ask("Withdraw this ruling? Calculations that need it will stop until another version is published.") && act("marja.disable", { id: r.id }, "Withdrawn."), "small ghost danger");
      if (me.admin && (r.state === "superseded" || r.state === "disabled")) b("Use this version again", () => ask("Go back to this version?") && act("marja.publish", { id: r.id }, "This version is in use again."));
      if (!open && !newer && may("researcher")) b("New version", () => form({ ...r, id: null, version: null, state: "new", change_note: "" }));
      if (open && may("researcher") && (me.admin || r.mine)) b("Delete", () => ask("Delete this draft?") && act("marja.delete", { id: r.id }, "Draft deleted."), "small ghost danger");
      return el("tr", {}, el("td", {}, el("div", { textContent: U(topic(r.rule)) }), el("div", { className: "hint", style: "margin:0", textContent: U(r.rule) + " · " + CLS[r.cls] })), el("td", { textContent: String(r.version) }),
        el("td", {}, el("div", { textContent: STAGE[r.state] }), el("div", { className: "hint", style: "margin:0", textContent: r.reviewer_name && !open ? "Reviewed by " + U(r.reviewer_name) : r.review_note ? "Returned: " + U(r.review_note) : r.problem })),
        el("td", {}, /^https:/.test(r.url) ? el("a", { href: r.url, target: "_blank", rel: "noopener", textContent: r.ruling_no ? U(r.ruling_no) : "Source" }) : ""), el("td", { textContent: r.method ? M.METHODS[r.method] : "No, shown only" }), td);
    }) : [el("tr", {}, el("td", { className: "hint", colSpan: 6, textContent: "Nothing here yet." }))]));
    const people = users();
    $("mj-user").replaceChildren(...people.map((p) => el("option", { value: p.id, textContent: U(p.email) })));
    $("mj-people").replaceChildren(...(data.roles.length ? data.roles.map((r) => { const x = el("button", { type: "button", className: "small ghost danger", textContent: "Remove" }); x.addEventListener("click", () => ask("Remove this role?") && act("marja.setRole", { userId: r.user_id, role: r.role, remove: true }, "Role removed.")); return el("li", {}, el("span", { textContent: `${U((people.find((p) => p.id === r.user_id) || {}).email || r.user_id)}: ${HK.t(r.role)}${r.name ? `, ${U(r.name)}` : ""}${r.qualification ? ` (${U(r.qualification)})` : ""}` }), x); }) : [el("li", { className: "hint", textContent: "No one yet." })]));
    $("mj-requests").replaceChildren(...(data.requests.length ? data.requests.map((r) => { const x = el("button", { type: "button", className: "small ghost", textContent: "Done" }); x.addEventListener("click", () => act("marja.dropRequest", { id: r.id }, "Removed.")); return el("li", {}, el("span", { textContent: `${U(r.name)} (${r.n})` }), x); }) : [el("li", { className: "hint", textContent: "None." })]));
  }

  // kind: text, area, or a list of [value, label]
  function field(label, key, kind, value, o = {}) {
    const n = Array.isArray(kind) ? el("select") : el(kind === "area" ? "textarea" : "input"); n.dataset.k = key; if (o.rtl) n.dir = "rtl"; if (o.type) n.type = o.type; if (kind === "area") n.rows = o.rows || 3;
    if (Array.isArray(kind)) n.append(...kind.map(([v, l]) => el("option", { value: v, textContent: l }))); n.value = Array.isArray(value) ? value.join("\n") : value ?? ""; if (o.lock) n.disabled = true;
    return el("label", {}, label, n, o.hint ? el("span", { className: "hint", textContent: o.hint }) : "");
  }
  const read = (f) => Object.fromEntries([...f.querySelectorAll("[data-k]")].filter((n) => !n.disabled).map((n) => [n.dataset.k, n.value]));
  function show(title, nodes, buttons, submit) {
    const f = $("mj-form"), close = el("button", { type: "button", className: "ghost", textContent: "Close" }); close.addEventListener("click", () => { f.hidden = true; });
    f.replaceChildren(el("h3", { textContent: title }), ...nodes, el("div", { className: "mj-bar" }, ...buttons, close)); f.hidden = false; f.onsubmit = async (e) => { e.preventDefault(); if (submit && await submit(read(f))) f.hidden = true; }; f.scrollIntoView({ behavior: "smooth" });
  }

  function form(r) {
    const edit = ["draft", "review", "new"].includes(r.state), fact = edit && may("researcher"), word = edit && may("researcher", "editor"), tr = edit && may("researcher", "editor", "translator"), id = r.marja || $("mj-marja").value, fixed = !!r.rule;
    const params = el("p", { className: "hint" }), hintFor = (rule) => { const l = M.paramsFor(rule); params.textContent = l.length ? `Numbers this topic can set: ${U(l.join(", "))}. Needed to calculate: ${(M.NEEDS[rule] || []).length ? U(M.NEEDS[rule].join(", ")) : "none"}.` : "This topic sets no numbers."; };
    const rule = field("Topic", "rule", Object.keys(M.TOPICS).map((t) => [t, `${U(topic(t))} (${U(t)})`]), r.rule || "KH-INCOME", { lock: fixed }); rule.querySelector("select").addEventListener("change", (e) => hintFor(e.target.value)); hintFor(r.rule || "KH-INCOME");
    const base = window.KZ_RULES.get(r.rule); // what the calculator's own steps are based on
    const nodes = [rule, r.open_question && el("p", { className: "banner", textContent: "To settle first: " + U(r.open_question) }),
      field("Kind", "cls", Object.entries(CLS), r.cls || "fatwa", { lock: !fact }), field("Ruling number or place in the source", "ruling_no", "text", r.ruling_no, { lock: !fact }), field("Source", "source_title", "text", r.source_title, { lock: !fact }), field("Source, in Persian", "source_title_fa", "text", r.source_title_fa, { rtl: true, lock: !tr }), field("Official page", "url", "text", r.url, { lock: !fact }),
      field("Language of the source", "lang", [["fa", "Persian"], ["ar", "Arabic"], ["en", "English"], ["ur", "Urdu"]], r.lang || "fa", { lock: !fact }), field("Official wording", "original_text", "area", r.original_text, { rtl: r.lang !== "en", lock: !fact, hint: "A short excerpt, for checking only. It isn't shown in the app." }),
      field("Summary in English", "summary_en", "area", r.summary_en, { lock: !word }), field("Summary in Persian", "summary_fa", "area", r.summary_fa, { rtl: true, lock: !tr }), field("Summary in Arabic", "summary_ar", "area", r.summary_ar, { rtl: true, lock: !tr }),
      field("Conditions, one on each line", "conditions", "area", r.conditions, { lock: !word }), field("Conditions in Persian", "conditions_fa", "area", r.conditions_fa, { rtl: true, lock: !tr }), field("Exceptions, one on each line", "exceptions", "area", r.exceptions, { lock: !word }), field("Exceptions in Persian", "exceptions_fa", "area", r.exceptions_fa, { rtl: true, lock: !tr }),
      field("Which part is an obligatory precaution", "precaution", "area", r.precaution, { rows: 2, lock: !word }), field("The same in Persian", "precaution_fa", "area", r.precaution_fa, { rows: 2, rtl: true, lock: !tr }),
      field("Use in calculations", "method", [["", "No, show it only"], ...Object.entries(M.METHODS)], r.method || "", { lock: !fact, hint: "Choose “same steps” only if the ruling matches how the calculator works. Otherwise leave it as shown only." }), base && el("p", { className: "hint", textContent: "How the calculator works on this topic: " + (HK.lang === "fa" ? window.KZ_FA.RULES[r.rule].plain : HK.lang === "ar" ? window.KZ_AR_UI.t(base.plain) : base.plain + (base.calc ? " " + base.calc : "")) }), params,
      field("Numbers", "params", "area", JSON.stringify(r.params || {}, null, 1), { lock: !fact }), field("Still to settle", "open_question", "area", r.open_question, { rows: 2, lock: !fact }), field("What changed in this version", "change_note", "text", r.change_note, { lock: !fact }), field("Day the source was read", "verified_on", "text", r.verified_on, { type: "date", lock: !fact })].filter(Boolean);
    const btns = [];
    if (tr) btns.push(el("button", { type: "submit", textContent: "Save draft" }));
    if (r.state === "review" && me.roles.includes("reviewer") && !r.mine) {
      const ok = el("input", { type: "checkbox" }), note = field("Note from the reviewer", "-note", "area", "", { rows: 2 }); nodes.push(note, el("label", { className: "mj-chk" }, ok, el("span", { textContent: "I compared this with the official source, including the numbers and how it is used in calculations." })));
      const go = (action, done) => async () => { if (await act(action, { id: r.id, compared: ok.checked, note: note.querySelector("textarea").value }, done)) $("mj-form").hidden = true; };
      const a = el("button", { type: "button", textContent: "Approve" }), b = el("button", { type: "button", className: "ghost", textContent: "Return with note" }); a.addEventListener("click", go("marja.approve", "Approved. An administrator can publish it now.")); b.addEventListener("click", go("marja.return", "Returned.")); btns.push(a, b);
    }
    show(`${U(named(M.find(id) || { en: id, fa: id }))}: ${r.rule ? U(topic(r.rule)) : "new ruling"}${r.version ? `, version ${r.version}` : ""}`, nodes, btns, async (f) => { delete f["-note"]; return act("marja.save", { id: r.id || undefined, marja: id, rule: r.rule, fields: f }, "Draft saved."); });
  }

  function dirForm(m) {
    const o = m || { id: "", status: "unverified", en: "", fa: "", ar: "", short: ["", ""], alt: [], bio: ["", ""], src: [], site: "", office: "", died: "", checked: "" }, s = o.src[0] || ["", ""];
    show(m ? "Directory: " + U(named(m)) : "Add a Marja", [field("Id", "id", "text", o.id, { hint: "Small letters, for example hakim. It can't be changed later." }), field("Status", "status", [["living", "Living"], ["deceased", "Deceased"], ["unverified", "Not confirmed"]], o.status), field("Name in English", "name_en", "text", o.en), field("Name in Persian", "name_fa", "text", o.fa, { rtl: true }), field("Name in Arabic", "name_ar", "text", o.ar, { rtl: true }), field("Short name in English", "short_en", "text", o.short[0]), field("Short name in Persian", "short_fa", "text", o.short[1], { rtl: true }), field("Other spellings, one on each line", "alt_names", "area", o.alt),
      field("About him, in English", "bio_en", "area", o.bio[0]), field("About him, in Persian", "bio_fa", "area", o.bio[1], { rtl: true }), field("Official website", "site", "text", o.site), field("Office", "office", "text", o.office), field("Date of death", "died_on", "text", o.died, { type: "date" }), field("Source of these details", "source_title", "text", s[0]), field("Address of that source", "source_url", "text", s[1]), field("Day you checked it", "verified_on", "text", o.checked, { type: "date" }), field("Shown in the app", "available", [["yes", "Yes"], ["no", "No"]], o.off ? "no" : "yes")],
      [el("button", { type: "submit", textContent: "Save" })], (f) => act("marja.saveMarja", { fields: { ...f, id: m ? m.id : f.id, available: f.available === "yes" } }, "Directory saved."));
    if (m) $("mj-form").querySelector("[data-k=id]").disabled = true;
  }

  $("mj-marja").addEventListener("change", draw); $("mj-state").addEventListener("change", draw); $("mj-refresh").addEventListener("click", load);
  $("mj-new").addEventListener("click", () => form({ state: "new" }));
  $("mj-import").addEventListener("click", async () => { const id = $("mj-marja").value, r = await act("marja.import", { marja: id }, ""); if (r) say(r.added ? `${r.added} drafts added. The app uses its own version until you publish one of these.` : "Nothing new to bring in for this Marja."); });
  $("mj-dir").addEventListener("click", () => dirForm(M.find($("mj-marja").value))); $("mj-dirnew").addEventListener("click", () => dirForm(null));
  $("mj-roleform").addEventListener("submit", (e) => { e.preventDefault(); act("marja.setRole", { userId: $("mj-user").value, role: $("mj-userrole").value, name: $("mj-username").value, qualification: $("mj-qual").value }, "Role given."); });
  return { load };
};
