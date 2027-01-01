import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import test from "node:test";
test("trackers are private and only the reminder service can read verified email", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  const a = crypto.randomUUID(),
    b = crypto.randomUUID();
  await db.exec(`create schema auth;
create role authenticated; create role anon; create role service_role bypassrls;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,deleted_at timestamptz,banned_until timestamptz);
create function auth.uid() returns uuid language sql as $$select current_setting('app.uid')::uuid$$;
insert into auth.users values ('${a}','a@example.org',now()),('${b}','b@example.org',null);`);
  await db.exec(
    await readFile("supabase/migrations/202612290001_subly.sql", "utf8"),
  );
  await db.exec(
    await readFile("supabase/migrations/202612290002_retry.sql", "utf8"),
  );
  await db.exec(
    await readFile("supabase/migrations/202701010001_budget.sql", "utf8"),
  );
  const query = async (sql) => (await db.query(sql)).rows;
  await db.exec(
    `set role authenticated; set app.uid='${a}'; insert into trackers default values;set app.uid='${b}'; insert into trackers default values;`,
  );
  assert.deepEqual(await query("select user_id from trackers"), [
    { user_id: b },
  ]);
  assert.deepEqual(
    await query(
      `update trackers set currency='USD' where user_id='${a}' returning user_id`,
    ),
    [],
  );
  await assert.rejects(
    query(`update trackers set user_id='${a}'`),
    /row-level security/,
  );
  assert.deepEqual(
    await query("update trackers set budget_cents=1200 returning budget_cents"),
    [{ budget_cents: 1200 }],
  );
  await assert.rejects(
    query("update trackers set budget_cents=0"),
    /check constraint/,
  );
  const rpc = "select email from reminder_accounts('2027-01-01')";
  await assert.rejects(query(rpc), /permission denied/);
  await db.exec("set role anon");
  await assert.rejects(query("select * from trackers"), /permission denied/);
  await db.exec("set role service_role");
  assert.deepEqual(await query(rpc), [{ email: "a@example.org" }]);
  await db.exec(
    `insert into renewal_mail(user_id,due) values ('${a}','2027-01-01')`,
  );
  assert.deepEqual(await query(rpc), []);
  await db.exec("delete from renewal_mail");
  assert.deepEqual(await query(rpc), [{ email: "a@example.org" }]);
});
