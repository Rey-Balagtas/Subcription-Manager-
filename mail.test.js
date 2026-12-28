import test from "node:test";
import assert from "node:assert/strict";
import { manilaDay, deliver, digest } from "./api/renewals.js";
const item = {
  name: "Music",
  cycle: "Monthly",
  start: "2026-01-31",
  cents: 15900,
  paused: false,
};
const a = {
  user_id: "user1",
  email: "a@example.org",
  currency: "PHP",
  items: [
    item,
    { ...item, name: "Video" },
    { ...item, name: "Paused", paused: true },
  ],
};
test("Manila date and three-day digest across month ends", () => {
  const day = manilaDay(new Date("2027-02-24T16:00:00Z"));
  assert.equal(day, "2027-02-25");
  const result = digest(a, day);
  assert.deepEqual(result.to, [a.email]);
  assert.match(result.text, /Music — ₱159.00/);
  assert.match(result.text, /Video/);
  assert.doesNotMatch(result.text, /Paused/);
  assert.equal(digest(a, "2027-02-26"), null);
});
test("failed deliveries retry with same idempotency key and only success is recorded", async () => {
  const log = [],
    keys = [];
  const db = {
    rpc: async () => ({ data: log.length ? [] : [a] }),
    from: () => ({
      insert: async (row) => {
        log.push(row);
        return {};
      },
    }),
  };
  const run = () =>
    deliver(
      db,
      async (_, id) => {
        keys.push(id);
        if (keys.length === 1) throw Error();
      },
      "2027-02-25",
    );
  assert.equal((await run()).failed, 1);
  assert.equal((await run()).sent, 1);
  assert.equal((await run()).sent, 0);
  assert.deepEqual(keys, ["subly/user1/2027-02-28", "subly/user1/2027-02-28"]);
});
