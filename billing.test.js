import test from "node:test";
import assert from "node:assert/strict";
import { next, monthly, renewalsInMonth, upcomingCharges } from "./billing.js";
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

test("the current calendar month includes today and skips past and paused payments", () => {
  const items = [
    { id: 1, start: "2026-12-01", cycle: "Weekly" },
    { id: 2, start: "2026-12-15", cycle: "Monthly", paused: true },
    { id: 3, start: "2026-09-21", cycle: "Quarterly" },
    { id: 4, start: "2026-11-14", cycle: "Monthly" },
  ];
  assert.deepEqual(
    renewalsInMonth(items, "2026-12-15", "2026-12").map(({ id, due }) => [
      id,
      due,
    ]),
    [
      [1, "2026-12-15"],
      [3, "2026-12-21"],
      [1, "2026-12-22"],
      [1, "2026-12-29"],
    ],
  );
});

test("the calendar preserves separate renewals on a leap day", () => {
  const items = [
    { id: 1, start: "2027-12-31", cycle: "Monthly" },
    { id: 2, start: "2024-02-29", cycle: "Yearly" },
    { id: 3, start: "2028-03-01", cycle: "Weekly" },
  ];
  const bills = renewalsInMonth(items, "2027-12-29", "2028-02");
  assert.deepEqual(
    bills.map(({ id, due }) => [id, due]),
    [
      [1, "2028-02-29"],
      [2, "2028-02-29"],
    ],
  );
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

test("seven days include today and cross years, while monthly dues end in December", () => {
  const items = [
    { start: "2026-12-29", cycle: "Weekly", cents: 100 },
    { start: "2025-12-31", cycle: "Yearly", cents: 12000 },
    { start: "2027-01-04", cycle: "Monthly", cents: 300 },
    { start: "2027-01-05", cycle: "Monthly", cents: 500 },
    { start: "2026-12-30", cycle: "Monthly", cents: 700, paused: true },
  ];
  assert.deepEqual(upcomingCharges(items, "2026-12-29"), {
    week: 12400,
    month: 12100,
    through: "2027-01-04",
  });
});
test("month totals include every remaining weekly payment", () => {
  assert.deepEqual(
    upcomingCharges(
      [{ start: "2027-01-01", cycle: "Weekly", cents: 150 }],
      "2027-01-02",
    ),
    { week: 150, month: 600, through: "2027-01-08" },
  );
});
test("backup budgets are optional and validated", () => {
  const read = (budgetCents) =>
    restore(
      JSON.stringify({ version: 1, items: [], currency: "PHP", budgetCents }),
    );
  assert.equal(read().budgetCents, null);
  assert.equal(read(1500).budgetCents, 1500);
  for (const invalid of [0, -1, 1.5, "100", 100000000000])
    assert.throws(() => read(invalid));
});
