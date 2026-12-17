(function () {
  var $ = function (id) { return document.getElementById(id); };
  // Match the app's day/night header.
  if (document.documentElement.classList.contains("hk-dark")) {
    $("top").classList.add("night");
    $("top").style.setProperty("--a", "180deg");
  }

  var cfg = window.HISAB_CONFIG || {};
  if (!cfg.supabaseUrl || !window.supabase) {
    $("aerr").textContent = "Sign-in isn't available right now. Please try again later.";
    return;
  }
  var client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
  var appUrl = new URL("./", location.href).href;
  var here = location.origin + location.pathname;
  var signingUp = false;
  var recovering = /type=(recovery|invite)/.test(location.hash);

  function goApp() { location.replace(appUrl); }

  client.auth.onAuthStateChange(function (event, session) {
    if (event === "PASSWORD_RECOVERY") { recovering = true; showNewPw(); return; }
    if (session && !recovering && (event === "SIGNED_IN" || event === "INITIAL_SESSION")) goApp();
  });

  function showNewPw() {
    $("authform").hidden = true;
    $("newpwform").hidden = false;
    $("newpw").focus();
  }

  function setMode(up) {
    signingUp = up;
    $("atitle").textContent = up ? "Create an account" : "Sign in";
    $("asubmit").textContent = up ? "Create account" : "Sign in";
    $("atoggle").textContent = up ? "Already have an account? Sign in" : "New here? Create an account";
    $("apw").autocomplete = up ? "new-password" : "current-password";
    $("aforgot").hidden = up;
    $("aerr").textContent = "";
  }
  $("atoggle").onclick = function () { setMode(!signingUp); $("amsg").textContent = ""; };

  $("authform").onsubmit = async function (e) {
    e.preventDefault();
    var email = $("aemail").value.trim(), pw = $("apw").value;
    $("aerr").textContent = ""; $("amsg").textContent = "";
    if (!email || !pw) { $("aerr").textContent = "Enter your email and password."; return; }
    if (signingUp && pw.length < 6) { $("aerr").textContent = "Use at least 6 characters for your password."; return; }
    $("asubmit").disabled = true;
    try {
      var res = signingUp
        ? await client.auth.signUp({ email: email, password: pw, options: { emailRedirectTo: appUrl } })
        : await client.auth.signInWithPassword({ email: email, password: pw });
      if (res.error) { $("aerr").textContent = res.error.message; return; }
      if (signingUp && !res.data.session) {
        setMode(false);
        $("amsg").textContent = "Check your email for a confirmation link, then sign in here.";
        return;
      }
      goApp();
    } finally { $("asubmit").disabled = false; }
  };

  $("aforgot").onclick = async function () {
    var email = $("aemail").value.trim();
    $("aerr").textContent = "";
    if (!email) { $("aerr").textContent = "Type your email above first."; return; }
    var r = await client.auth.resetPasswordForEmail(email, { redirectTo: here });
    $("amsg").textContent = r.error ? r.error.message : "If that email has an account, a reset link is on its way.";
  };

  $("newpwform").onsubmit = async function (e) {
    e.preventDefault();
    var pw = $("newpw").value;
    if (pw.length < 6) { $("nperr").textContent = "Use at least 6 characters."; return; }
    var r = await client.auth.updateUser({ password: pw });
    if (r.error) { $("nperr").textContent = r.error.message; return; }
    recovering = false;
    goApp();
  };

  if (recovering) showNewPw();
})();
