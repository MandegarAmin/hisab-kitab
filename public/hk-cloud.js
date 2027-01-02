// Hisab-Kitab cloud bridge.
// The app was written for Claude artifacts, where it calls window.claude.use("db" | "user" | "downloads" | "desktop").
// This file provides the same small API backed by Supabase, so the app itself stays unchanged:
//   - "user":      the signed-in Supabase user
//   - "db":        collection(...).doc(key).set(data) and onSnapshot(cb), stored in public.documents
//                  (one row per user and key; Row Level Security keeps each user's rows private)
//   - "downloads": save({filename, data}) as a normal browser download
//   - "desktop":   not available on the web (null)
// Visitors trying the app without an account get none of that: see hk-guest.js.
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
  var guest = window.HKGuest;
  if (user && guest) guest.pause();

  // Trying without an account (hk-guest.js): the page stays on this device, with no database client.
  // Links from confirmation and reset emails carry their own hash and always go to the sign-in page.
  var fromEmail = /(^#|&)(access_token|error|error_code|type)=/.test(location.hash);
  if (!user && guest && !fromEmail && guest.begin(/[?&]guest=1(&|$)/.test(location.search))) {
    if (location.search) history.replaceState(null, "", location.pathname + location.hash);
    window.HK_GUEST = true;
    window.HK_UID = guest.UID;
    window.HK_EMAIL = "";
    window.HK_CUR = String(guest.meta().cur || "").slice(0, 5);
    // No "db": the app then saves on this device only.
    var onDevice = { downloads: { save: saveFile } };
    window.claude = { use: async function (name) { return onDevice[name] || null; } };
    return;
  }

  if (!user || !window.supabase) {
    location.replace("login.html" + (location.hash || ""));
    // Stop the rest of the page from running with no account.
    throw new Error("Signed out: redirecting to login.");
  }
  window.HK_UID = user.id;
  window.HK_EMAIL = user.email || "";
  // Optional currency symbol from the user's profile (Manage account).
  var cur = (user.user_metadata && user.user_metadata.currency) || "";
  window.HK_CUR = String(cur).trim().slice(0, 5);

  var client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
  window.HK_SUPABASE = client;

  client.auth.onAuthStateChange(function (event, session) {
    if (event === "SIGNED_OUT" || (session && session.user && session.user.id !== user.id)) {
      location.replace("login.html");
    }
  });

  async function saveFile(opts) {
    var url = URL.createObjectURL(opts.data);
    var a = document.createElement("a");
    a.href = url; a.download = opts.filename || "download";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
  }

  function netErr(error) {
    // Errors worth retrying (offline, timeouts, server hiccups) look like "unavailable" to the app.
    var msg = String((error && (error.message || error.details)) || "");
    var status = error && error.status;
    // The database refuses this document name: supabase/schema.sql needs to be run again. Retrying won't help.
    if (error && error.code === "23514") return { code: "schema", message: msg };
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
      save: saveFile,
    },
    desktop: null,
  };

  window.claude = {
    use: async function (name) { return Object.prototype.hasOwnProperty.call(api, name) ? api[name] : null; },
  };

  window.HK_signOut = async function () {
    try { await client.auth.signOut(); } catch (e) { /* fall through */ }
    location.replace("login.html");
  };

})();
