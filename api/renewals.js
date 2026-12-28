import nodemailer from "nodemailer";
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

        // Reserve the account/date before contacting Gmail. The primary key
        // handles concurrent invocations that read the same pending account.
        const reservation = { user_id: cursor, due };
        const { error: claimError } = await db
          .from("renewal_mail")
          .insert(reservation);
        if (claimError?.code === "23505") continue;
        if (claimError) throw claimError;
        try {
          await send(message);
        } catch (error) {
          const { error: releaseError } = await db
            .from("renewal_mail")
            .delete()
            .match(reservation);
          if (releaseError)
            console.error("Could not release failed mail reservation");
          throw error;
        }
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
    GMAIL_APP_PASSWORD,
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
    !GMAIL_APP_PASSWORD ||
    !REMINDER_FROM
  )
    return res
      .status(503)
      .json({ error: "Missing mail or database configuration" });
  const db = createClient(VITE_SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const transport = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user: REMINDER_FROM, pass: GMAIL_APP_PASSWORD.replace(/\s/g, "") },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  async function send(message) {
    const result = await transport.sendMail({
      ...message,
      from: { name: "Subly", address: REMINDER_FROM },
    });
    if (!result.accepted.length)
      throw new Error("Gmail did not accept the recipient");
  }
  try {
    const outcome = await deliver(db, send, manilaDay(new Date()));
    return res.status(outcome.failed ? 502 : 200).json(outcome);
  } catch {
    return res.status(500).json({ error: "Reminder lookup failed" });
  }
}
