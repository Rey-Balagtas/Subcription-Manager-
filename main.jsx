import { Accounts, persist, logout } from "./Accounts.jsx";
import { RenewalNotice, ReminderSettings } from "./Reminders.jsx";
import React, { useState, useEffect, useRef, memo } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  CalendarDays,
  ChartNoAxesColumn,
  Settings,
  Plus,
  Search,
  SlidersHorizontal,
  Ellipsis,
  ChevronRight,
  ChevronLeft,
  X,
  Layers,
  ArrowUpDown,
  Wallet,
  ChevronDown,
  Trash2,
} from "lucide-react";
import {
  siSpotify,
  siNetflix,
  siOpenai,
  siFigma,
  siYoutube,
  siNotion,
  siDropbox,
  siAdobe,
} from "simple-icons";
import { backup, restore } from "./backup.js";
import {
  cycles,
  categories,
  date,
  iso,
  addDays,
  next,
  monthly,
  sample,
  days,
} from "./billing";
import Landscape from "./Landscape";
import "@fontsource-variable/inter";
import "./style.css";
const Art = memo(Landscape);
const logos = {
  netflix: [siNetflix, "#111", "#ed0b19"],
  spotify: [siSpotify, "#151515", "#1ed760"],
  chatgpt: [siOpenai, "#10a37f"],
  figma: [siFigma, "#17171a"],
  youtube: [siYoutube, "#fff", "red"],
  dropbox: [siDropbox, "#0865fc"],
  notion: [siNotion, "white", "black"],
  adobe: [siAdobe, "red"],
};
function Logo({ name }) {
  const key = name.toLowerCase().split(" ")[0];
  const [icon, background, color = "white"] = logos[key] || [null, "#566bd2"];
  return (
    <span className="logo" style={{ background, color }}>
      {key === "figma" ? (
        <svg viewBox="0 0 20 30">
          {["#f54", "#ff907c", "#a259ff", "#1cf", "#0c9"].map((c, i) => (
            <rect
              key={i}
              fill={c}
              x={(i % 2) * 10}
              y={Math.floor(i / 2) * 10}
              width="10"
              height="10"
              rx="5"
            />
          ))}
        </svg>
      ) : icon ? (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d={icon.path} />
        </svg>
      ) : (
        name[0].toUpperCase()
      )}
    </span>
  );
}
const short = (s) =>
  date(s).toLocaleDateString("en-US", { month: "short", day: "numeric" });
const full = (s) => short(s) + ", " + s.slice(0, 4);
const key = "subly.v1";
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved) {
      if (
        !saved.currencyChosen &&
        saved.currency === "USD" &&
        saved.items.length === 0
      ) {
        saved.currency = "PHP";
        localStorage.setItem(key, JSON.stringify(saved));
      }
      return saved;
    }
    return {
      demo: true,
      items: [],
      currency: "PHP",
      examples: sample(iso(new Date())),
    };
  } catch {
    return null;
  }
}
const tabs = {
  Overview: LayoutDashboard,
  Calendar: CalendarDays,
  Insights: ChartNoAxesColumn,
};
function Dialog({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <div className="row">
          <h2>{title}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  );
}
function App({ user, initial }) {
  const [saving, busy] = useState(false);
  const [data, set] = useState(initial ?? load),
    [page, go] = useState("Overview"),
    [today, tick] = useState(iso(new Date())),
    [modal, show] = useState(""),
    [edit, pick] = useState({}),
    [query, search] = useState(""),
    [category, filter] = useState(""),
    [status, limit] = useState(""),
    [sort, order] = useState("date"),
    [month, move] = useState(0),
    [error, warn] = useState("");
  useEffect(() => {
    const id = setInterval(() => tick(iso(new Date())), 30000);
    return () => clearInterval(id);
  }, []);
  if (!data)
    return (
      <main>Unable to read saved data. Check browser storage and reload.</main>
    );
  const { demo, currency } = data;
  const field = demo ? "examples" : "items";
  async function save(change) {
    if (saving) return;
    const updated = { ...data, ...change, currencyChosen: true };
    if (user) {
      busy(true);
      try {
        set(await persist(user, updated));
        close();
      } catch {
        warn(
          "Unable to save. Check your connection or reload if another device changed your list.",
        );
      } finally {
        busy(false);
      }
      return;
    }
    try {
      if (
        localStorage.getItem(key) !== null &&
        JSON.stringify(data) !== localStorage.getItem(key)
      ) {
        warn("Another tab changed your data. Reload before editing.");
        return;
      }
      localStorage.setItem(key, JSON.stringify(updated));
      set(updated);
      close();
    } catch {
      warn("Could not save. Check your browser storage and try again.");
    }
  }
  function close() {
    show("");
    warn("");
  }
  function reset() {
    search("");
    filter("");
    limit("");
    order("date");
  }
  function open(s) {
    pick(s);
    show("edit");
  }
  function changeMode() {
    reset();
    save({ demo: !demo });
  }
  const money = (cents) =>
    new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(cents / 100);
  const rows = data[field]
    .map((s) => ({ ...s, due: next(s, today) }))
    .sort((a, b) => a.due.localeCompare(b.due));
  const active = rows.filter((s) => !s.paused);
  const total = active.reduce((t, s) => t + monthly(s), 0);
  const visible = rows.filter(
    (s) =>
      (!category || category === s.category) &&
      (!status || s.paused === (status === "Paused")) &&
      (s.name + " " + s.plan)
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  if (sort === "latest") visible.reverse();
  if (sort === "price") visible.sort((a, b) => monthly(b) - monthly(a));
  if (sort === "name") visible.sort((a, b) => a.name.localeCompare(b.name));
  function submit(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const record = {
      ...f,
      id: edit.id ?? crypto.randomUUID(),
      name: f.name.trim(),
      plan: f.plan.trim(),
      cents: Math.round(Number(f.price) * 100),
      paused: f.status === "Paused",
    };
    delete record.price;
    delete record.status;
    if (!record.name) return warn("Enter a subscription name.");
    const target = edit.id == null ? "items" : field;
    const list = data[target].filter((s) => s.id !== edit.id);
    save({ demo: target === "examples", [target]: [...list, record] });
    reset();
    if (edit.id == null) go("Overview");
  }
  function upcoming(s, d = s.due) {
    const diff = days(today, d);
    return (
      <button className="renew" key={s.id + d} onClick={() => open(s)}>
        <Logo name={s.name} />
        <b>{s.name}</b>
        <span>{diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : short(d)}</span>
        <b>{money(s.cents)}</b>
      </button>
    );
  }
  const current = date(today);
  const first = new Date(current.getFullYear(), current.getMonth() + month, 1);
  const bills = [];
  for (const s of active) {
    for (
      let d = next(s, month === 0 ? today : iso(first));
      d.slice(0, 7) === iso(first).slice(0, 7);
      d = next(s, addDays(d, 1))
    )
      bills.push({ ...s, due: d });
  }
  bills.sort((a, b) => a.due.localeCompare(b.due));
  return (
    <>
      <header>
        <div className="wrap bar">
          <strong>
            <i />
            Subly
          </strong>
          <nav>
            {Object.entries(tabs).map(([label, Icon]) => (
              <button
                key={label}
                className={page === label ? "current" : ""}
                onClick={() => {
                  go(label);
                  move(0);
                }}
              >
                <Icon />
                {label}
              </button>
            ))}
          </nav>
          <button className="mode" onClick={() => show("mode")}>
            {demo ? "Sample data" : "My data"}
            <ChevronDown />
          </button>
          <button aria-label="Settings" onClick={() => show("settings")}>
            <Settings />
          </button>
        </div>
      </header>
      <main className="wrap">
        <div className="row title">
          <h1>{page}</h1>
          <button className="primary" onClick={() => open({})}>
            <Plus />
            Add subscription
          </button>
        </div>
        <RenewalNotice
          account={user?.id}
          data={data}
          today={today}
          open={open}
        />
        {page === "Overview" ? (
          <>
            <div className="summary">
              <section className="hero">
                <Art />
                <div className="heroText">
                  <div>
                    <Wallet />
                    Monthly spend
                  </div>
                  <strong>{money(total)}</strong>
                  <p>{money(total * 12)} per year</p>
                  <div className="count">
                    <Layers />
                    {active.length} active{" "}
                    {active.length === 1 ? "subscription" : "subscriptions"}
                  </div>
                </div>
              </section>
              <section className="up">
                <div className="row">
                  <h2>Upcoming renewals</h2>
                  <button
                    className="link"
                    onClick={() => {
                      go("Calendar");
                      move(0);
                    }}
                  >
                    View calendar
                    <ChevronRight />
                  </button>
                </div>
                {active.slice(0, 3).map((s) => upcoming(s))}
                {!active.length && <p>No upcoming renewals.</p>}
              </section>
            </div>
            <section className="list">
              <div className="toolbar">
                <h2>
                  Subscriptions <small>{visible.length}</small>
                </h2>
                <label className="search">
                  <Search />
                  <input
                    type="search"
                    placeholder="Search subscriptions"
                    aria-label="Search subscriptions"
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                </label>
                <button className="outline" onClick={() => show("filters")}>
                  <SlidersHorizontal />
                  Filters{status || category || sort !== "date" ? " •" : ""}
                </button>
              </div>
              <div className="grid heading">
                <span>Subscription</span>
                <span>Category</span>
                <span>Billing cycle</span>
                <button
                  onClick={() => order(sort === "date" ? "latest" : "date")}
                >
                  Next renewal <ArrowUpDown />
                </button>
                <span>Amount</span>
                <span>Status</span>
              </div>
              {visible.map((s) => (
                <button
                  key={s.id}
                  className="grid item"
                  onClick={() => open(s)}
                >
                  <div className="service">
                    <Logo name={s.name} />
                    <div>
                      <b>{s.name}</b>
                      <span>{s.plan}</span>
                      <span className="mobile">
                        {s.paused ? "Paused" : short(s.due)} · {s.cycle}
                      </span>
                    </div>
                  </div>
                  <span>{s.category}</span>
                  <span>{s.cycle}</span>
                  <span>{s.paused ? "—" : full(s.due)}</span>
                  <b>{money(s.cents)}</b>
                  <span className={s.paused ? "paused badge" : "badge"}>
                    {s.paused ? "Paused" : "Active"}
                  </span>
                  <Ellipsis />
                </button>
              ))}
              {!visible.length && (
                <div className="empty">
                  {rows.length ? (
                    <>
                      <p>No matching subscriptions.</p>
                      <button className="link" onClick={reset}>
                        Clear search and filters
                      </button>
                    </>
                  ) : (
                    <p>
                      Add your first subscription to start tracking spending.
                    </p>
                  )}
                </div>
              )}
            </section>
          </>
        ) : page === "Calendar" ? (
          <section className="panel">
            <div className="row">
              <button
                aria-label="Previous month"
                disabled={!month}
                onClick={() => move(month - 1)}
              >
                <ChevronLeft />
              </button>
              <h2>
                {first.toLocaleDateString("en-US", {
                  month: "long",
                  year: "numeric",
                })}
              </h2>
              <button aria-label="Next month" onClick={() => move(month + 1)}>
                <ChevronRight />
              </button>
            </div>
            <p>
              Scheduled payments ·{" "}
              {money(bills.reduce((t, s) => t + s.cents, 0))}
            </p>
            {bills.map((s) => upcoming(s))}
            {!bills.length && <p>No renewals scheduled.</p>}
          </section>
        ) : (
          <section className="panel">
            <h2>Monthly spending by category</h2>
            <p>{money(total)} per month</p>
            {categories
              .map((c) => [
                c,
                active
                  .filter((s) => s.category === c)
                  .reduce((t, s) => t + monthly(s), 0),
              ])
              .sort((a, b) => b[1] - a[1])
              .map(
                ([c, n]) =>
                  n > 0 && (
                    <div key={c}>
                      <div className="row">
                        {c}
                        <b>{money(n)}</b>
                      </div>
                      <progress max={total} value={n} />
                    </div>
                  ),
              )}
            <p>
              Estimates use 52 weekly, 12 monthly, 4 quarterly or 1 yearly
              payment per year. Paused plans are excluded.
            </p>
          </section>
        )}
      </main>
      {modal && (
        <Dialog
          close={close}
          title={
            {
              edit: edit.id == null ? "Add subscription" : "Edit subscription",
              delete: "Delete subscription?",
              mode: "Choose your data",
              settings: "Settings",
              filters: "Filters and sorting",
            }[modal]
          }
        >
          {modal === "edit" && (
            <form onSubmit={submit}>
              {demo && edit.id == null && (
                <p>Saving will open your personal list without sample data.</p>
              )}
              {demo && edit.id != null && (
                <p>
                  Editing sample data.{" "}
                  <button type="button" className="link" onClick={changeMode}>
                    Switch to my data
                  </button>
                </p>
              )}
              <label>
                Service name
                <input
                  required
                  maxLength="70"
                  name="name"
                  defaultValue={edit.name}
                  placeholder="Netflix"
                />
              </label>
              <label>
                Plan (optional)
                <input maxLength="60" name="plan" defaultValue={edit.plan} />
              </label>
              <div className="pair">
                <label>
                  Amount ({currency})
                  <input
                    required
                    name="price"
                    type="number"
                    step=".01"
                    min="0"
                    max="999999999"
                    defaultValue={edit.cents != null ? edit.cents / 100 : ""}
                  />
                </label>
                <label>
                  Billing cycle
                  <select name="cycle" defaultValue={edit.cycle}>
                    {Object.keys(cycles).map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                Billing date
                <input
                  type="date"
                  required
                  name="start"
                  min="1900-01-01"
                  max="9998-12-31"
                  defaultValue={edit.start || today}
                />
              </label>
              <small>
                Enter a past or upcoming charge date. Renewals repeat from this
                date.
              </small>
              <div className="pair">
                <label>
                  Category
                  <select
                    name="category"
                    defaultValue={edit.category || "Other"}
                  >
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Status
                  <select
                    name="status"
                    defaultValue={edit.paused ? "Paused" : "Active"}
                  >
                    <option>Active</option>
                    <option>Paused</option>
                  </select>
                </label>
              </div>
              <footer>
                {edit.id != null && (
                  <button
                    className="danger"
                    type="button"
                    onClick={() => show("delete")}
                  >
                    <Trash2 />
                    Delete
                  </button>
                )}
                <button className="primary">
                  {edit.id != null ? "Save changes" : "Add subscription"}
                </button>
              </footer>
            </form>
          )}
          {modal === "delete" && (
            <>
              <p>
                Remove {edit.name} from this tracker? This won’t cancel your
                service.
              </p>
              <footer>
                <button onClick={() => show("edit")}>Back</button>
                <button
                  className="danger"
                  onClick={() =>
                    save({
                      [field]: data[field].filter((s) => s.id !== edit.id),
                    })
                  }
                >
                  Delete
                </button>
              </footer>
            </>
          )}
          {modal === "mode" && (
            <>
              <p>
                {demo
                  ? "Try the tracker with examples or switch to your personal list."
                  : "Your personal list is separate from the examples. You can explore sample data separately."}
              </p>
              <button className="primary" onClick={changeMode}>
                {demo ? "Switch to my data" : "View sample data"}
              </button>
            </>
          )}
          {modal === "settings" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                save({
                  currency: e.target.currency.value,
                  ...(user
                    ? { emailEnabled: e.target.emailEnabled.checked }
                    : {}),
                });
              }}
            >
              {user && (
                <>
                  <div className="row identity">
                    <b>{user.email}</b>
                    <button type="button" className="link" onClick={logout}>
                      Sign out
                    </button>
                  </div>
                  <label className="emailToggle">
                    <input
                      type="checkbox"
                      name="emailEnabled"
                      defaultChecked={data.emailEnabled}
                    />
                    Email me 3 days before renewals
                  </label>
                  <small>
                    {import.meta.env.MAIL_CONFIGURED
                      ? "Checked daily around 9 AM Philippine time, even when Subly is closed."
                      : "Email delivery is not configured yet. Your preference will be saved. Use desktop alerts or the calendar download for now."}
                  </small>
                </>
              )}
              <ReminderSettings
                items={data.items}
                today={today}
                account={user?.id}
              />
              <label>
                Currency
                <select name="currency" defaultValue={currency}>
                  {Intl.supportedValuesOf("currency").map((c) => (
                    <option key={c} value={c}>
                      {c === "PHP" ? "PHP · Philippine peso (₱)" : c}
                    </option>
                  ))}
                </select>
              </label>
              <p>
                Changing the currency relabels all amounts without converting
                them.
              </p>
              <p>
                {user
                  ? "Your personal list is saved to your account. Reload to see changes from another device."
                  : "Data stays in this browser on this device. Clearing site data removes your records."}
              </p>
              <button
                type="button"
                className="outline"
                onClick={() => backup(data)}
              >
                Download personal backup
              </button>
              <label>
                Restore personal backup
                <input
                  type="file"
                  accept=".json"
                  onChange={async (e) => {
                    const file = e.target.files[0];
                    if (!file) return;
                    try {
                      const restored = restore(await file.text());
                      if (
                        window.confirm(
                          "Replace your personal list with " +
                            restored.items.length +
                            " saved subscriptions and restore the backup currency?",
                        )
                      ) {
                        save({ ...restored, demo: false });
                        reset();
                      }
                    } catch {
                      warn("Choose a valid Subly backup file.");
                    }
                    e.target.value = "";
                  }}
                />
              </label>
              <footer>
                <button className="primary">Save settings</button>
              </footer>
            </form>
          )}
          {modal === "filters" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.target);
                filter(f.get("category"));
                limit(f.get("status"));
                order(f.get("sort"));
                close();
              }}
            >
              <label>
                Category
                <select name="category" defaultValue={category}>
                  <option value="">All categories</option>
                  {categories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label>
                Status
                <select name="status" defaultValue={status}>
                  <option value="">All statuses</option>
                  <option>Active</option>
                  <option>Paused</option>
                </select>
              </label>
              <label>
                Sort by
                <select name="sort" defaultValue={sort}>
                  <option value="date">Next renewal</option>
                  <option value="latest">Latest renewal</option>
                  <option value="name">Service name</option>
                  <option value="price">Highest monthly cost</option>
                </select>
              </label>
              <footer>
                <button
                  type="button"
                  onClick={() => {
                    reset();
                    close();
                  }}
                >
                  Reset
                </button>
                <button className="primary">Apply filters</button>
              </footer>
            </form>
          )}
          {saving && <p role="status">Saving…</p>}
          {error && <p role="alert">{error}</p>}
        </Dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<Accounts App={App} />);
