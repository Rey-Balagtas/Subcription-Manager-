import { cycles, categories, iso, date } from "./billing.js";
export function backup({ currency, items, budgetCents = null }) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob(
      [JSON.stringify({ version: 1, currency, items, budgetCents }, null, 2)],
      {
        type: "application/json",
      },
    ),
  );
  link.download = "subly-" + iso(new Date()) + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
export function restore(text) {
  const { version, currency, items, budgetCents = null } = JSON.parse(text);
  if (
    version !== 1 ||
    !Intl.supportedValuesOf("currency").includes(currency) ||
    !Array.isArray(items) ||
    (budgetCents !== null &&
      (!Number.isSafeInteger(budgetCents) ||
        budgetCents < 1 ||
        budgetCents > 99999999900))
  )
    throw Error("Invalid backup");
  return {
    currency,
    budgetCents,
    items: items.map(
      ({ name, plan, cycle, start, cents, category, paused }) => {
        if (
          typeof name !== "string" ||
          !name.trim() ||
          name.length > 70 ||
          typeof plan !== "string" ||
          plan.length > 60 ||
          typeof cycle !== "string" ||
          !Object.hasOwn(cycles, cycle) ||
          !categories.includes(category) ||
          typeof paused !== "boolean" ||
          !Number.isSafeInteger(cents) ||
          cents < 0 ||
          cents > 99999999900 ||
          typeof start !== "string" ||
          start < "1900-01-01" ||
          start > "9998-12-31" ||
          iso(date(start)) !== start
        )
          throw Error("Invalid subscription");
        return {
          id: crypto.randomUUID(),
          name,
          plan,
          cycle,
          start,
          cents,
          category,
          paused,
        };
      },
    ),
  };
}
