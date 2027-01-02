import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const code = fs.readFileSync(new URL("../public/hk-theme.js", import.meta.url), "utf8");

// A tiny stand-in for the browser: just what hk-theme.js touches.
function load({ deviceDark = false, store = {}, blocked = false } = {}) {
  const classes = new Set(), attrs = {}, events = [];
  const device = { matches: deviceDark, addEventListener: (_, f) => { device.fire = f; } };
  const guard = () => { if (blocked) throw new Error("storage blocked"); };
  const ctx = {
    matchMedia: () => device,
    localStorage: {
      getItem: (k) => { guard(); return k in store ? store[k] : null; },
      setItem: (k, v) => { guard(); store[k] = String(v); },
      removeItem: (k) => { guard(); delete store[k]; },
    },
    document: {
      documentElement: {
        classList: { contains: (c) => classes.has(c), toggle: (c, on) => { on ? classes.add(c) : classes.delete(c); } },
        getAttribute: (k) => attrs[k] ?? null, setAttribute: (k, v) => { attrs[k] = v; },
        style: { setProperty() {} },
      },
      querySelectorAll: () => [], addEventListener() {}, dispatchEvent: (e) => events.push(e.detail),
    },
    addEventListener() {},
    CustomEvent: class { constructor(_, o) { this.detail = o.detail; } },
    MutationObserver: class { observe() {} },
  };
  ctx.window = ctx;
  vm.runInNewContext(code, ctx);
  return {
    theme: ctx.HKTheme, classes, attrs, events, store,
    setDevice(dark) { device.matches = dark; device.fire(); },
  };
}

test("starts in the device's mode", () => {
  for (const [deviceDark, mode] of [[true, "dark"], [false, "light"]]) {
    const t = load({ deviceDark });
    assert.equal(t.theme.get(), mode);
    assert.equal(t.theme.choice(), "system");
    assert.deepEqual([...t.classes], ["hk-" + mode]);
    assert.equal(t.attrs["data-theme"], mode);
  }
});

test("follows the device while the app is open", () => {
  const t = load();
  t.setDevice(true);
  assert.equal(t.theme.get(), "dark");
  assert.deepEqual(t.events, ["dark"]);
});

test("a manual choice is saved and wins over the device", () => {
  const t = load();
  t.theme.toggle();
  assert.equal(t.theme.get(), "dark");
  assert.equal(load({ store: t.store }).theme.get(), "dark");
  t.theme.set("light");
  t.setDevice(true);
  assert.equal(t.theme.get(), "light");
});

test("switching back to the device's mode follows the device again", () => {
  const t = load();
  t.theme.toggle();
  t.theme.toggle();
  assert.equal(t.theme.choice(), "system");
  t.setDevice(true);
  assert.equal(t.theme.get(), "dark");
});

test("a choice saved by older versions is dropped", () => {
  const t = load({ store: { "hk-theme": "dark" } });
  assert.equal(t.theme.get(), "light");
  assert.deepEqual(t.store, {});
});

test("still switches when storage is blocked", () => {
  const t = load({ blocked: true });
  t.theme.toggle();
  assert.equal(t.theme.get(), "dark");
});
