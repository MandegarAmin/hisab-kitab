import test from "node:test";
import assert from "node:assert";
import { monthSummary } from "../netlify/lib/admin-core.mjs";

test("monthSummary totals income and expenses", () => {
  const s = monthSummary("m-2026-12", { inc: 3000, oth: 250.5, tx: [{ amt: 100.25 }, { amt: "49.75" }, { amt: "x" }] });
  assert.deepStrictEqual(s, { month: "2026-12", income: 3250.5, spent: 150, expenses: 3 });
});

test("monthSummary handles empty or odd data", () => {
  assert.deepStrictEqual(monthSummary("m-2027-01", null), { month: "2027-01", income: 0, spent: 0, expenses: 0 });
});
