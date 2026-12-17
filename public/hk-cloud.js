// Hisab-Kitab cloud bridge.
// The app was written for Claude artifacts, where it calls window.claude.use("db" | "user" | "downloads" | "desktop").
// This file provides the same small API backed by Supabase, so the app itself stays unchanged:
//   - "user":      the signed-in Supabase user
//   - "db":        collection(...).doc(key).set(data) and onSnapshot(cb), stored in public.documents
//                  (one row per user and key; Row Level Security keeps each user's rows private)
//   - "downloads": save({filename, data}) as a normal browser download
//   - "desktop":   not available on the web (null)
// It must load in <head> before the app's scripts: it sends signed-out visitors to login.html
// and sets window.HK_UID so the app's on-device cache is kept separate per account.
(function () {
  var cfg = window.HISAB_CONFIG || {};
  // Same key supabase-js uses to keep the session in localStorage.
  var storageKey = null;
  try { storageKey = "sb-" + new URL(cfg.supabaseUrl).hostname.split(".")[0] + "-auth-token"; } catch (e) { /* not configured */ }

  function storedUser() {
    try {
      var raw = storageKey && localStorage.getItem(storageKey);
      var s = raw && JSON.parse(raw);
      return (s && s.user && s.user.id) ? s.user : null;
    } catch (e) { return null; }
  }

  var user = storedUser();
  if (!user || !window.supabase) {
    location.replace("login.html" + (location.hash || ""));
    // Stop the rest of the page from running with no account.
    throw new Error("Signed out: redirecting to login.");
  }
  window.HK_UID = user.id;
  window.HK_EMAIL = user.email || "";

  var client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
  window.HK_SUPABASE = client;

  client.auth.onAuthStateChange(function (event, session) {
    if (event === "SIGNED_OUT" || (session && session.user && session.user.id !== user.id)) {
      location.replace("login.html");
    }
  });

  function netErr(error) {
    // Errors worth retrying (offline, timeouts, server hiccups) look like "unavailable" to the app.
    var msg = String((error && (error.message || error.details)) || "");
    var status = error && error.status;
    if (!status || status >= 500 || /fetch|network|timeout|Failed/i.test(msg)) return { code: "unavailable", message: msg };
    return { code: "error", message: msg };
  }

  function makeCollection() {
    var listeners = [];
    var lastJson = {};

    async function fetchAll() {
      var res = await client.from("documents").select("key,data").eq("user_id", user.id);
      if (res.error) throw netErr(res.error);
      return res.data;
    }

    async function emit() {
      var rows;
      try { rows = await fetchAll(); }
      catch (e) { listeners.forEach(function (l) { if (l.err) l.err(e); }); return; }
      var docs = rows.map(function (r) {
        lastJson[r.key] = JSON.stringify(r.data);
        return { id: r.key, exists: true, data: function () { return JSON.parse(JSON.stringify(r.data)); } };
      });
      var snap = { metadata: { fromCache: false }, docs: docs };
      listeners.forEach(function (l) { l.cb(snap); });
    }

    var polling = null;
    function startPolling() {
      if (polling) return;
      // Pick up changes made on another device.
      polling = setInterval(function () { if (document.visibilityState === "visible") emit(); }, 30000);
      window.addEventListener("focus", emit);
      document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") emit(); });
    }

    return {
      doc: function (key) {
        return {
          set: async function (data) {
            var json = JSON.stringify(data);
            var res = await client.from("documents").upsert(
              { user_id: user.id, key: key, data: data, updated_at: new Date().toISOString() },
              { onConflict: "user_id,key" }
            );
            if (res.error) {
              if (/too large|payload|exceed/i.test(res.error.message || "")) throw { code: "quota_exceeded" };
              throw netErr(res.error);
            }
            lastJson[key] = json;
          },
        };
      },
      onSnapshot: function (cb, err) {
        listeners.push({ cb: cb, err: err });
        emit();
        startPolling();
        return function () { listeners = listeners.filter(function (l) { return l.cb !== cb; }); };
      },
    };
  }

  var collection = null;
  var api = {
    user: { id: async function () { return user.id; } },
    db: { collection: function () { return collection || (collection = makeCollection()); } },
    downloads: {
      save: async function (opts) {
        var url = URL.createObjectURL(opts.data);
        var a = document.createElement("a");
        a.href = url; a.download = opts.filename || "download";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
      },
    },
    desktop: null,
  };

  window.claude = {
    use: async function (name) { return Object.prototype.hasOwnProperty.call(api, name) ? api[name] : null; },
  };

  // ---------- Account card (Budgets tab) ----------
  window.HK_signOut = async function () {
    try { await client.auth.signOut(); } catch (e) { /* fall through */ }
    location.replace("login.html");
  };

  document.addEventListener("DOMContentLoaded", async function () {
    var em = document.getElementById("hk-acct-email");
    if (em) em.textContent = user.email || "";
    var so = document.getElementById("hk-signout");
    if (so) so.onclick = window.HK_signOut;
    try {
      var r = await client.from("admins").select("user_id").eq("user_id", user.id).maybeSingle();
      var link = document.getElementById("hk-admin");
      if (link && r.data) link.style.display = "";
    } catch (e) { /* not an admin */ }
  });
})();
