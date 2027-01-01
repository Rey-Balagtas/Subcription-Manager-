import React, { useState } from "react";
import {
  CalendarClock,
  Check,
  ChevronRight,
  Cloud,
  Database,
  Download,
  FlaskConical,
  Info,
  Monitor,
  Trash2,
  Upload,
  UserRound,
} from "lucide-react";
import { logout } from "./Accounts";
import { ReminderSettings } from "./Reminders.jsx";
import { backup, restore } from "./backup";
import { categories, cycles, monthly, next } from "./billing";
import { Dialog, fullDate, Logo } from "./ui";

function FormStatus({ saving, error }) {
  if (saving) return <p role="status">Saving…</p>;
  if (error) return <p role="alert">{error}</p>;
  return null;
}

export function BudgetDialog({
  budget,
  currency,
  total,
  money,
  demo,
  save,
  saving,
  error,
  close,
}) {
  return (
    <Dialog title="Monthly budget" close={close} busy={saving}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          save(
            Math.round(event.currentTarget.elements.limit.valueAsNumber * 100),
          );
        }}
      >
        <fieldset disabled={saving}>
          <label>
            Monthly limit ({currency})
            <input
              data-focus
              name="limit"
              type="number"
              inputMode="decimal"
              required
              min="0.01"
              max="999999999"
              step="0.01"
              placeholder="0.00"
              defaultValue={budget ? budget / 100 : ""}
            />
          </label>
          <p className="hint">
            Your active plans average {money(total)} a month. Annual and
            quarterly costs are spread across months.
          </p>
          {demo && (
            <p className="hint">This limit applies only to sample data.</p>
          )}
          <footer>
            <FormStatus saving={saving} error={error} />
            {budget ? (
              <button
                type="button"
                className="danger push-left"
                onClick={() => save(null)}
              >
                Remove limit
              </button>
            ) : (
              <button type="button" className="outline" onClick={close}>
                Cancel
              </button>
            )}
            <button className="primary">Save budget</button>
          </footer>
        </fieldset>
      </form>
    </Dialog>
  );
}

export function SubscriptionEditor({
  item,
  today,
  currency,
  demo,
  money,
  save,
  changeMode,
  remove,
  close,
  saving,
  error,
  deleting,
}) {
  const editing = item.id != null;
  const [name, setName] = useState(item.name ?? "");
  const [price, setPrice] = useState(
    item.cents != null ? String(item.cents / 100) : "",
  );
  const [cycle, setCycle] = useState(item.cycle ?? "Monthly");
  const [start, setStart] = useState(item.start ?? today);
  const [paused, setPaused] = useState(item.paused ?? false);
  const cents = Math.round(Number(price) * 100);
  const due =
    start && start >= "1900-01-01" && start <= "9998-12-31"
      ? next({ cycle, start }, today)
      : "";
  function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    save({
      id: item.id ?? crypto.randomUUID(),
      name: name.trim(),
      plan: fields.get("plan").trim(),
      cents,
      cycle,
      start,
      paused,
      category: fields.get("category"),
    });
  }
  return (
    <Dialog
      title={editing ? "Edit subscription" : "Add subscription"}
      close={close}
      busy={saving}
      className="editor"
      suspended={deleting}
    >
      <form onSubmit={submit}>
        <fieldset disabled={saving}>
          {demo && (
            <div className="note">
              <Info />
              <span>
                {editing ? (
                  <>
                    You’re editing a sample.{" "}
                    <button type="button" className="link" onClick={changeMode}>
                      Switch to my data
                    </button>
                  </>
                ) : (
                  "This will be saved to My data, separate from the samples."
                )}
              </span>
            </div>
          )}
          <label>
            Service name
            <span className="service-input">
              {name.trim() && <Logo name={name} />}
              <input
                data-focus
                name="name"
                required
                pattern=".*\S.*"
                title="Enter a service name"
                maxLength={70}
                autoComplete="off"
                placeholder="Netflix"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </span>
          </label>
          <label>
            <span>
              Plan <span className="hint">(optional)</span>
            </span>
            <input
              name="plan"
              maxLength={60}
              defaultValue={item.plan}
              placeholder="Standard"
            />
          </label>
          <div className="pair">
            <label>
              Amount ({currency})
              <input
                required
                name="price"
                type="number"
                inputMode="decimal"
                step=".01"
                min="0"
                max="999999999"
                placeholder="0.00"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </label>
            <label>
              Billing cycle
              <select
                name="cycle"
                value={cycle}
                onChange={(e) => setCycle(e.target.value)}
              >
                {Object.keys(cycles).map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Billing date
            <input
              required
              type="date"
              name="start"
              min="1900-01-01"
              max="9998-12-31"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              aria-describedby="date-hint"
            />
          </label>
          <p className="hint" id="date-hint">
            Use a past or upcoming charge date. Renewals repeat from this date.
          </p>
          <div className="pair">
            <label>
              Category
              <select name="category" defaultValue={item.category || "Other"}>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              Status
              <select
                name="status"
                value={paused ? "Paused" : "Active"}
                onChange={(e) => setPaused(e.target.value === "Paused")}
              >
                <option>Active</option>
                <option>Paused</option>
              </select>
            </label>
          </div>
          <div className="estimate" aria-live="polite">
            <CalendarClock />
            {paused ? (
              <span>
                Paused plans won’t count toward spending or reminders.
              </span>
            ) : (
              <>
                <span>
                  Next renewal <b>{due ? fullDate(due) : "—"}</b>
                </span>
                <span>
                  Monthly estimate{" "}
                  <b>
                    {price && cents >= 0 && cents <= 99999999900
                      ? money(monthly({ cents, cycle }))
                      : "—"}
                  </b>
                </span>
              </>
            )}
          </div>
          <footer>
            <FormStatus saving={saving} error={error} />
            {editing && (
              <button
                className="danger push-left"
                type="button"
                onClick={() => remove(item)}
              >
                <Trash2 />
                Delete
              </button>
            )}
            <button type="button" className="outline" onClick={close}>
              Cancel
            </button>
            <button className="primary">
              {editing ? "Save changes" : "Add subscription"}
            </button>
          </footer>
        </fieldset>
      </form>
    </Dialog>
  );
}

export function DeleteDialog({ item, close, save, saving, error }) {
  return (
    <Dialog
      title="Delete subscription?"
      close={close}
      busy={saving}
      className="compact-dialog"
    >
      <p>
        Remove <b>{item.name}</b> from Subly? This won’t cancel your service.
      </p>
      <footer>
        <FormStatus saving={saving} error={error} />
        <button
          className="outline"
          disabled={saving}
          data-focus
          onClick={close}
        >
          Back
        </button>
        <button className="destructive" disabled={saving} onClick={save}>
          <Trash2 />
          Delete
        </button>
      </footer>
    </Dialog>
  );
}

export function DataDialog({ data, changeMode, close, saving, error }) {
  return (
    <Dialog
      title="Choose your data"
      close={close}
      busy={saving}
      className="compact-dialog"
    >
      <p>Your subscriptions and sample plans are kept separate.</p>
      {[
        {
          name: "My data",
          items: data.items,
          current: !data.demo,
          Icon: UserRound,
          action: "Switch to my data",
        },
        {
          name: "Sample data",
          items: data.examples,
          current: data.demo,
          Icon: FlaskConical,
          action: "View sample data",
        },
      ].map(({ name, items, current, Icon, action }) => (
        <button
          key={name}
          disabled={current || saving}
          onClick={changeMode}
          aria-label={current ? name + ", selected" : action}
          className={current ? "choice selected" : "choice"}
        >
          <Icon />
          <span>
            <b>{name}</b>
            <span>
              {items.length}{" "}
              {items.length === 1 ? "subscription" : "subscriptions"}
            </span>
          </span>
          {current ? <Check /> : <ChevronRight />}
        </button>
      ))}
      <FormStatus saving={saving} error={error} />
    </Dialog>
  );
}

const currencyNames = new Intl.DisplayNames("en", { type: "currency" });
export function SettingsDialog({
  data,
  user,
  today,
  update,
  restoreData,
  close,
  saving,
  error,
}) {
  return (
    <Dialog title="Settings" close={close} busy={saving} className="settings">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          update({
            currency: fields.get("currency"),
            ...(user ? { emailEnabled: fields.has("emailEnabled") } : {}),
          });
        }}
      >
        <fieldset disabled={saving}>
          {user && (
            <div className="row identity">
              <UserRound />
              <b>{user.email}</b>
              <button type="button" className="link" onClick={logout}>
                Sign out
              </button>
            </div>
          )}
          <label>
            Currency
            <select
              name="currency"
              defaultValue={data.currency}
              aria-describedby="currency-hint"
            >
              {Intl.supportedValuesOf("currency").map((c) => (
                <option key={c} value={c}>
                  {c} – {currencyNames.of(c)}
                </option>
              ))}
            </select>
          </label>
          <p className="hint" id="currency-hint">
            Changing currency relabels existing prices without converting them.
          </p>
          <section className="settings-group">
            <h3>Renewal reminders</h3>
            {user && (
              <>
                <label className="email-toggle">
                  <input
                    type="checkbox"
                    name="emailEnabled"
                    defaultChecked={data.emailEnabled}
                  />
                  Email me 3 days before renewals
                </label>
                <p className="hint">
                  {import.meta.env.MAIL_CONFIGURED
                    ? "Checked daily around 9 AM Philippine time, even when Subly is closed."
                    : "Email delivery isn’t set up yet. We’ll save your preference. Desktop and calendar reminders are available below."}
                </p>
              </>
            )}
            <ReminderSettings
              items={data.items}
              today={today}
              account={user?.id}
            />
          </section>
          <section className="settings-group">
            <h3>
              <Database />
              Personal data
            </h3>
            <p className="storage-hint">
              {user ? (
                <>
                  <Cloud />
                  Saved to your account. Reload to see changes from another
                  device.
                </>
              ) : (
                <>
                  <Monitor />
                  Saved in this browser only. Clearing site data removes your
                  subscriptions.
                </>
              )}
            </p>
            <div className="backup-actions">
              <button
                type="button"
                className="outline"
                onClick={() => backup(data)}
              >
                <Download />
                Download personal backup
              </button>
              <label className="outline restore">
                <Upload />
                Restore personal backup
                <input
                  type="file"
                  accept=".json"
                  onChange={async (event) => {
                    const input = event.currentTarget;
                    const file = input.files[0];
                    if (!file) return;
                    input.value = "";
                    let restored;
                    try {
                      restored = restore(await file.text());
                    } catch {
                      restoreData(null);
                      return;
                    }
                    if (
                      window.confirm(
                        "Replace your personal list with " +
                          restored.items.length +
                          " saved subscriptions and restore the backup currency and budget?",
                      )
                    ) {
                      restoreData(restored);
                    }
                  }}
                />
              </label>
            </div>
          </section>
          <footer>
            <FormStatus saving={saving} error={error} />
            <button className="outline" type="button" onClick={close}>
              Cancel
            </button>
            <button className="primary">Save settings</button>
          </footer>
        </fieldset>
      </form>
    </Dialog>
  );
}
