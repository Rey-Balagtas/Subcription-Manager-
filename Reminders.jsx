import React, { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { calendar, notify, reminders, timing } from "./reminders";
import { iso } from "./billing";

function permission() {
  return window.Notification?.permission || "unsupported";
}
export function RenewalNotice({ data, today, open, account }) {
  const preference = account ? "subly.notify." + account : "subly.notify";
  const [failed, error] = useState(false);
  useEffect(() => {
    if (!data) return;
    function check() {
      try {
        if (
          permission() !== "granted" ||
          localStorage.getItem(preference) !== "on"
        )
          return;
        const saved = account
          ? data
          : JSON.parse(localStorage.getItem("subly.v1"));
        if (!saved) return;
        notify(saved.items, iso(new Date()), localStorage, (s) => {
          const alert = new Notification(
            "Subly · " + s.name + " renews " + timing(s.remaining),
            { body: "Renewal date: " + s.due, tag: s.tag },
          );
          alert.onclick = () => window.focus();
          alert.onerror = () => error(true);
        });
      } catch {
        error(true);
      }
    }
    check();
    const id = setInterval(check, 60000);
    window.addEventListener("focus", check);
    window.addEventListener("subly-change", check);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", check);
      window.removeEventListener("subly-change", check);
    };
  }, [data, today, account]);
  const due = data.demo ? [] : reminders(data.items, today);
  return (
    <>
      {failed && (
        <p role="alert">
          Desktop reminders unavailable. Check notification permissions in your
          browser.
        </p>
      )}
      {due.length > 0 && (
        <aside className="reminders">
          <Bell />
          <div>
            {due.map((s) => (
              <button key={s.tag} onClick={() => open(s)}>
                {s.name} renews {timing(s.remaining)} · {s.due}
              </button>
            ))}
          </div>
        </aside>
      )}
    </>
  );
}
export function ReminderSettings({ items, today, account }) {
  const preference = account ? "subly.notify." + account : "subly.notify";
  const [access, setAccess] = useState(permission);
  const [enabled, setEnabled] = useState(
    () => localStorage.getItem(preference) === "on" && access === "granted",
  );
  const [message, status] = useState("");
  async function toggle() {
    try {
      const result = enabled ? access : await Notification.requestPermission();
      setAccess(result);
      if (result !== "granted") {
        status("Notifications are off.");
        return;
      }
      localStorage.setItem(preference, enabled ? "off" : "on");
      setEnabled(!enabled);
      status("");
      window.dispatchEvent(new Event("subly-change"));
    } catch {
      status("Could not change notification settings in this browser.");
    }
  }
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([calendar(items, today)], {
        type: "text/calendar;charset=utf-8",
      }),
    );
    a.download = "subly-renewals.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <div className="reminderSettings">
      <h3>Renewal reminders</h3>
      <p>
        Get notified 3 days before each active personal subscription renews.
        Keep Subly open for desktop alerts. Missed alerts appear when you
        return, through renewal day.
      </p>
      {access === "denied" ? (
        <p>Allow notifications in your browser’s site settings and reload.</p>
      ) : access === "unsupported" ? (
        <p>Desktop notifications are unavailable in this browser.</p>
      ) : (
        <button type="button" className="outline" onClick={toggle}>
          <Bell />
          {enabled ? "Turn off desktop alerts" : "Enable desktop alerts"}
        </button>
      )}
      {message && <p role="status">{message}</p>}
      {items.some((s) => !s.paused) && (
        <>
          <p>
            For alerts while Subly is closed, import the next 365 days of
            renewals into a calendar that supports reminders. Replace the
            calendar after changes.
          </p>
          <button type="button" className="outline" onClick={download}>
            Download calendar (.ics)
          </button>
        </>
      )}
    </div>
  );
}
