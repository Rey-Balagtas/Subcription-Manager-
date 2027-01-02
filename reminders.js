import { addDays, next, days } from "./billing.js";

export function reminders(items, today) {
  return items
    .filter((s) => !s.paused)
    .map((s) => {
      const due = next(s, today);
      return { ...s, due, remaining: days(today, due), tag: s.id + ":" + due };
    })
    .filter((s) => s.remaining <= 3)
    .sort((a, b) => a.remaining - b.remaining);
}
export function timing(n) {
  return ["today", "tomorrow", "in 2 days", "in 3 days"][n];
}
export function notify(items, today, storage, send, account) {
  const key = account ? "subly.sent." + account : "subly.sent";
  const sent = new Set(JSON.parse(storage.getItem(key) || "[]"));
  const pending = reminders(items, today);
  const current = pending.filter((s) => sent.has(s.tag)).map((s) => s.tag);
  for (const s of pending) {
    if (sent.has(s.tag)) continue;
    send(s);
    current.push(s.tag);
    storage.setItem(key, JSON.stringify(current));
  }
}
function escapeText(s) {
  return s
    .replaceAll("\\", "\\\\")
    .replace(/\r\n?|\n/g, "\\n")
    .replace(/[,;]/g, "\\$&");
}
function fold(line) {
  let length = 0,
    result = "";
  for (const char of line) {
    const size = new TextEncoder().encode(char).length;
    if (length + size > 75) {
      result += "\r\n ";
      length = 1;
    }
    result += char;
    length += size;
  }
  return result;
}
export function calendar(items, today) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Subly//Renewals//EN",
  ];
  const stamp =
    new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  for (const item of items.filter((s) => !s.paused)) {
    const end = addDays(today, 365);
    for (
      let due = next(item, today);
      due <= end;
      due = next(item, addDays(due, 1))
    ) {
      const summary = escapeText(item.name + " renews");
      lines.push(
        "BEGIN:VEVENT",
        "UID:" + item.id + "-" + due + "@subly.local",
        "DTSTAMP:" + stamp,
        "DTSTART:" + due.replaceAll("-", "") + "T090000",
        "DURATION:PT15M",
        "TRANSP:TRANSPARENT",
        "SUMMARY:" + summary,
        "BEGIN:VALARM",
        "TRIGGER:-P3D",
        "ACTION:DISPLAY",
        "DESCRIPTION:" + summary + " in 3 days",
        "END:VALARM",
        "END:VEVENT",
      );
    }
  }
  return [...lines, "END:VCALENDAR", ""].map(fold).join("\r\n");
}
