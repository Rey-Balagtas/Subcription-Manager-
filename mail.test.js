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

test("email preserves fractional amounts for zero-decimal currencies", () => {
  const result = digest(
    { ...a, currency: "JPY", items: [{ ...item, cents: 1050 }] },
    "2027-02-25",
  );
  assert.ok(result.text.includes("10.50"));
});

test("failed Gmail submissions release the claim and concurrent runs send only once", async () => {
  const log = new Set();
  let calls = 0;
  const db = {
    rpc: async () => ({ data: [a] }),
    from: () => ({
      insert: async (row) => {
        const key = JSON.stringify(row);
        if (log.has(key)) return { error: { code: "23505" } };
        log.add(key);
        return {};
      },
      delete: () => ({
        match: async (row) => {
          log.delete(JSON.stringify(row));
          return {};
        },
      }),
    }),
  };
  const run = () =>
    deliver(
      db,
      async () => {
        if (++calls === 1) throw Error("SMTP failed");
      },
      "2027-02-25",
    );
  assert.equal((await run()).failed, 1);
  assert.equal(log.size, 0);
  const results = await Promise.all([run(), run()]);
  assert.equal(results[0].sent + results[1].sent, 1);
  assert.equal(calls, 2);
  assert.equal(log.size, 1);
});
