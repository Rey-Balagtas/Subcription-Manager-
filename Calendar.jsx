import React, { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { date, iso, renewalsInMonth } from "./billing";
import { Logo, NoRenewals, RenewalRow, fullDate } from "./ui";

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function MonthGrid({ first, today, bills, selected, select }) {
  const year = first.getFullYear();
  const month = first.getMonth();
  const offset = first.getDay();
  const length = new Date(year, month + 1, 0).getDate();
  const cellCount = Math.ceil((offset + length) / 7) * 7;
  const byDate = new Map();
  for (const bill of bills) {
    if (!byDate.has(bill.due)) byDate.set(bill.due, []);
    byDate.get(bill.due).push(bill);
  }
  return (
    <div className="month-grid">
      {weekdays.map((day) => (
        <span key={day} className="weekday">
          {day}
        </span>
      ))}
      {Array.from({ length: cellCount }, (_, i) => {
        const day = i - offset + 1;
        const key = iso(new Date(year, month, day));
        if (day < 1 || day > length)
          return <div key={key} className="day outside" />;
        const upcoming = byDate.get(key);
        const number = (
          <time
            dateTime={key}
            aria-current={today === key ? "date" : undefined}
          >
            {day}
          </time>
        );
        if (!upcoming)
          return (
            <div key={key} className={key < today ? "day past" : "day"}>
              {number}
            </div>
          );
        return (
          <button
            key={key}
            className="day has-bills"
            aria-label={
              fullDate(key) +
              ", " +
              upcoming.length +
              (upcoming.length === 1 ? " renewal" : " renewals")
            }
            aria-pressed={selected === key}
            onClick={() => select(selected === key ? "" : key)}
          >
            {number}
            <span className="day-services">
              {upcoming.length > 99 ? (
                <span>{upcoming.length}</span>
              ) : (
                <>
                  <Logo name={upcoming[0].name} />
                  {upcoming.length === 2 && <Logo name={upcoming[1].name} />}
                  {upcoming.length > 2 && <span>+{upcoming.length - 1}</span>}
                </>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default function Calendar({ active, today, money, open }) {
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selection, select] = useState("");
  const summary = useRef(null);
  const first = date(month + "-01");
  const thisMonth = month === today.slice(0, 7);
  const name = first.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  const bills = renewalsInMonth(active, today, month);
  const selected = bills.some((bill) => bill.due === selection)
    ? selection
    : "";
  const visible = selected
    ? bills.filter((bill) => bill.due === selected)
    : bills;
  const total = money(visible.reduce((sum, bill) => sum + bill.cents, 0));
  const nextBill = active.find((item) => item.due.slice(0, 7) > month);
  useEffect(() => {
    if (selected && window.matchMedia("(max-width: 800px)").matches) {
      summary.current.scrollIntoView({ block: "nearest" });
    }
  }, [selected]);
  function change(value) {
    select("");
    setMonth(value);
  }
  function shift(offset) {
    change(
      iso(new Date(first.getFullYear(), first.getMonth() + offset, 1)).slice(
        0,
        7,
      ),
    );
  }
  return (
    <div className="calendar-layout">
      <section className="surface month-view" aria-label="Renewal calendar">
        <div className="row month-heading">
          <h2 aria-live="polite">{name}</h2>
          <div className="month-nav">
            {!thisMonth && (
              <button
                className="link"
                onClick={() => change(today.slice(0, 7))}
              >
                Today
              </button>
            )}
            <button
              className="icon-button outline"
              aria-label="Previous month"
              disabled={thisMonth}
              onClick={() => shift(-1)}
            >
              <ChevronLeft />
            </button>
            <button
              className="icon-button outline"
              aria-label="Next month"
              disabled={month === "9999-12"}
              onClick={() => shift(1)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
        <MonthGrid
          first={first}
          today={today}
          bills={bills}
          selected={selected}
          select={select}
        />
      </section>
      <section className="surface agenda" aria-label="Scheduled payments">
        <div aria-live="polite" ref={summary}>
          <div className="row">
            <h2>
              {selected
                ? fullDate(selected)
                : thisMonth
                  ? "Remaining this month"
                  : "Scheduled payments"}
            </h2>
            {selected && (
              <button className="link" onClick={() => select("")}>
                Show all <X />
              </button>
            )}
          </div>
          <div className="agenda-total">
            <strong style={{ "--digits": total.length }}>{total}</strong>
            <span>
              {visible.length} {visible.length === 1 ? "payment" : "payments"}
            </span>
          </div>
        </div>
        {visible.map((item) => (
          <RenewalRow
            key={item.id + item.due}
            item={item}
            money={money}
            open={open}
            today={today}
            inCalendar
          />
        ))}
        {!bills.length && (
          <NoRenewals>
            {nextBill ? (
              <button
                className="link"
                onClick={() => change(nextBill.due.slice(0, 7))}
              >
                Next payment on {fullDate(nextBill.due)} <ChevronRight />
              </button>
            ) : (
              <p>Active plans will appear on their renewal dates.</p>
            )}
          </NoRenewals>
        )}
      </section>
    </div>
  );
}
