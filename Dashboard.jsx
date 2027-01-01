import React, { useEffect, useState } from "react";
import {
  LayoutDashboard,
  CalendarDays,
  ChartPie,
  Settings,
  Plus,
  ChevronDown,
  CircleCheck,
  FlaskConical,
  UserRound,
  X,
} from "lucide-react";
import { persist } from "./Accounts";
import { RenewalNotice } from "./Reminders.jsx";
import Overview, { defaultFilters } from "./Overview";
import Calendar from "./Calendar";
import Insights from "./Insights";
import {
  BudgetDialog,
  DataDialog,
  DeleteDialog,
  SettingsDialog,
  SubscriptionEditor,
} from "./Dialogs";
import { Brand, formatMoney, ThemeToggle } from "./ui";
import { iso, next, monthly, sample } from "./billing";
import "./views.css";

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
  Insights: ChartPie,
};

function Header({ page, navigate, demo, show }) {
  return (
    <header>
      <div className="wrap bar">
        <Brand />
        <nav aria-label="Main">
          {Object.entries(tabs).map(([label, Icon]) => (
            <button
              key={label}
              aria-current={page === label ? "page" : undefined}
              onClick={() => navigate(label)}
            >
              <Icon />
              {label}
            </button>
          ))}
        </nav>
        <div className="bar-actions">
          <button
            className="mode"
            onClick={() => show("mode")}
            aria-haspopup="dialog"
          >
            {demo ? (
              <>
                <FlaskConical />
                Sample data
              </>
            ) : (
              <>
                <UserRound />
                My data
              </>
            )}
            <ChevronDown />
          </button>
          <ThemeToggle />
          <button
            className="icon-button"
            aria-label="Settings"
            title="Settings"
            aria-haspopup="dialog"
            onClick={() => show("settings")}
          >
            <Settings />
          </button>
        </div>
      </div>
    </header>
  );
}

export default function Dashboard({ user, initial }) {
  const [data, setData] = useState(initial ?? load);
  const [page, setPage] = useState("Overview");
  const [today, setToday] = useState(iso(new Date()));
  const [modal, show] = useState("");
  const [edit, pick] = useState({});
  const [deleting, setDeleting] = useState(null);
  const [filters, setFilters] = useState(defaultFilters);
  const [yearly, setYearly] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, warn] = useState("");
  const [notice, announce] = useState("");

  useEffect(() => {
    const id = setInterval(() => setToday(iso(new Date())), 30000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => announce(""), 2800);
    return () => clearTimeout(timeout);
  }, [notice]);

  if (!data)
    return (
      <main className="account-status">
        Unable to read saved data. Check browser storage and reload.
      </main>
    );
  const { demo, currency } = data;
  const field = demo ? "examples" : "items";
  const budgetField = demo ? "sampleBudgetCents" : "budgetCents";
  const budget = data[budgetField];
  const money = formatMoney(currency);
  const rows = data[field]
    .map((item) => ({ ...item, due: next(item, today) }))
    .sort((a, b) => a.due.localeCompare(b.due));
  const active = rows.filter((item) => !item.paused);
  const total = active.reduce((sum, item) => sum + monthly(item), 0);

  function navigate(view, keepNotice = false) {
    if (!keepNotice) announce("");
    setPage(view);
    window.scrollTo(0, 0);
  }
  function close() {
    show("");
    warn("");
    setDeleting(null);
  }
  function open(item) {
    announce("");
    pick(item);
    show("edit");
    warn("");
  }

  async function save(change, message) {
    if (saving) return false;
    const updated = { ...data, ...change, currencyChosen: true };
    warn("");
    setSaving(true);
    try {
      if (user) {
        setData(await persist(user, updated));
      } else {
        const current = localStorage.getItem(key);
        if (current !== null && JSON.stringify(data) !== current) {
          warn("Another tab changed your data. Reload before editing.");
          return false;
        }
        localStorage.setItem(key, JSON.stringify(updated));
        setData(updated);
      }
      close();
      announce(message);
      return true;
    } catch {
      warn(
        user
          ? "Unable to save. Check your connection or reload if another device changed your list."
          : "Could not save. Check your browser storage and try again.",
      );
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function changeMode() {
    if (
      await save(
        { demo: !demo },
        demo ? "Switched to My data" : "Viewing sample data",
      )
    ) {
      setFilters(defaultFilters);
    }
  }

  async function saveSubscription(record) {
    const adding = edit.id == null;
    const target = adding ? "items" : field;
    const list = data[target].filter((item) => item.id !== edit.id);
    const success = await save(
      { demo: target === "examples", [target]: [...list, record] },
      adding ? "Subscription added to My data" : "Changes saved",
    );
    if (success && adding) {
      setFilters(defaultFilters);
      navigate("Overview", true);
    }
  }

  function toggle(item) {
    save(
      {
        [field]: data[field].map((entry) =>
          entry.id === item.id ? { ...entry, paused: !item.paused } : entry,
        ),
      },
      (item.paused ? "Resumed tracking " : "Paused tracking ") + item.name,
    );
  }

  async function restoreData(restored) {
    if (!restored) return warn("Choose a valid Subly backup file.");
    if (await save({ ...restored, demo: false }, "Personal backup restored")) {
      setFilters(defaultFilters);
      navigate("Overview", true);
    }
  }

  const dialogProps = { close, saving, error: deleting ? "" : error };
  return (
    <>
      <div inert={saving}>
        <Header
          page={page}
          demo={demo}
          show={(value) => {
            warn("");
            show(value);
          }}
          navigate={navigate}
        />
        <main className="wrap dashboard" aria-busy={saving}>
          <div className="row title">
            <h1>{page}</h1>
            <button
              className="primary add"
              onClick={() => open({})}
              aria-haspopup="dialog"
            >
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
            <Overview
              budget={budget}
              editBudget={() => {
                warn("");
                show("budget");
              }}
              rows={rows}
              active={active}
              today={today}
              money={money}
              total={total}
              open={open}
              yearly={yearly}
              setYearly={setYearly}
              filters={filters}
              setFilters={setFilters}
              remove={setDeleting}
              toggle={toggle}
              demo={demo}
              changeMode={changeMode}
              calendar={() => navigate("Calendar")}
            />
          ) : page === "Calendar" ? (
            <Calendar
              key={today}
              active={active}
              today={today}
              money={money}
              open={open}
            />
          ) : (
            <Insights
              active={active}
              total={total}
              money={money}
              open={open}
              yearly={yearly}
              setYearly={setYearly}
            />
          )}
        </main>
      </div>
      {modal === "budget" && (
        <BudgetDialog
          {...dialogProps}
          budget={budget}
          currency={currency}
          total={total}
          money={money}
          demo={demo}
          save={(value) =>
            save(
              { [budgetField]: value },
              value ? "Budget saved" : "Budget removed",
            )
          }
        />
      )}
      {modal === "edit" && (
        <SubscriptionEditor
          {...dialogProps}
          item={edit}
          demo={demo}
          currency={currency}
          money={money}
          today={today}
          changeMode={changeMode}
          save={saveSubscription}
          remove={setDeleting}
          deleting={!!deleting}
        />
      )}
      {modal === "mode" && (
        <DataDialog {...dialogProps} data={data} changeMode={changeMode} />
      )}
      {modal === "settings" && (
        <SettingsDialog
          {...dialogProps}
          data={data}
          user={user}
          today={today}
          update={(change) => save(change, "Settings saved")}
          restoreData={restoreData}
        />
      )}
      {deleting && (
        <DeleteDialog
          item={deleting}
          saving={saving}
          error={error}
          close={() => {
            warn("");
            setDeleting(null);
          }}
          save={() =>
            save(
              {
                [field]: data[field].filter((item) => item.id !== deleting.id),
              },
              "Subscription deleted",
            )
          }
        />
      )}
      {!modal && !deleting && (notice || error || saving) && (
        <div className="toast" role={error ? "alert" : "status"}>
          {!error && !saving && <CircleCheck />}
          {error || (saving ? "Saving…" : notice)}
          {!saving && (
            <button
              className="icon-button"
              aria-label="Dismiss"
              onClick={() => {
                announce("");
                warn("");
              }}
            >
              <X />
            </button>
          )}
        </div>
      )}
    </>
  );
}
