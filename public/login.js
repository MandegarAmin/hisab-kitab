(function () {
  // Text this script puts on the page; the rest is in login.html.
  var TEXT = {
    signIn: "Sign in",
    signUp: "Create an account",
    signUpButton: "Create account",
    toSignUp: "New here? Create an account",
    toSignIn: "Already have an account? Sign in",
    showPw: "Show password",
    hidePw: "Hide password",
    unavailable: "Sign-in isn't available right now. Please try again later.",
    needBoth: "Enter your email and password.",
    shortPw: "Use at least 6 characters for your password.",
    shortNewPw: "Use at least 6 characters.",
    checkEmail: "Check your email for a confirmation link, then sign in here.",
    needEmail: "Type your email above first.",
    resetSent: "If that email has an account, a reset link is on its way.",
    offline: "Couldn't connect. Check your internet and try again.",
  };

  var $ = function (id) { return document.getElementById(id); };
  var root = document.documentElement;
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var signingUp = false;

  /* ---------- show / hide password ---------- */
  function paintEye(b) {
    var shown = $(b.getAttribute("data-for")).type === "text";
    b.setAttribute("aria-pressed", String(shown));
    b.setAttribute("aria-label", TEXT.showPw);
    b.title = shown ? TEXT.hidePw : TEXT.showPw;
  }
  document.querySelectorAll(".eye").forEach(function (b) {
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/><path class="slash" d="M4 3l16 18"/></svg>';
    b.onclick = function () {
      var i = $(b.getAttribute("data-for"));
      i.type = i.type === "password" ? "text" : "password";
      paintEye(b);
    };
    paintEye(b);
  });

  /* ---------- motion: the scenery shifts a little with the pointer ---------- */
  if (!calm && matchMedia("(hover: hover) and (min-width: 861px)").matches) {
    var layers = document.querySelectorAll("[data-depth]"), waiting = false;
    addEventListener("pointermove", function (e) {
      if (waiting) return;
      waiting = true;
      requestAnimationFrame(function () {
        waiting = false;
        var x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5, dir = root.dir === "rtl" ? -1 : 1;
        layers.forEach(function (g) {
          var d = +g.getAttribute("data-depth");
          g.style.translate = (-x * d * dir).toFixed(1) + "px " + (-y * d * 0.6).toFixed(1) + "px";
        });
      });
    }, { passive: true });
  }

  function fail(box, text) {
    box.textContent = text;
    var p = $("panel");
    p.classList.remove("no"); void p.offsetWidth; p.classList.add("no");
  }

  /* ---------- accounts ---------- */
  var cfg = window.HISAB_CONFIG || {};
  if (!cfg.supabaseUrl || !window.supabase) {
    $("aerr").textContent = TEXT.unavailable;
    $("authform").onsubmit = function (e) { e.preventDefault(); };
    return;
  }
  // Read the link type before the client clears it from the address.
  var recovering = /type=(recovery|invite)/.test(location.hash);
  var client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
  var appUrl = new URL("./", location.href).href;
  var here = location.origin + location.pathname;
  var leaving = false;

  // After signing in by hand, the coins fly up for a moment before the app opens.
  function goApp(celebrate) {
    if (leaving) return;
    leaving = true;
    if (!celebrate || calm) { location.replace(appUrl); return; }
    root.classList.add("leaving");
    setTimeout(function () { location.replace(appUrl); }, 450);
  }

  client.auth.onAuthStateChange(function (event, session) {
    if (event === "PASSWORD_RECOVERY") { recovering = true; showNewPw(); return; }
    if (session && !recovering && (event === "SIGNED_IN" || event === "INITIAL_SESSION")) goApp(event === "SIGNED_IN" && submitted);
  });
  var submitted = false;

  function showNewPw() {
    $("authform").hidden = true;
    $("newpwform").hidden = false;
    $("newpw").focus();
  }

  function setMode(up) {
    signingUp = up;
    $("atitle").textContent = up ? TEXT.signUp : TEXT.signIn;
    $("asubmit").firstElementChild.textContent = up ? TEXT.signUpButton : TEXT.signIn;
    $("atoggle").textContent = up ? TEXT.toSignIn : TEXT.toSignUp;
    $("apw").autocomplete = up ? "new-password" : "current-password";
    $("aforgot").hidden = up;
    $("aerr").textContent = "";
  }
  $("atoggle").onclick = function () { setMode(!signingUp); $("amsg").textContent = ""; };

  $("authform").onsubmit = async function (e) {
    e.preventDefault();
    var email = $("aemail").value.trim(), pw = $("apw").value;
    $("aerr").textContent = ""; $("amsg").textContent = "";
    if (!email || !pw) { fail($("aerr"), TEXT.needBoth); $(email ? "apw" : "aemail").focus(); return; }
    if (signingUp && pw.length < 6) { fail($("aerr"), TEXT.shortPw); return; }
    $("asubmit").disabled = true;
    submitted = true;
    try {
      var res = signingUp
        ? await client.auth.signUp({ email: email, password: pw, options: { emailRedirectTo: appUrl } })
        : await client.auth.signInWithPassword({ email: email, password: pw });
      if (res.error) { fail($("aerr"), res.error.message); return; }
      if (signingUp && !res.data.session) {
        setMode(false);
        $("amsg").textContent = TEXT.checkEmail;
        return;
      }
      goApp(true);
    } catch (err) {
      fail($("aerr"), TEXT.offline);
    } finally { if (!leaving) $("asubmit").disabled = false; }
  };

  $("aforgot").onclick = async function () {
    var email = $("aemail").value.trim();
    $("aerr").textContent = ""; $("amsg").textContent = "";
    if (!email) { fail($("aerr"), TEXT.needEmail); $("aemail").focus(); return; }
    var r = await client.auth.resetPasswordForEmail(email, { redirectTo: here });
    if (r.error) fail($("aerr"), r.error.message);
    else $("amsg").textContent = TEXT.resetSent;
  };

  $("newpwform").onsubmit = async function (e) {
    e.preventDefault();
    var pw = $("newpw").value;
    $("nperr").textContent = "";
    if (pw.length < 6) { fail($("nperr"), TEXT.shortNewPw); return; }
    $("npsubmit").disabled = true;
    try {
      var r = await client.auth.updateUser({ password: pw });
      if (r.error) { fail($("nperr"), r.error.message); return; }
      recovering = false;
      goApp(true);
    } catch (err) {
      fail($("nperr"), TEXT.offline);
    } finally { if (!leaving) $("npsubmit").disabled = false; }
  };

  if (recovering) showNewPw();
  else if (location.hash === "#signup") setMode(true);
})();
