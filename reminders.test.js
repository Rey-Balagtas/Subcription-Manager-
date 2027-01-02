import test from "node:test";
import assert from "node:assert/strict";
import { reminders, notify, calendar } from "./reminders.js";
const plan = {
  id: "a",
  name: "Test, service",
  start: "2028-01-31",
  cycle: "Monthly",
};
test("3 calendar days before leap day, skipping paused plans", () => {
  assert.equal(reminders([plan], "2028-02-25").length, 0);
  assert.equal(
    reminders([plan, { ...plan, paused: true }], "2028-02-26")[0].remaining,
    3,
  );
  assert.equal(reminders([{ ...plan, paused: true }], "2028-02-26").length, 0);
});
test("catch up once, then alert again for next cycle", () => {
  const store = {
    getItem() {
      return this.value;
    },
    setItem(k, v) {
      this.value = v;
    },
  };
  const sent = [];
  for (const day of ["2028-02-27", "2028-02-28", "2028-02-29", "2028-03-28"])
    notify([plan], day, store, (s) => sent.push(s.due));
  assert.deepEqual(sent, ["2028-02-29", "2028-03-31"]);
});
test("switching accounts keeps each reminder history separate", () => {
  const history = new Map();
  const store = {
    getItem: (key) => history.get(key),
    setItem: (key, value) => history.set(key, value),
  };
  const sent = [];
  for (const account of ["a", "b", "a", "b"]) {
    notify(
      [{ ...plan, id: account }],
      "2028-02-27",
      store,
      () => sent.push(account),
      account,
    );
  }
  assert.deepEqual(sent, ["a", "b"]);
});
test("calendar preserves month ends and has one alarm per event", () => {
  const file = calendar(
    [plan, { ...plan, name: "paused", paused: true }],
    "2028-02-01",
  );
  assert.ok(
    file.includes("DTSTART:20280229T090000") &&
      file.includes("DTSTART:20280331T090000"),
  );
  assert.equal(file.match(/TRIGGER:-P3D/g).length, 12);
  assert.equal(file.includes("paused"), false);
  assert.ok(file.includes("Test\\, service renews"));
});
