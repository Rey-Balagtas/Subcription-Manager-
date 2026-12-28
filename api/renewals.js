import { createClient } from "@supabase/supabase-js";
import { next, addDays, cycles, date, iso } from "../billing.js";

export function manilaDay(now) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
export function digest(account, today) {
  const due = addDays(today, 3);
  const formatter = new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: account.currency,
  });
  const lines = account.items
    .filter(
      (s) =>
        s &&
        s.paused === false &&
        typeof s.name === "string" &&
        Number.isSafeInteger(s.cents) &&
        typeof s.start === "string" &&
        /^\d{4}-\d\d-\d\d$/.test(s.start) &&
        iso(date(s.start)) === s.start &&
        Object.hasOwn(cycles, s.cycle) &&
        next(s, today) === due,
    )
    .map(
      (s) =>
        s.name.replace(/[\r\n]+/g, " ").slice(0, 70) +
        " — " +
        formatter.format(s.cents / 100),
    );
  if (!lines.length) return null;
  return {
    to: [account.email],
    subject: "Subly · Renewals in 3 days (" + due + ")",
    text: [
      "Your upcoming renewals on " + due + ":",
      "",
      ...lines,
      "",
      "You can turn off renewal emails in Subly Settings.",
    ].join("\n"),
  };
}
export async function deliver(db, send, today) {
  const due = addDays(today, 3);
  let cursor = null,
    sent = 0,
    failed = 0;
  while (true) {
    const { data, error } = await db.rpc("reminder_accounts", {
      target_date: due,
      after_id: cursor,
    });
    if (error) throw error;
    for (const account of data) {
      cursor = account.user_id;
      try {
        const message = digest(account, today);
        if (!message) continue;
        await send(message, "subly/" + cursor + "/" + due);
        const result = await db
          .from("renewal_mail")
          .insert({ user_id: cursor, due });
        if (result.error && result.error.code !== "23505") throw result.error;
        sent++;
      } catch {
        failed++;
      }
    }
    if (data.length < 100) return { sent, failed };
  }
}
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const {
    CRON_SECRET,
    VITE_SUPABASE_URL,
    SUPABASE_SECRET_KEY,
    RESEND_API_KEY,
    REMINDER_FROM,
  } = process.env;
  if (
    req.method !== "GET" ||
    !CRON_SECRET ||
    req.headers.authorization !== "Bearer " + CRON_SECRET
  )
    return res.status(401).end();
  if (
    !VITE_SUPABASE_URL ||
    !SUPABASE_SECRET_KEY ||
    !RESEND_API_KEY ||
    !REMINDER_FROM
  )
    return res
      .status(503)
      .json({ error: "Missing mail or database configuration" });
  const db = createClient(VITE_SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  async function send(message, id) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + RESEND_API_KEY,
          "Content-Type": "application/json",
          "Idempotency-Key": id,
        },
        body: JSON.stringify({ ...message, from: REMINDER_FROM }),
        signal: AbortSignal.timeout(8000),
      });
      if (response.ok) return;
      if (response.status !== 429 && response.status < 500) break;
      await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
    }
    throw new Error("Delivery failed");
  }
  try {
    const outcome = await deliver(db, send, manilaDay(new Date()));
    return res.status(outcome.failed ? 502 : 200).json(outcome);
  } catch {
    return res.status(500).json({ error: "Reminder lookup failed" });
  }
}
