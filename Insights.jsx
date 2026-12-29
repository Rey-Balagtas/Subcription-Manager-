import React from "react";
import { ChevronDown, ChevronRight, Info } from "lucide-react";
import { categories, monthly } from "./billing";
import { Logo } from "./ui";

const colors = {
  Entertainment: "#ec7b50",
  Music: "#289583",
  Productivity: "#7f63dc",
  "Cloud storage": "#43a6d1",
  Design: "#365ede",
  Education: "#da5795",
  Health: "#b49933",
  Utilities: "#647694",
  Other: "#9c7d71",
};

function SpendingChart({ groups, total, money, yearly }) {
  const amount = money(total);
  let angle = 0;
  const stops = groups
    .filter((group) => group.amount > 0)
    .map(({ category, amount }) => {
      const start = angle;
      angle += (amount / total) * 360;
      const gap = groups.length > 1 ? Math.min(1.2, (angle - start) / 4) : 0;
      return `${colors[category]} ${start}deg ${angle - gap}deg, var(--surface) ${angle - gap}deg ${angle}deg`;
    });
  return (
    <div
      className="donut"
      style={{
        background: total
          ? "conic-gradient(" + stops.join(", ") + ")"
          : "var(--line)",
      }}
    >
      <div>
        <strong style={{ "--digits": amount.length }}>{amount}</strong>
        <span>per {yearly ? "year" : "month"}</span>
      </div>
    </div>
  );
}

export default function Insights({
  active,
  money,
  open,
  total,
  yearly,
  setYearly,
}) {
  const factor = yearly ? 12 : 1;
  const groups = categories
    .map((category) => {
      const items = active
        .filter((item) => item.category === category)
        .sort((a, b) => monthly(b) - monthly(a));
      const amount = items.reduce((sum, item) => sum + monthly(item), 0);
      return { category, items, amount };
    })
    .filter((group) => group.items.length)
    .sort((a, b) => b.amount - a.amount);

  return (
    <section className="surface insights">
      <div className="row insights-heading">
        <h2>Spending by category</h2>
        <div role="group" aria-label="Spending period" className="segments">
          <button aria-pressed={!yearly} onClick={() => setYearly(false)}>
            Monthly
          </button>
          <button aria-pressed={yearly} onClick={() => setYearly(true)}>
            Yearly
          </button>
        </div>
      </div>
      <div className="breakdown">
        <div className="chart" aria-live="polite">
          <SpendingChart
            groups={groups}
            total={total}
            money={(value) => money(value * factor)}
            yearly={yearly}
          />
          <p>
            {active.length} active{" "}
            {active.length === 1 ? "subscription" : "subscriptions"}
          </p>
        </div>
        <div>
          {groups.map(({ category, items, amount }) => (
            <details key={category} className="category-group">
              <summary
                className={
                  money(amount * factor).length > 11 ? "large-total" : ""
                }
              >
                <span
                  className="swatch"
                  style={{ background: colors[category] }}
                />
                <span>{category}</span>
                <span className="share">
                  {total ? Math.round((amount / total) * 100) : 0}%
                </span>
                <b className="price">{money(amount * factor)}</b>
                <ChevronDown />
              </summary>
              {items.map((item) => (
                <button key={item.id} onClick={() => open(item)}>
                  <Logo name={item.name} />
                  <span title={item.name}>{item.name}</span>
                  <b className="price">{money(monthly(item) * factor)}</b>
                  <ChevronRight />
                </button>
              ))}
            </details>
          ))}
          {!groups.length && (
            <div className="empty">
              <h3>No active subscriptions</h3>
              <p>
                Add a subscription or resume tracking a paused plan to see your
                spending here.
              </p>
            </div>
          )}
        </div>
      </div>
      <p className="estimate-note">
        <Info />
        Estimates assume 52 weekly, 12 monthly, 4 quarterly or 1 yearly payment
        per year. Paused plans are excluded.
      </p>
    </section>
  );
}
