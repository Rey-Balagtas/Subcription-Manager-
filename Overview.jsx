import React, { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronRight,
  Ellipsis,
  Layers,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  SearchX,
  SlidersHorizontal,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { categories, monthly, sample, upcomingCharges } from "./billing";
import Landscape from "./Landscape";
import {
  Dialog,
  Logo,
  NoRenewals,
  RenewalRow,
  fullDate,
  shortDate,
} from "./ui";

const sorts = {
  date: "Next renewal",
  latest: "Latest renewal",
  name: "Service name (A–Z)",
  reverseName: "Service name (Z–A)",
  amount: "Highest payment",
  lowAmount: "Lowest payment",
  price: "Highest monthly cost",
};

export const defaultFilters = {
  query: "",
  category: "",
  status: "",
  sort: "date",
};

function Spend({ active, money, total, yearly, setYearly }) {
  const period = yearly ? "Yearly" : "Monthly";
  const amount = money(yearly ? total * 12 : total);
  return (
    <section className="hero">
      <Landscape />
      <div className="heroText">
        <label className="spend-period">
          <Wallet />
          {period} estimate
          <ChevronDown />
          <select
            aria-label="Spending period"
            value={period}
            onChange={(e) => setYearly(e.target.value === "Yearly")}
          >
            <option value="Monthly">Monthly estimate</option>
            <option value="Yearly">Yearly estimate</option>
          </select>
        </label>
        <strong
          aria-live="polite"
          style={{ "--digits": amount.length }}
          className={amount.length > 11 ? "long" : ""}
        >
          {amount}
        </strong>
        <p>
          {money(yearly ? total : total * 12)} per {yearly ? "month" : "year"}
        </p>
        <div className="count">
          <Layers />
          {active.length} active{" "}
          {active.length === 1 ? "subscription" : "subscriptions"}
        </div>
      </div>
    </section>
  );
}

function Outlook({ active, today, money, total, budget, editBudget }) {
  const charges = upcomingCharges(active, today);
  const average = Math.round(total);
  const left = budget - average;
  return (
    <section
      className="surface outlook"
      aria-label="Scheduled charges and budget"
    >
      <div>
        Next 7 days
        <strong>{money(charges.week)}</strong>
        <small>Today through {shortDate(charges.through)}</small>
      </div>
      <div>
        Due this month
        <strong>{money(charges.month)}</strong>
        <small>From today onward</small>
      </div>
      <div className={budget && left < 0 ? "over-limit" : ""}>
        <div className="row">
          Monthly budget
          <button className="link" aria-haspopup="dialog" onClick={editBudget}>
            {budget ? (
              <>
                <Pencil /> Edit budget
              </>
            ) : (
              <>
                <Plus /> Set budget
              </>
            )}
          </button>
        </div>
        {budget ? (
          <>
            <div className="budget-track" aria-hidden="true">
              <div
                style={{ width: Math.min(100, (average / budget) * 100) + "%" }}
              />
            </div>
            <small>
              <b>
                {left === 0
                  ? "At limit"
                  : money(Math.abs(left)) + (left < 0 ? " over" : " left")}
              </b>{" "}
              &middot; {money(average)} of {money(budget)}
            </small>
          </>
        ) : (
          <small>Set a limit for your average monthly cost.</small>
        )}
      </div>
    </section>
  );
}

function Starter({ today, open, demo, changeMode }) {
  return (
    <section className="surface empty starter">
      <div className="row">
        <div>
          <h2>Add your first subscription</h2>
          <p>
            Pick a service to fill in its name and category, or add your own.
          </p>
        </div>
        {!demo && (
          <button className="link" onClick={changeMode}>
            View sample data <ChevronRight />
          </button>
        )}
      </div>
      <div className="service-options">
        {sample(today).map(({ name, category }) => (
          <button key={name} onClick={() => open({ name, category })}>
            <Logo name={name} />
            {name}
            <Plus />
          </button>
        ))}
      </div>
    </section>
  );
}

function FilterDialog({ filters, apply, close }) {
  return (
    <Dialog title="Filters and sorting" close={close}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          apply({
            ...filters,
            ...Object.fromEntries(new FormData(event.currentTarget)),
          });
        }}
      >
        <label>
          Category
          <select name="category" defaultValue={filters.category} data-focus>
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select name="status" defaultValue={filters.status}>
            <option value="">All statuses</option>
            <option>Active</option>
            <option>Paused</option>
          </select>
        </label>
        <label>
          Sort by
          <select name="sort" defaultValue={filters.sort}>
            {Object.entries(sorts).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <footer>
          <button
            type="button"
            className="link push-left"
            onClick={() => apply(defaultFilters)}
          >
            Reset
          </button>
          <button className="primary">Apply filters</button>
        </footer>
      </form>
    </Dialog>
  );
}

function RowActions({ item, open, remove, toggle }) {
  const [placement, setPlacement] = useState("");
  const container = useRef(null);
  const trigger = useRef(null);
  useEffect(() => {
    if (!placement) return;
    function dismiss(event) {
      if (!container.current?.contains(event.target)) setPlacement("");
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [placement]);

  function act(action) {
    setPlacement("");
    trigger.current.focus({ preventScroll: true });
    action(item);
  }

  return (
    <div
      className="row-actions"
      ref={container}
      onKeyDown={(event) => {
        if (event.key === "Escape" && placement) {
          setPlacement("");
          trigger.current.focus();
        }
      }}
    >
      <button
        ref={trigger}
        className="icon-button"
        aria-label={"Actions for " + item.name}
        aria-expanded={!!placement}
        onClick={() => {
          const { bottom } = trigger.current.getBoundingClientRect();
          setPlacement(
            placement ? "" : innerHeight - bottom < 230 ? "above" : "below",
          );
        }}
      >
        <Ellipsis />
      </button>
      {placement && (
        <div
          className={"action-list " + placement}
          role="group"
          aria-label={item.name + " actions"}
        >
          <button onClick={() => act(open)}>
            <Pencil />
            Edit subscription
          </button>
          <button onClick={() => act(toggle)}>
            {item.paused ? (
              <>
                <Play />
                Resume tracking
              </>
            ) : (
              <>
                <Pause />
                Pause tracking
              </>
            )}
          </button>
          <button className="danger" onClick={() => act(remove)}>
            <Trash2 />
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

function SubscriptionList({
  rows,
  money,
  open,
  toggle,
  remove,
  filters,
  setFilters,
}) {
  const [filtering, setFiltering] = useState(false);
  const search = useRef(null);
  useEffect(() => {
    function shortcut(event) {
      if (
        event.key === "/" &&
        !event.ctrlKey &&
        !event.altKey &&
        !event.metaKey &&
        !document.querySelector("dialog[open]") &&
        !event.target.closest("input, select, textarea, [contenteditable]")
      ) {
        event.preventDefault();
        search.current.focus();
      }
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, []);

  const { query, status, category, sort } = filters;
  const needle = query.trim().toLowerCase();
  const visible = rows.filter(
    (item) =>
      (!category || category === item.category) &&
      (!status || item.paused === (status === "Paused")) &&
      (item.name + " " + item.plan).toLowerCase().includes(needle),
  );
  if (sort === "latest") visible.reverse();
  if (sort === "date" || sort === "latest")
    visible.sort((a, b) => Number(a.paused) - Number(b.paused));
  if (sort === "price") visible.sort((a, b) => monthly(b) - monthly(a));
  if (sort === "amount" || sort === "lowAmount")
    visible.sort((a, b) => (b.cents - a.cents) * (sort === "amount" ? 1 : -1));
  if (sort === "name" || sort === "reverseName")
    visible.sort(
      (a, b) => a.name.localeCompare(b.name) * (sort === "name" ? 1 : -1),
    );

  function heading(label, ascending, descending, first = ascending) {
    const Icon =
      sort === ascending
        ? ArrowUp
        : sort === descending
          ? ArrowDown
          : ArrowUpDown;
    const nextSort =
      sort === ascending ? descending : sort === descending ? ascending : first;
    return (
      <button
        className={sort === ascending || sort === descending ? "ordered" : ""}
        onClick={() => setFilters({ ...filters, sort: nextSort })}
        title={"Sort by " + sorts[nextSort]}
      >
        {label}
        <Icon />
      </button>
    );
  }
  return (
    <section className="surface list" aria-label="Subscriptions">
      <div className="toolbar">
        <h2>
          Subscriptions <small aria-live="polite">{visible.length}</small>
        </h2>
        <div className="segments" role="group" aria-label="Filter by status">
          {["", "Active", "Paused"].map((value) => (
            <button
              key={value}
              aria-pressed={status === value}
              onClick={() => setFilters({ ...filters, status: value })}
            >
              {value || "All"}
            </button>
          ))}
        </div>
        <div className="list-controls">
          <label className="search">
            <Search />
            <input
              ref={search}
              type="search"
              placeholder="Name or plan"
              aria-label="Search subscriptions"
              onFocus={(event) => {
                if (window.matchMedia("(max-width: 800px)").matches)
                  event.currentTarget
                    .closest(".list")
                    .scrollIntoView({ block: "start" });
              }}
              aria-keyshortcuts="/"
              value={query}
              onChange={(event) =>
                setFilters({ ...filters, query: event.target.value })
              }
            />
            {!query && <kbd aria-hidden="true">/</kbd>}
          </label>
          <button
            className="outline filter"
            aria-label="Filters"
            onClick={() => setFiltering(true)}
          >
            <SlidersHorizontal /> Filters
          </button>
        </div>
      </div>
      {(category || sort !== "date") && (
        <div className="applied">
          {category && (
            <button
              aria-label={"Remove category " + category}
              onClick={() => setFilters({ ...filters, category: "" })}
            >
              {category}
              <X />
            </button>
          )}
          {sort !== "date" && (
            <button
              aria-label="Reset sort"
              onClick={() => setFilters({ ...filters, sort: "date" })}
            >
              {sorts[sort]}
              <X />
            </button>
          )}
          <button className="link" onClick={() => setFilters(defaultFilters)}>
            Clear all
          </button>
        </div>
      )}
      <div className="grid heading">
        {heading("Subscription", "name", "reverseName")}
        <span className="category">Category</span>
        <span>Billing cycle</span>
        {heading("Next renewal", "date", "latest")}
        {heading("Amount", "lowAmount", "amount", "amount")}
        <span>Status</span>
      </div>
      <ul className="subscriptions">
        {visible.map((item) => {
          const amount = money(item.cents);
          return (
            <li key={item.id}>
              <button
                className={
                  amount.length > 11 ? "grid item wide-payment" : "grid item"
                }
                onClick={() => open(item)}
              >
                <span className="service">
                  <Logo name={item.name} />
                  <span className="details">
                    <b title={item.name}>{item.name}</b>
                    {item.plan && (
                      <span className="plan" title={item.plan}>
                        {item.plan}
                      </span>
                    )}
                    <span className="mobile">
                      {item.paused ? "Paused" : "Renews " + shortDate(item.due)}
                    </span>
                  </span>
                </span>
                <span className="category">{item.category}</span>
                <span className="cycle">{item.cycle}</span>
                <span className="due">
                  {item.paused ? (
                    "—"
                  ) : (
                    <time dateTime={item.due}>{fullDate(item.due)}</time>
                  )}
                </span>
                <span className="payment">
                  <b className="price">{amount}</b>
                  <span className="mobile">{item.cycle}</span>
                </span>
                <span className={item.paused ? "badge paused" : "badge"}>
                  {item.paused ? "Paused" : "Active"}
                </span>
              </button>
              <RowActions
                item={item}
                open={open}
                remove={remove}
                toggle={toggle}
              />
            </li>
          );
        })}
      </ul>
      {!visible.length && (
        <div className="empty no-matches">
          <SearchX />
          <h3>No matching subscriptions</h3>
          <button className="link" onClick={() => setFilters(defaultFilters)}>
            Clear search and filters
          </button>
        </div>
      )}
      {filtering && (
        <FilterDialog
          filters={filters}
          apply={(next) => {
            setFilters(next);
            setFiltering(false);
          }}
          close={() => setFiltering(false)}
        />
      )}
    </section>
  );
}

export default function Overview({
  active,
  total,
  today,
  money,
  open,
  calendar,
  demo,
  changeMode,
  yearly,
  setYearly,
  budget,
  editBudget,
  ...list
}) {
  return (
    <>
      <div className="summary">
        <Spend
          active={active}
          money={money}
          total={total}
          yearly={yearly}
          setYearly={setYearly}
        />
        <section className="surface upcoming">
          <div className="row">
            <h2>Upcoming renewals</h2>
            <button className="link" onClick={calendar}>
              View calendar
              <ChevronRight />
            </button>
          </div>
          {active.slice(0, 3).map((item) => (
            <RenewalRow
              key={item.id}
              item={item}
              today={today}
              money={money}
              open={open}
            />
          ))}
          {!active.length && (
            <NoRenewals>
              <p>Renewal dates for active plans will appear here.</p>
            </NoRenewals>
          )}
        </section>
      </div>
      <Outlook
        active={active}
        today={today}
        money={money}
        total={total}
        budget={budget}
        editBudget={editBudget}
      />
      {list.rows.length ? (
        <SubscriptionList {...list} money={money} open={open} />
      ) : (
        <Starter
          today={today}
          demo={demo}
          changeMode={changeMode}
          open={open}
        />
      )}
    </>
  );
}
