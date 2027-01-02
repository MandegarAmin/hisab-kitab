// Account menu in the header (top right) and the "Manage account" sheet.
// Profile details (name, date of birth, currency symbol) live in the user's own
// Supabase auth profile (user_metadata), which only that user and admins can see.
(function () {
  var client = window.HK_SUPABASE;
  var guest = !!window.HK_GUEST; // trying without an account: no profile, a different menu
  if (!client && !guest) return;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var U = window.HK_I18N.u; // names and addresses are shown as typed
  var user = null;
  var isAdmin = false;

  var css = document.createElement("style");
  css.textContent = [
    ".hkacc{position:relative;flex:none}",
    ".hkacc-btn{display:block;width:44px;height:44px;padding:0;border-radius:50%;border:2px solid rgb(255 255 255 / .55);background:rgb(255 255 255 / .14);overflow:hidden;transition:border-color .15s,transform .15s}",
    ".hkacc-btn:hover{border-color:#fff;transform:scale(1.04)}",
    ".hkacc-av{width:100%;height:100%;display:grid;place-items:center;background:var(--acc);color:#fff;font-size:15px;font-weight:700;letter-spacing:.02em;background-size:cover;background-position:center}",
    ".top.hkl > .hkacc,.top.hkl > .hright{position:absolute;z-index:3}",
    // Night-mode switch at the same height as the Synced pill.
    ".top .thsw{width:50px;height:var(--hksh,28px)}",
    ".top .thsw .knob{top:2px;left:2px;width:calc(var(--hksh,28px) - 6px);height:calc(var(--hksh,28px) - 6px)}",
    ":root.hk-dark .top .thsw .knob{transform:translateX(calc(50px - var(--hksh,28px)))}",
    ".top .thsw svg{width:13px;height:13px}",
    ".top .thsw .st:nth-of-type(1){left:10px;top:7px}.top .thsw .st:nth-of-type(2){left:17px;top:15px}.top .thsw .st:nth-of-type(3){left:7px;top:17px}",
    "@media(max-width:760px){.hkacc-btn{width:38px;height:38px}}",
    ".hkp-avrow{display:flex;align-items:center;gap:14px;margin-bottom:12px}",
    ".hkp-av{width:72px;height:72px;border-radius:50%;flex:none;display:grid;place-items:center;background:var(--acc);color:#fff;font-size:24px;font-weight:700;background-size:cover;background-position:center;border:1px solid var(--line)}",
    ".hkp-avrow .r{display:flex;flex-wrap:wrap;gap:8px}",
    ".hkacc-menu{position:fixed;z-index:2147483000;max-height:calc(100vh - 16px);overflow-y:auto;box-sizing:border-box;max-width:calc(100vw - 16px);min-width:240px;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:16px;box-shadow:0 12px 32px rgb(0 0 0 / .22);padding:6px;display:none}",
    ".hkacc-menu.show{display:block}",
    ".hkacc-who{padding:10px 12px 12px;border-bottom:1px solid var(--line);margin-bottom:6px;display:grid;gap:2px}",
    ".hkacc-who b{font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".hkacc-who span{font-size:13px;color:var(--mute);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".hkacc-item{display:flex;align-items:center;gap:10px;width:100%;border:0;background:none;color:var(--ink);text-decoration:none;font-size:15px;padding:10px 12px;border-radius:10px;text-align:start}",
    ".hkacc-item:hover,.hkacc-item:focus-visible{background:var(--bg)}",
    ".hkacc-item svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;flex:none;color:var(--mute)}",
    ".hkacc-item[hidden],.hkacc-menu [hidden]{display:none!important}",
    ".hkacc-item.out{color:var(--bad)}.hkacc-item.out svg{color:var(--bad)}",
    "#hkprof .sheet h3{font-size:15px;margin:18px 0 8px;font-weight:600}",
    "#hkprof .sheet h3:first-of-type{margin-top:4px}",
    "#hkprof .note{font-size:13px;color:var(--mute);margin:-4px 0 10px}",
    "#hkprof .ok{color:var(--ok);font-size:14px;min-height:20px}",
    "#hkprof .sec{border-top:1px solid var(--line);margin-top:14px;padding-top:2px}",
    "#hkprof .row2 .btn{flex:1;justify-content:center}",
    ".btn,.sbtn{justify-content:center;text-align:center}",
    "#blist{container-type:inline-size}",
    "html .brow > .cname{white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:anywhere;line-height:1.25}",
    "@container (max-width:560px){html .brow,html .brow:has(.rmc){grid-template-columns:28px 12px minmax(0,1fr) 104px 38px;column-gap:8px;row-gap:0}",
    "html .brow > .grip-h,html .brow > .dot,html .brow > input,html .brow > .rmc{grid-row:span 2}",
    "html .brow > .cname{grid-column:3;grid-row:1;align-self:end;white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:anywhere;line-height:1.2;font-size:15px}",
    "html .brow > .y{display:block;grid-column:3;grid-row:2;align-self:start;text-align:start;font-size:12px;margin-top:2px}}",
    "#hkprof .err:empty,#hkprof .ok:empty{min-height:0;margin:0}",
    "#hkprof .err:not(:empty),#hkprof .ok:not(:empty){margin:2px 0 6px;font-size:14px}",
    "#hkprof .acts{margin-top:4px}",
    "#hkprof .two > .fld{min-width:0}",
    "#hkprof .fld input[type=date]{-webkit-appearance:none;appearance:none;display:block;min-width:0;max-width:100%;box-sizing:border-box;text-align:start;line-height:44px}",
    "#hkprof .fld input[type=date]::-webkit-date-and-time-value{text-align:start;margin:0}",
    "#hkprof label.btn{display:inline-flex;align-items:center;justify-content:center}",
    "html.hk-badge .scrim .sheet{margin-bottom:var(--hkb,0px);max-height:calc(92vh - var(--hkb,0px));border-radius:22px;padding-bottom:16px}",
    "@media(min-width:700px){html.hk-badge .scrim .sheet{margin-bottom:0;max-height:calc(100vh - 2 * var(--hkb,0px) - 16px)}}",
    ".hkp-top{position:sticky;top:-14px;height:0;z-index:5}",
    ".hkp-x{position:absolute;inset-inline-end:-6px;top:0;width:40px;height:40px;border-radius:50%;border:1px solid var(--line);background:var(--card);color:var(--ink);display:grid;place-items:center;cursor:pointer;padding:0;box-shadow:0 2px 8px rgb(0 0 0 / .15)}",
    ".hkp-x svg{width:18px;height:18px;stroke:currentColor;stroke-width:2.4;fill:none;stroke-linecap:round}",
    "@media(min-width:700px){#hkprof{align-items:center}#hkprof .sheet{border-radius:22px}}",
  ].join("\n");
  document.head.appendChild(css);

  var ICON = {
    user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>',
    shield: '<svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/></svg>',
    info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.2"/></svg>',
    mail: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M4 7l8 6 8-6"/></svg>',
    out: '<svg viewBox="0 0 24 24"><path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l-5-5 5-5M5 12h11"/></svg>',
    down: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
  };

  function displayName() {
    if (guest) return "Guest";
    var n = (user && user.user_metadata && user.user_metadata.full_name) || "";
    return n.trim() || (user && user.email ? user.email.split("@")[0] : "Account");
  }
  function initials() {
    if (guest) return "G";
    var n = (user && user.user_metadata && user.user_metadata.full_name || "").trim();
    if (n) { var p = n.split(/\s+/); return ((p[0][0] || "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase(); }
    return (user && user.email ? user.email[0] : "?").toUpperCase();
  }

  // ---------- Header button + menu ----------
  var wrap = document.createElement("div");
  wrap.className = "hkacc";
  wrap.innerHTML =
    '<button type="button" class="hkacc-btn" id="hkacc-btn" aria-haspopup="menu" aria-expanded="false" aria-label="Account menu"><span class="hkacc-av" id="hkacc-av"></span></button>' +
    '<div class="hkacc-menu" id="hkacc-menu" role="menu">' +
    '<div class="hkacc-who"><b id="hkacc-mn"></b><span id="hkacc-me"></span></div>' +
    (guest ? '<a class="hkacc-item" role="menuitem" href="login.html#signup">' + ICON.user + 'Create an account</a>' : '') +
    '<button type="button" class="hkacc-item" role="menuitem" id="hkacc-manage"' + (guest ? ' hidden' : '') + '>' + ICON.user + 'Manage account</button>' +
    '<a class="hkacc-item" role="menuitem" id="hkacc-admin" href="admin.html" hidden>' + ICON.shield + 'Admin</a>' +
    '<a class="hkacc-item" role="menuitem" href="#about">' + ICON.info + 'About us</a>' +
    '<a class="hkacc-item" role="menuitem" href="#contact">' + ICON.mail + 'Contact us</a>' +
    (guest ? '<a class="hkacc-item" role="menuitem" href="login.html">' + ICON.out + 'Sign in</a>' : '') +
    '<button type="button" class="hkacc-item out" role="menuitem" id="hkacc-out"' + (guest ? ' hidden' : '') + '>' + ICON.out + 'Sign out</button>' +
    '</div>';
  var top = document.getElementById("top");
  var toprow = top && top.querySelector(".toprow");
  var hright = top && top.querySelector(".hright");
  var msw = document.getElementById("msw");
  var brand = top && top.querySelector(".brand");
  if (top) top.appendChild(wrap);
  // The menu lives directly in <body> so nothing in the header (sticky, blurred,
  // its own stacking layer) can clip it or put it underneath the page.
  var menu = $("hkacc-menu");
  document.body.appendChild(menu);

  // ---------- Header layout ----------
  // Profile picture at the right edge, level with the month switcher.
  var avatar = null;
  function px(n) { return Math.round(n) + "px"; }
  function hits(a, b, pad) {
    var r1 = a.getBoundingClientRect(), r2 = b.getBoundingClientRect();
    return !(r1.right + pad <= r2.left || r2.right + pad <= r1.left || r1.bottom <= r2.top || r2.bottom <= r1.top);
  }
  function layout() {
    if (!top || !toprow || !hright || !msw) return;
    var sp = document.getElementById("sync");
    if (sp && sp.offsetHeight >= 20) document.documentElement.style.setProperty("--hksh", sp.offsetHeight + "px");
    var cs = getComputedStyle(top);
    var end = window.HK_I18N.rtl() ? "left" : "right"; // the far edge: everything here mirrors in Persian and Arabic
    [hright, wrap].forEach(function (x) { x.style.left = x.style.right = ""; });
    var edgeR = parseFloat(end === "left" ? cs.paddingLeft : cs.paddingRight) || 16;
    var hTop = top.getBoundingClientRect().top;
    top.classList.add("hkl");
    // Sync + night mode: right edge of the page (same margin as the picture), level with the logo row.
    if (hright.parentNode !== top) top.appendChild(hright);
    hright.style[end] = px(edgeR);
    var tr = toprow.getBoundingClientRect();
    hright.style.top = px(tr.top - hTop + (tr.height - hright.offsetHeight) / 2);
    if ((brand && hits(hright, brand, 12)) || matchMedia("(max-width:460px)").matches) { hright.style[end] = hright.style.top = ""; toprow.appendChild(hright); }
    // Profile picture: right edge of the page, level with the month switcher.
    if (wrap.parentNode !== top) top.appendChild(wrap);
    wrap.style.position = ""; wrap.style[end] = px(edgeR);
    var r = msw.getBoundingClientRect();
    wrap.style.top = px(r.top - hTop + (r.height - wrap.offsetHeight) / 2);
    var arrows = msw.querySelectorAll("button.arr");
    var lastArr = arrows[arrows.length - 1] || msw;
    if (hits(wrap, lastArr, 10)) {
      // Phones: no room beside the switcher, so it joins the night-mode switch in the top row.
      wrap.style[end] = wrap.style.top = ""; wrap.style.position = "relative";
      hright.appendChild(wrap);
      if (hright.parentNode === top) {
        var tr2 = toprow.getBoundingClientRect();
        hright.style.top = px(tr2.top - hTop + (tr2.height - hright.offsetHeight) / 2);
        if ((brand && hits(hright, brand, 12)) || matchMedia("(max-width:460px)").matches) { hright.style[end] = hright.style.top = ""; toprow.appendChild(hright); }
      }
    }
  }
  window.addEventListener("resize", layout);
  window.addEventListener("hk-lang", function () { layout(); setMenu(false); });
  if (window.ResizeObserver && top) new ResizeObserver(function () { layout(); }).observe(top);
  setTimeout(layout, 0);

  function paintAvatar(el) {
    if (avatar) { el.style.backgroundImage = 'url("' + avatar + '")'; el.textContent = ""; }
    else { el.style.backgroundImage = ""; el.textContent = initials(); }
  }
  function renderHeader() {
    paintAvatar($("hkacc-av"));
    $("hkacc-mn").textContent = U(displayName());
    $("hkacc-me").textContent = guest ? "Trying without an account" : user ? U(user.email) : "";
    $("hkacc-btn").title = user ? U(displayName() + " (" + user.email + ")") : "";
    $("hkacc-admin").hidden = !isAdmin;
    var em = $("hk-acct-email"); if (em) em.textContent = user ? U(user.email) : "";
  }

  function placeMenu() {
    var r = $("hkacc-btn").getBoundingClientRect(), m = menu;
    var vw = document.documentElement.clientWidth, vh = window.innerHeight;
    m.style.top = Math.round(Math.min(r.bottom + 8, Math.max(8, vh - m.offsetHeight - 8))) + "px";
    var far = window.HK_I18N.rtl(), gap = far ? r.left : vw - r.right;
    m.style.left = m.style.right = ""; m.style[far ? "left" : "right"] = Math.round(Math.min(Math.max(8, gap), Math.max(8, vw - m.offsetWidth - 8))) + "px";
  }
  function setMenu(open) {
    menu.classList.toggle("show", open);
    if (open) placeMenu();
    $("hkacc-btn").setAttribute("aria-expanded", String(open));
  }
  $("hkacc-btn").onclick = function (e) { e.stopPropagation(); setMenu(!$("hkacc-menu").classList.contains("show")); };
  document.addEventListener("click", function (e) { if (!wrap.contains(e.target) && !menu.contains(e.target)) setMenu(false); });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  // Phones resize the page when the address bar shows or hides: keep the menu in place instead of closing it.
  window.addEventListener("resize", function () { if (menu.classList.contains("show")) placeMenu(); });
  window.addEventListener("scroll", function () { if (menu.classList.contains("show")) placeMenu(); }, { passive: true });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { setMenu(false); closeProf(); } });
  $("hkacc-out").onclick = function () { window.HK_signOut(); };
  $("hkacc-manage").onclick = function () { setMenu(false); openProf(); };
  var so = $("hk-signout"); if (so) so.onclick = function () { window.HK_signOut(); };
  var mg = $("hk-manage"); if (mg) mg.onclick = function () { openProf(); };

  // ---------- Manage account sheet ----------
  var scrim = document.createElement("div");
  scrim.className = "scrim";
  scrim.id = "hkprof";
  scrim.innerHTML =
    '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="hkp-title"><div class="hkp-top"><button type="button" class="hkp-x" id="hkp-x" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="grab"></div>' +
    '<h2 id="hkp-title" style="text-align:center">Manage account</h2>' +

    '<h3>Profile picture</h3>' +
    '<div class="hkp-avrow"><div class="hkp-av" id="hkp-av"></div><div><div class="r">' +
    '<button type="button" class="btn" id="hkp-up">Upload photo</button><input type="file" id="hkp-file" accept="image/*" style="display:none">' +
    '<button type="button" class="btn dan" id="hkp-avdel">Remove</button></div>' +
    '<div class="err" id="hkp-averr" style="min-height:0;margin-top:6px"></div><div class="ok" id="hkp-avok" style="min-height:0;margin-top:6px"></div></div></div>' +
    '<form id="hkp-profile" novalidate><h3>Profile</h3>' +
    '<label class="fld">Full name<input id="hkp-name" maxlength="80" autocomplete="name"></label>' +
    '<div class="two"><label class="fld">Date of birth<input id="hkp-dob" type="date"></label>' +
    '<label class="fld">Currency symbol<input id="hkp-cur" maxlength="5" placeholder="e.g. Rs, $, €" autocomplete="off"></label></div>' +
    '<div class="note">The currency symbol is shown in front of amounts in the app and your PDFs.</div>' +
    '<div class="err" id="hkp-perr"></div><div class="ok" id="hkp-pok"></div>' +
    '<div class="acts"><span></span><button type="submit" class="btn pri">Save profile</button></div></form>' +

    '<div class="sec"><h3>Appearance</h3>' +
    '<label class="fld">Theme on this device<select id="hkp-theme"><option value="system">Match my device</option><option value="light">Day</option><option value="dark">Night</option></select></label>' +
    '<label class="fld" data-i18n="off"><span id="hkp-langl"></span><select id="hkp-lang">' + window.HK_I18N.langs.map(function (l) { return '<option value="' + l + '" lang="' + l + '">' + window.HK_I18N.names[l] + '</option>'; }).join("") + '</select></label></div>' +

    '<form class="sec" id="hkp-email" novalidate><h3>Email</h3>' +
    '<label class="fld">Email address<input id="hkp-em" type="email" autocomplete="email"></label>' +
    '<div class="note">We\'ll send a confirmation link to the new address. The change happens once you click it.</div>' +
    '<div class="err" id="hkp-eerr"></div><div class="ok" id="hkp-eok"></div>' +
    '<div class="acts"><span></span><button type="submit" class="btn">Change email</button></div></form>' +

    '<form class="sec" id="hkp-pw" novalidate><h3>Password</h3>' +
    '<div class="two"><label class="fld">New password<input id="hkp-pw1" type="password" autocomplete="new-password" minlength="6"></label>' +
    '<label class="fld">Repeat new password<input id="hkp-pw2" type="password" autocomplete="new-password" minlength="6"></label></div>' +
    '<div class="err" id="hkp-wer"></div><div class="ok" id="hkp-wok"></div>' +
    '<div class="acts"><span></span><button type="submit" class="btn">Change password</button></div></form>' +

    '<div class="sec"><h3>Your data</h3>' +
    '<div class="note">Download everything saved in your account as a JSON file.</div>' +
    '<div class="row2"><button type="button" class="btn" id="hkp-export">Download my data</button></div>' +
    '<div class="ok" id="hkp-xok"></div></div>' +

    '<div class="sec"><h3>Delete account</h3>' +
    '<div class="note">Permanently deletes your account and everything in it. This can\'t be undone.</div>' +
    '<div class="row2"><button type="button" class="btn dan" id="hkp-del">Delete my account…</button></div>' +
    '<div class="delbox" id="hkp-delbox" hidden><div>Type <b>DELETE</b> to confirm. Your account and all your data will be removed.</div>' +
    '<input id="hkp-delconf" autocomplete="off" style="height:42px;border-radius:10px;border:1px solid var(--line);background:var(--card);padding:0 10px">' +
    '<div class="err" id="hkp-derr" style="min-height:0"></div>' +
    '<div class="r" style="display:flex;gap:8px"><button type="button" class="btn dan" id="hkp-delgo">Delete everything</button><button type="button" class="btn" id="hkp-delno">Cancel</button></div></div></div>' +

    '<div class="acts" style="margin-top:16px"><button type="button" class="btn" id="hkp-out">Sign out</button><span style="flex:1"></span><button type="button" class="btn pri" id="hkp-close">Done</button></div>' +
    '</div>';
  document.body.appendChild(scrim);

  var lastFocus = null;
  function openProf() {
    lastFocus = document.activeElement;
    var m = (user && user.user_metadata) || {};
    paintAvatar($("hkp-av"));
    $("hkp-avdel").hidden = !avatar;
    $("hkp-averr").textContent = ""; $("hkp-avok").textContent = "";
    $("hkp-name").value = m.full_name || "";
    $("hkp-dob").value = m.dob || "";
    $("hkp-dob").max = new Date().toISOString().slice(0, 10);
    $("hkp-cur").value = m.currency || "";
    $("hkp-em").value = user ? user.email : "";
    $("hkp-pw1").value = ""; $("hkp-pw2").value = "";
    $("hkp-lang").value = window.HK_I18N.lang; $("hkp-langl").textContent = window.HK_I18N.t("Language");
    $("hkp-theme").value = window.HKTheme.choice();
    ["hkp-perr", "hkp-pok", "hkp-eerr", "hkp-eok", "hkp-wer", "hkp-wok", "hkp-xok", "hkp-derr"].forEach(function (id) { $(id).textContent = ""; });
    $("hkp-delbox").hidden = true;
    scrim.classList.add("show");
    setTimeout(function () { (matchMedia("(pointer:coarse)").matches ? $("hkp-x") : $("hkp-name")).focus({ preventScroll: true }); }, 60);
    scrim.querySelector(".sheet").scrollTop = 0;
  }
  function closeProf() {
    if (!scrim.classList.contains("show")) return;
    scrim.classList.remove("show");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  scrim.addEventListener("click", function (e) { if (e.target === scrim) closeProf(); });
  $("hkp-close").onclick = closeProf;
  $("hkp-x").onclick = closeProf;
  $("hkp-out").onclick = function () { window.HK_signOut(); };

  $("hkp-profile").onsubmit = async function (e) {
    e.preventDefault();
    $("hkp-perr").textContent = ""; $("hkp-pok").textContent = "";
    var dob = $("hkp-dob").value;
    if (dob && (dob > new Date().toISOString().slice(0, 10) || dob < "1900-01-01")) { $("hkp-perr").textContent = "Enter a real date of birth."; return; }
    var cur = $("hkp-cur").value.trim();
    var oldCur = (user.user_metadata && user.user_metadata.currency) || "";
    var r = await client.auth.updateUser({ data: { full_name: $("hkp-name").value.trim(), dob: dob, currency: cur } });
    if (r.error) { $("hkp-perr").textContent = r.error.message; return; }
    user = r.data.user;
    renderHeader();
    if (cur !== oldCur) { $("hkp-pok").textContent = "Saved. Updating amounts…"; setTimeout(function () { location.reload(); }, 600); }
    else $("hkp-pok").textContent = "Profile saved.";
  };

  // Profile picture: cropped to a square, resized to 256px and stored as a small JPEG
  // in the user's own "profile" document (private by Row Level Security).
  function loadImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("That file isn't an image we can read.")); };
      img.src = url;
    });
  }
  async function saveProfileDoc(data) {
    var r = await client.from("documents").upsert({ user_id: user.id, key: "profile", data: data, updated_at: new Date().toISOString() }, { onConflict: "user_id,key" });
    if (r.error) {
      if (/check constraint|documents_key_check/i.test(r.error.message || "")) throw new Error("Profile pictures need a quick database update first (see the setup notes).");
      throw new Error(r.error.message);
    }
  }
  $("hkp-up").onclick = function () { $("hkp-file").click(); };
  $("hkp-file").onchange = async function (e) {
    var f = e.target.files[0]; e.target.value = "";
    $("hkp-averr").textContent = ""; $("hkp-avok").textContent = "";
    if (!f) return;
    if (!/^image\//.test(f.type)) { $("hkp-averr").textContent = "Choose an image file."; return; }
    if (f.size > 15 * 1024 * 1024) { $("hkp-averr").textContent = "That image is too large (over 15 MB)."; return; }
    try {
      var img = await loadImage(f), S = 256, c = document.createElement("canvas");
      c.width = c.height = S;
      var side = Math.min(img.naturalWidth, img.naturalHeight);
      var sx = (img.naturalWidth - side) / 2, sy = (img.naturalHeight - side) / 2;
      var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, S, S);
      g.drawImage(img, sx, sy, side, side, 0, 0, S, S);
      var data = c.toDataURL("image/jpeg", 0.85);
      $("hkp-avok").textContent = "Saving…";
      await saveProfileDoc({ avatar: data });
      avatar = data; paintAvatar($("hkp-av")); renderHeader(); $("hkp-avdel").hidden = false;
      $("hkp-avok").textContent = "Profile picture saved.";
    } catch (err) { $("hkp-avok").textContent = ""; $("hkp-averr").textContent = err.message; }
  };
  $("hkp-avdel").onclick = async function () {
    $("hkp-averr").textContent = ""; $("hkp-avok").textContent = "";
    try {
      await saveProfileDoc({ avatar: "" });
      avatar = null; paintAvatar($("hkp-av")); renderHeader(); $("hkp-avdel").hidden = true;
      $("hkp-avok").textContent = "Profile picture removed.";
    } catch (err) { $("hkp-averr").textContent = err.message; }
  };

  $("hkp-lang").onchange = function (e) { window.HK_I18N.set(e.target.value); $("hkp-langl").textContent = window.HK_I18N.t("Language"); };
  $("hkp-theme").onchange = function (e) { window.HKTheme.set(e.target.value); };

  $("hkp-email").onsubmit = async function (e) {
    e.preventDefault();
    $("hkp-eerr").textContent = ""; $("hkp-eok").textContent = "";
    var em = $("hkp-em").value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { $("hkp-eerr").textContent = "Enter a valid email address."; return; }
    if (em.toLowerCase() === (user.email || "").toLowerCase()) { $("hkp-eerr").textContent = "That's already your email."; return; }
    var r = await client.auth.updateUser({ email: em }, { emailRedirectTo: new URL("./", location.href).href });
    if (r.error) { $("hkp-eerr").textContent = r.error.message; return; }
    $("hkp-eok").textContent = "Check " + U(em) + " for a confirmation link.";
  };

  $("hkp-pw").onsubmit = async function (e) {
    e.preventDefault();
    $("hkp-wer").textContent = ""; $("hkp-wok").textContent = "";
    var a = $("hkp-pw1").value, b = $("hkp-pw2").value;
    if (a.length < 6) { $("hkp-wer").textContent = "Use at least 6 characters."; return; }
    if (a !== b) { $("hkp-wer").textContent = "The two passwords don't match."; return; }
    var r = await client.auth.updateUser({ password: a });
    if (r.error) { $("hkp-wer").textContent = r.error.message; return; }
    $("hkp-pw1").value = ""; $("hkp-pw2").value = "";
    $("hkp-wok").textContent = "Password changed.";
  };

  $("hkp-export").onclick = async function () {
    $("hkp-xok").textContent = "Preparing…";
    var r = await client.from("documents").select("key,data,updated_at").eq("user_id", user.id);
    if (r.error) { $("hkp-xok").textContent = r.error.message; return; }
    var out = { exported_at: new Date().toISOString(), email: user.email, profile: user.user_metadata || {}, documents: r.data };
    var blob = new Blob([JSON.stringify(out, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "hisab-kitab-data-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
    $("hkp-xok").textContent = "Downloaded.";
  };

  $("hkp-del").onclick = function () { $("hkp-delbox").hidden = false; $("hkp-delconf").value = ""; $("hkp-delconf").focus(); };
  $("hkp-delno").onclick = function () { $("hkp-delbox").hidden = true; };
  $("hkp-delgo").onclick = async function () {
    $("hkp-derr").textContent = "";
    if ($("hkp-delconf").value.trim() !== "DELETE") { $("hkp-derr").textContent = "Type DELETE to confirm."; return; }
    var s = (await client.auth.getSession()).data.session;
    var res = await fetch("/api/admin", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer " + (s ? s.access_token : "") },
      body: JSON.stringify({ action: "deleteSelf" }),
    });
    var j = {}; try { j = await res.json(); } catch (_) { /* ignore */ }
    if (!res.ok) { $("hkp-derr").textContent = j.error || "Couldn't delete the account. Please try again."; return; }
    try { localStorage.removeItem("mexp2027-v1:" + user.id); } catch (_) { /* ignore */ }
    window.HK_signOut();
  };

  // ---------- Make room for Netlify's "Powered by Netlify" badge ----------
  // The badge is a fixed frame in the bottom-right corner that Netlify adds on its free plan.
  // We don't hide it; we make the bottom tab bar taller (and lift the + button and toasts)
  // so the badge sits in an empty strip below the tabs instead of covering them.
  var bcss = document.createElement("style");
  bcss.textContent = [
    // Phones and small tablets keep the bottom tab bar, with a strip under it for the badge.
    "@media screen and (max-width:899px){",
    "html.hk-badge .tabs{padding-bottom:calc(6px + var(--hkb,0px) + env(safe-area-inset-bottom))}",
    "html.hk-badge .fab{bottom:calc(84px + var(--hkb,0px) + env(safe-area-inset-bottom))}",
    "html.hk-badge .toast{bottom:calc(90px + var(--hkb,0px) + env(safe-area-inset-bottom))}",
    "html.hk-badge main{padding-bottom:calc(110px + var(--hkb,0px) + env(safe-area-inset-bottom))}",
    "}",
    // Wider screens: the tabs become a sidebar on the left, below the header.
    "@media screen and (min-width:900px){",
    "html .tabs{top:var(--hh,116px);bottom:0;right:auto;width:92px;grid-template-columns:1fr;grid-auto-rows:min-content;align-content:start;gap:4px;border-top:0;border-right:1px solid var(--line);padding:14px 6px calc(14px + env(safe-area-inset-bottom)) max(6px,env(safe-area-inset-left))}",
    "html .tabs a{min-height:64px;padding:8px 0;border-radius:12px}",
    "html .tabs a:hover{background:color-mix(in srgb,var(--ink) 5%,transparent)}",
    "html main{margin-left:max(92px,calc((100vw - 1100px) / 2));margin-right:auto;padding-bottom:calc(40px + var(--hkb,0px) + env(safe-area-inset-bottom))}",
    "html .fab{bottom:calc(84px + env(safe-area-inset-bottom))}",
    "html .toast{bottom:calc(28px + env(safe-area-inset-bottom))}",
    "}",
  ].join("\n");
  document.head.appendChild(bcss);
  function findBadge() {
    var vw = document.documentElement.clientWidth, vh = window.innerHeight;
    var frames = document.querySelectorAll("iframe");
    for (var i = 0; i < frames.length; i++) {
      var f = frames[i];
      if (f.closest("#hkprof, .hkacc")) continue;
      var cs = getComputedStyle(f);
      if (cs.position !== "fixed" || cs.display === "none" || cs.visibility === "hidden") continue;
      var r = f.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && r.height < 140 && r.bottom > vh - 60 && r.right > vw - 60) return r;
    }
    // Not an iframe? Look for any other fixed element of someone else's in the bottom-right corner.
    var mine = ".tabs,.fab,.toast,.scrim,#hkprof,.hkacc,.hkacc-menu,main,header,.top";
    var pts = [[vw - 30, vh - 24], [vw - 80, vh - 30], [vw - 30, vh - 50]];
    for (var p = 0; p < pts.length; p++) {
      var els = document.elementsFromPoint(pts[p][0], pts[p][1]);
      for (var j = 0; j < els.length; j++) {
        var el = els[j];
        if (el === document.body || el === document.documentElement) break;
        if (el.closest(mine)) continue;
        for (var a = el; a && a !== document.body; a = a.parentElement) {
          if (getComputedStyle(a).position === "fixed") {
            var rr = a.getBoundingClientRect();
            if (rr.height > 0 && rr.height < 140 && rr.width < vw * 0.8) return rr;
            break;
          }
        }
      }
    }
    return null;
  }
  function badgeRoom() {
    var r = findBadge(), root = document.documentElement;
    if (r) {
      root.style.setProperty("--hkb", Math.ceil(window.innerHeight - r.top + 4) + "px");
      root.classList.add("hk-badge");
    } else {
      root.classList.remove("hk-badge");
      root.style.removeProperty("--hkb");
    }
  }
  new MutationObserver(badgeRoom).observe(document.body, { childList: true, subtree: false, attributes: false });
  window.addEventListener("resize", badgeRoom);
  [300, 1000, 2500, 5000].forEach(function (t) { setTimeout(badgeRoom, t); });
  setInterval(badgeRoom, 4000);

  // ---------- Start ----------
  (async function () {
    if (guest) { renderHeader(); return; }
    var s = await client.auth.getSession();
    user = s.data.session ? s.data.session.user : null;
    if (!user) return;
    renderHeader();
    // Fresh copy of the profile (it may have changed on another device).
    var u = await client.auth.getUser();
    if (u.data && u.data.user) { user = u.data.user; renderHeader(); }
    try {
      var pr = await client.from("documents").select("data").eq("user_id", user.id).eq("key", "profile").maybeSingle();
      var a = pr && pr.data && pr.data.data && pr.data.data.avatar;
      if (typeof a === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(a)) { avatar = a; renderHeader(); }
    } catch (e) { /* no picture */ }
    var r = await client.from("admins").select("user_id").eq("user_id", user.id).maybeSingle();
    isAdmin = !!(r && r.data);
    renderHeader();
    if (window.HKGuest) window.HKGuest.offer(client, user);
    var link = $("hk-admin"); if (link && isAdmin) link.style.display = "";
  })();
})();
