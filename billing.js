export const cycles = { Monthly: 1, Quarterly: 3, Yearly: 12, Weekly: 0 };
export const categories = [
  "Entertainment",
  "Music",
  "Productivity",
  "Cloud storage",
  "Design",
  "Education",
  "Health",
  "Utilities",
  "Other",
];
export function iso(d) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function date(s) {
  return new Date(s + "T12:00:00");
}
export function addDays(s, n) {
  let d = date(s);
  d.setDate(d.getDate() + n);
  return iso(d);
}
export function days(a, b) {
  return (Date.parse(b) - Date.parse(a)) / 86400000;
}
export function next({ start, cycle }, today) {
  if (start >= today) return start;
  if (cycle === "Weekly")
    return addDays(start, 7 * Math.ceil(days(start, today) / 7));
  const a = date(start),
    b = date(today),
    step = cycles[cycle];
  let offset =
    Math.floor(
      ((b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth()) /
        step,
    ) * step;
  function due(n) {
    const end = new Date(a.getFullYear(), a.getMonth() + n + 1, 0);
    end.setDate(Math.min(a.getDate(), end.getDate()));
    return iso(end);
  }
  return due(offset) < today ? due(offset + step) : due(offset);
}
export function formatMoney(currency) {
  const formatter = new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return (cents) => formatter.format(cents / 100);
}

export function monthly(s) {
  return s.paused
    ? 0
    : s.cents * (s.cycle === "Weekly" ? 52 / 12 : 1 / cycles[s.cycle]);
}
export function renewalsInMonth(items, today, month) {
  const first = month + "-01";
  const from = first > today ? first : today;
  const bills = [];
  for (const item of items) {
    if (item.paused) continue;
    for (
      let due = next(item, from);
      due.slice(0, 7) === month;
      due = next(item, addDays(due, 1))
    ) {
      bills.push({ ...item, due });
    }
  }
  return bills.sort((a, b) => a.due.localeCompare(b.due));
}
export function upcomingCharges(items, today) {
  const through = addDays(today, 6);
  const month = today.slice(0, 7);
  const current = renewalsInMonth(items, today, month);
  const following = through.slice(0, 7);
  const week =
    following === month
      ? current
      : current.concat(renewalsInMonth(items, today, following));
  const sum = (bills) => bills.reduce((total, bill) => total + bill.cents, 0);
  return {
    through,
    week: sum(week.filter((bill) => bill.due <= through)),
    month: sum(current),
  };
}

export function sample(today) {
  return [
    ["Netflix", 1599, 0, 1, "Standard"],
    ["Spotify", 1199, 1, 3, "Premium"],
    ["ChatGPT", 2000, 2, 6, "Plus"],
    ["Figma", 1500, 4, 9, "Professional"],
    ["YouTube", 1399, 0, 12, "Premium"],
    ["Dropbox", 11988, 3, 16, "Plus", "Yearly"],
    ["Notion", 1000, 2, 19, "Plus"],
    ["Adobe", 2299, 4, 23, "Photoshop"],
  ].map(([name, cents, c, offset, plan, cycle = "Monthly"], id) => ({
    id,
    name,
    cents,
    category: categories[c],
    start: addDays(today, offset),
    plan,
    cycle,
    paused: false,
  }));
}
