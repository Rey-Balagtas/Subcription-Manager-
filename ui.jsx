import React, { useLayoutEffect, useRef, useState, useEffect } from "react";
import { X, CalendarDays, Clock3, Moon, Sun } from "lucide-react";
import {
  siSpotify,
  siNetflix,
  siOpenai,
  siYoutube,
  siNotion,
  siDropbox,
  siAdobe,
  siApple,
  siGithub,
  siIcloud,
  siDiscord,
  siCanva,
  siPrimevideo,
  siCrunchyroll,
  siTwitch,
  siPatreon,
  siSlack,
  siZoom,
  siGoogle,
} from "simple-icons";
import { date, days } from "./billing";

export function ThemeToggle() {
  const root = document.documentElement;
  const [dark, setDark] = useState(root.dataset.theme === "dark");
  function apply(value) {
    root.dataset.theme = value;
    setDark(value === "dark");
  }
  useEffect(() => {
    const system = matchMedia("(prefers-color-scheme: dark)");
    function sync() {
      let preference;
      try {
        preference = localStorage.getItem("subly.theme");
      } catch {
        return;
      }
      apply(
        preference === "dark" || preference === "light"
          ? preference
          : system.matches
            ? "dark"
            : "light",
      );
    }
    system.addEventListener("change", sync);
    window.addEventListener("storage", sync);
    return () => {
      system.removeEventListener("change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return (
    <button
      type="button"
      className="icon-button"
      aria-label="Dark mode"
      aria-pressed={dark}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={() => {
        const next = dark ? "light" : "dark";
        apply(next);
        try {
          localStorage.setItem("subly.theme", next);
        } catch {
          // The theme still works for this page when storage is unavailable.
        }
      }}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );
}

export function Brand() {
  return (
    <span className="brand">
      <img src="/subly.svg" alt="" width="38" height="38" />
      Subly
    </span>
  );
}

const logos = {
  netflix: [siNetflix, "#101014", "#f11926"],
  spotify: [siSpotify, "#101414", "#1ed760"],
  chatgpt: [siOpenai, "#10a37f"],
  openai: [siOpenai, "#18191c"],
  figma: [null, "#19191c"],
  youtube: [siYoutube, "#fff", "#f00"],
  dropbox: [siDropbox, "#0865fc"],
  notion: [siNotion, "#fff", "#111"],
  adobe: [siAdobe, "#ef1818"],
  apple: [siApple, "#151619"],
  github: [siGithub, "#1f2328"],
  icloud: [siIcloud, "#208cf9"],
  discord: [siDiscord, "#5865f2"],
  canva: [siCanva, "#00889f"],
  prime: [siPrimevideo, "#096da9"],
  crunchyroll: [siCrunchyroll, "#f47521"],
  twitch: [siTwitch, "#9146ff"],
  patreon: [siPatreon, "#151515"],
  slack: [siSlack, "#4a154b"],
  zoom: [siZoom, "#2270ee"],
  google: [siGoogle, "#356be7"],
};
const fallbackColors = ["#435aca", "#287b7e", "#9a4e8a", "#a85039", "#6651b9"];

export function Logo({ name }) {
  const key = name.trim().toLowerCase().split(/\s+/)[0];
  const [icon, background, color = "white"] = Object.hasOwn(logos, key)
    ? logos[key]
    : [null, fallbackColors[key.charCodeAt(0) % fallbackColors.length]];
  return (
    <span className="logo" aria-hidden="true" style={{ background, color }}>
      {key === "figma" ? (
        <svg viewBox="0 0 20 30">
          <path fill="#f24e1e" d="M5 0h5v10H5a5 5 0 0 1 0-10Z" />
          <path fill="#ff7262" d="M10 0h5a5 5 0 0 1 0 10h-5Z" />
          <path fill="#a259ff" d="M5 10h5v10H5a5 5 0 0 1 0-10Z" />
          <circle fill="#1abcfe" cx="15" cy="15" r="5" />
          <path fill="#0acf83" d="M5 20h5v5a5 5 0 1 1-5-5Z" />
        </svg>
      ) : icon ? (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d={icon.path} />
        </svg>
      ) : (
        Array.from(key)[0]?.toUpperCase()
      )}
    </span>
  );
}

const monthDay = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});
const weekday = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
});
export const shortDate = (day) => monthDay.format(date(day));
export const fullDate = (day) => shortDate(day) + ", " + day.slice(0, 4);
export function formatMoney(currency) {
  const formatter = new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return (cents) => formatter.format(cents / 100);
}

export function RenewalRow({ item, today, money, open, inCalendar = false }) {
  const diff = days(today, item.due);
  const when =
    diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : "In " + diff + " days";
  const showYear =
    !inCalendar && today.slice(0, 4) !== item.due.slice(0, 4) && diff > 31;
  const day = showYear ? fullDate(item.due) : weekday.format(date(item.due));
  const contents = (
    <>
      <Logo name={item.name} />
      <span className="renew-detail">
        <b title={item.name}>{item.name}</b>
        <time dateTime={item.due}>{day}</time>
      </span>
      <span className={diff <= 3 ? "when soon" : "when"}>
        {diff <= 3 && <Clock3 />}
        {when}
      </span>
      <b className="price">{money(item.cents)}</b>
    </>
  );
  return open ? (
    <button className="renew" onClick={() => open(item)}>
      {contents}
    </button>
  ) : (
    <div className="renew">{contents}</div>
  );
}

export function NoRenewals({ children }) {
  return (
    <div className="no-renewals">
      <CalendarDays />
      <b>No upcoming renewals</b>
      {children}
    </div>
  );
}

export function Dialog({
  title,
  close,
  children,
  busy = false,
  className = "",
  suspended = false,
}) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (suspended) return;
    const dialog = ref.current;
    dialog.showModal();
    dialog.querySelector("[data-focus]")?.focus();
    return () => dialog.close();
  }, [suspended]);
  return (
    <dialog
      aria-label={title}
      className={className}
      ref={ref}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) close();
      }}
      onClick={(event) => {
        if (!busy && event.target === ref.current) close();
      }}
    >
      <div className="dialog-body">
        <div className="row dialog-heading">
          <h2>{title}</h2>
          <button
            className="icon-button"
            aria-label="Close"
            disabled={busy}
            onClick={close}
          >
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
