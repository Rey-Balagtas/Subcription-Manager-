import test from "node:test";
import assert from "node:assert/strict";
import { next, monthly } from "./billing.js";
for (const [cycle, start, today, expected] of [
  ["Monthly", "2026-01-31", "2026-02-10", "2026-02-28"],
  ["Monthly", "2026-01-31", "2026-03-01", "2026-03-31"],
  ["Yearly", "2024-02-29", "2025-02-28", "2025-02-28"],
  ["Yearly", "2024-02-29", "2028-01-01", "2028-02-29"],
  ["Quarterly", "2025-11-30", "2026-03-01", "2026-05-30"],
  ["Weekly", "2026-12-27", "2026-12-29", "2027-01-03"],
  ["Weekly", "2027-02-18", "2026-12-29", "2027-02-18"],
])
  test(cycle + " starting " + start + " as of " + today, () =>
    assert.equal(next({ cycle, start }, today), expected),
  );
test("monthly estimates exclude paused plans", () => {
  for (const [cycle, expected] of Object.entries({
    Monthly: 1200,
    Yearly: 100,
    Quarterly: 400,
    Weekly: 5200,
  })) {
    assert.equal(monthly({ cycle, cents: 1200 }), expected);
    assert.equal(monthly({ cycle, cents: 1200, paused: true }), 0);
  }
});
import { restore } from "./backup.js";
import { sample } from "./billing.js";
test("restores personal data and rejects invalid schedules", () => {
  const items = sample("2026-01-01");
  const read = () =>
    restore(JSON.stringify({ version: 1, currency: "USD", items }));
  assert.equal(read().items[0].name, "Netflix");
  items[0].cycle = "Invalid";
  assert.throws(read);
});
