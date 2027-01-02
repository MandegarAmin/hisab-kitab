// Day / night mode, shared by every page. Load it in <head> so the right mode is set before
// anything is drawn: a page that starts in day and then switches visibly flips on load.
//
// Without a saved choice the app follows the device, live. Choosing a mode by hand saves it on
// this device. The switch goes back to following the device when it is flipped to the mode the
// device already has, so nobody gets stuck on an old choice.
//
// Style night with :root.hk-dark. Any <button role="switch" data-theme-toggle> becomes a switch.
(function () {
  // "hk-theme" held choices from before the app followed the device; those start fresh.
  var KEY = "hk-mode", OLD_KEY = "hk-theme";
  var root = document.documentElement;
  var device = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : { matches: false };
  var memory = null; // the choice when storage is blocked
  var mode = null, angle = 0;

  function valid(v) { return v === "dark" || v === "light" ? v : null; }
  function deviceMode() { return device.matches ? "dark" : "light"; }
  function saved() {
    try { return valid(localStorage.getItem(KEY)) || memory; } catch (e) { return memory; }
  }

  function paintRoot() {
    var dark = mode === "dark";
    if (root.classList.contains("hk-dark") !== dark) root.classList.toggle("hk-dark", dark);
    if (root.classList.contains("hk-light") === dark) root.classList.toggle("hk-light", !dark);
    if (root.getAttribute("data-theme") !== mode) root.setAttribute("data-theme", mode);
  }
  function paintControls() {
    var dark = mode === "dark";
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) { m.setAttribute("content", dark ? "#020617" : "#0369a1"); });
    document.querySelectorAll("[data-theme-toggle]").forEach(function (b) {
      b.setAttribute("aria-checked", String(dark));
      b.title = dark ? "Night mode is on" : "Night mode is off";
    });
  }

  function update() {
    var next = saved() || deviceMode();
    if (next === mode) return;
    var first = mode === null;
    mode = next;
    // The sun and moon keep turning the same way on each change.
    angle = first ? (mode === "dark" ? 180 : 0) : angle + 180;
    root.style.setProperty("--a", angle + "deg");
    paintRoot();
    paintControls();
    if (!first) document.dispatchEvent(new CustomEvent("hk-theme", { detail: mode }));
  }

  function set(choice) {
    memory = valid(choice);
    try {
      if (memory) localStorage.setItem(KEY, memory); else localStorage.removeItem(KEY);
    } catch (e) { /* storage blocked: the choice lasts until the page closes */ }
    update();
  }
  function toggle() {
    var next = mode === "dark" ? "light" : "dark";
    set(next === deviceMode() ? "system" : next);
  }

  try { localStorage.removeItem(OLD_KEY); } catch (e) { /* ignore */ }
  update();

  if (device.addEventListener) device.addEventListener("change", update);
  else if (device.addListener) device.addListener(update); // older Safari
  addEventListener("storage", function (e) {
    if (e.key === KEY || e.key === null) { memory = null; update(); }
  });
  addEventListener("pageshow", update); // page restored by the Back button
  document.addEventListener("DOMContentLoaded", paintControls);
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest("[data-theme-toggle]")) toggle();
  });
  // Keep our mode even if a page host changes its own theme attribute.
  new MutationObserver(paintRoot).observe(root, { attributes: true, attributeFilter: ["data-theme", "class"] });

  window.HKTheme = {
    get: function () { return mode; },                  // "dark" | "light"
    choice: function () { return saved() || "system"; }, // "dark" | "light" | "system"
    set: set,
    toggle: toggle
  };
})();
