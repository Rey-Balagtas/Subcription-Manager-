import { backup } from "./backup.js";
import React, { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Mail, MailCheck } from "lucide-react";
import { createClient } from "@supabase/supabase-js";
import { formatMoney, iso, sample } from "./billing.js";
import Landscape from "./Landscape";
import { Brand, RenewalRow, ThemeToggle } from "./ui";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const client =
  url && key
    ? createClient(url, key, {
        auth: {
          flowType: "pkce",
          experimental: { appendPkceFlowIdToRedirects: true },
        },
      })
    : null;
export async function persist(user, data) {
  const row = {
    user_id: user.id,
    items: data.items,
    budget_cents: data.budgetCents ?? null,
    currency: data.currency,
    email_enabled: data.emailEnabled,
    revision: crypto.randomUUID(),
  };
  const db = client.from("trackers");
  const query = data.revision
    ? db.update(row).eq("user_id", user.id).eq("revision", data.revision)
    : db.insert(row);
  const { data: saved, error } = await query.select("revision").maybeSingle();
  if (error || !saved) throw new Error("Save failed");
  return { ...data, revision: saved.revision };
}
export async function logout() {
  const { error } = await client.auth.signOut({ scope: "local" });
  if (error)
    window.alert("Sign out failed. Check your connection and try again.");
}
function SignInArt() {
  const today = iso(new Date());
  const examples = sample(today).slice(0, 3);
  const money = formatMoney("PHP");
  return (
    <div className="sign-in-art" aria-hidden="true">
      <Landscape tall />
      <div className="preview">
        <div className="row">
          <h2>Upcoming renewals</h2>
          <span>Sample data</span>
        </div>
        {examples.map((item) => (
          <RenewalRow
            key={item.id}
            item={{ ...item, due: item.start }}
            today={today}
            money={money}
          />
        ))}
      </div>
    </div>
  );
}
function hasLocalData() {
  try {
    return Boolean(JSON.parse(localStorage.getItem("subly.v1"))?.items?.length);
  } catch {
    return false;
  }
}
function clearFailedCallback() {
  // Supabase removes the code after a successful exchange. A leftover code
  // also covers links opened in a browser without the original verifier.
  const current = new URL(location.href);
  const fragment = new URLSearchParams(current.hash.slice(1));
  const fields = [
    "code",
    "error",
    "error_code",
    "error_description",
    "access_token",
    "refresh_token",
  ];
  if (
    !fields.some(
      (field) => current.searchParams.has(field) || fragment.has(field),
    )
  )
    return false;
  for (const field of [
    ...fields,
    "sb_flow_id",
    "expires_in",
    "expires_at",
    "token_type",
  ])
    current.searchParams.delete(field);
  current.hash = "";
  history.replaceState(history.state, "", current);
  return true;
}

function Login({ callbackFailed }) {
  function localBackup() {
    try {
      const data = JSON.parse(localStorage.getItem("subly.v1"));
      if (data?.items?.length) return backup(data);
      set("No personal subscriptions saved in this browser.");
    } catch {
      set("Could not read local data.");
    }
  }
  const [status, set] = useState(
      callbackFailed
        ? "Sign-in failed. Try Google again or request a new link and open it in this browser on this device."
        : "",
    ),
    [sent, setSent] = useState(""),
    [busy, wait] = useState(""),
    [google, setGoogle] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch(url + "/auth/v1/settings", {
      headers: { apikey: key },
      signal: controller.signal,
      cache: "no-store",
    })
      .then((response) => response.ok && response.json())
      .then((settings) => setGoogle(settings?.external?.google === true))
      .catch(() => setGoogle(false));
    return () => controller.abort();
  }, []);
  async function signInWithGoogle() {
    set("");
    wait("google");
    try {
      const { error } = await client.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: location.origin + "/" },
      });
      if (error) throw error;
    } catch {
      set("Could not open Google. Try again or use an email link.");
    } finally {
      wait("");
    }
  }
  async function submit(e) {
    e.preventDefault();
    const email = e.currentTarget.email.value.trim();
    set("");
    wait("email");
    try {
      const { error } = await client.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: location.origin + "/" },
      });
      if (!error) setSent(email);
      else
        set(
          error.code === "over_email_send_rate_limit"
            ? google
              ? "Email limit reached. Continue with Google or try email again later."
              : "Email limit reached. Check your inbox for an existing link or try again later."
            : error.message,
        );
    } catch {
      set("Could not send a link. Check your connection and try again.");
    } finally {
      wait("");
    }
  }
  return (
    <main className="sign-in">
      <section className="login">
        <div className="row login-brand">
          <Brand />
          <ThemeToggle />
        </div>
        {sent ? (
          <div className="sent" role="status">
            <MailCheck />
            <h1>Check your inbox</h1>
            <p>
              We sent a sign-in link to <b>{sent}</b>. Open the latest link in
              this same browser on this device.
            </p>
            <button className="outline" onClick={() => setSent("")}>
              <ArrowLeft />
              Back to sign in
            </button>
          </div>
        ) : (
          <>
            <h1>Sign in to Subly</h1>
            <p>
              Track your subscriptions, see what you spend, and check upcoming
              renewals on any device.
            </p>
            {google && (
              <>
                <button
                  className="google"
                  disabled={!!busy}
                  onClick={signInWithGoogle}
                >
                  <svg viewBox="0 0 48 48" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M45.1 24.5c0-1.6-.14-3.1-.41-4.5H24v8.51h11.83a10.1 10.1 0 0 1-4.39 6.64v5.52h7.11c4.16-3.83 6.55-9.47 6.55-16.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 46c5.94 0 10.92-1.97 14.56-5.33l-7.11-5.52c-1.97 1.32-4.49 2.1-7.45 2.1-5.73 0-10.58-3.87-12.31-9.07H4.34v5.7A22 22 0 0 0 24 46Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M11.69 28.18a13.24 13.24 0 0 1 0-8.36v-5.7H4.34a22 22 0 0 0 0 19.76Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M24 10.75c3.23 0 6.13 1.11 8.41 3.29l6.31-6.31A21.14 21.14 0 0 0 24 2 22 22 0 0 0 4.34 14.12l7.35 5.7C13.42 14.62 18.27 10.75 24 10.75Z"
                    />
                  </svg>
                  {busy === "google"
                    ? "Opening Google…"
                    : "Continue with Google"}
                </button>
                <div className="alternative">or use email</div>
              </>
            )}
            <form onSubmit={submit}>
              <label>
                Email address
                <span className="email-field">
                  <Mail />
                  <input
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@example.com"
                  />
                </span>
              </label>
              <button className="primary" disabled={!!busy}>
                {busy === "email" ? "Sending…" : "Email me a sign-in link"}
                <ArrowRight />
              </button>
            </form>
            {status && <p role="alert">{status}</p>}
            {import.meta.env.MAIL_CONFIGURED && (
              <p className="hint">
                You’ll get renewal emails 3 days in advance. Change this anytime
                in Settings.
              </p>
            )}
            {import.meta.env.DEV && hasLocalData() && (
              <p className="previous">
                <button className="link" onClick={localBackup}>
                  Download previous local data
                </button>
                Import your backup in Settings after signing in.
              </p>
            )}
          </>
        )}
      </section>
      <SignInArt />
    </main>
  );
}
function Tracker({ App, user }) {
  const [data, set] = useState(),
    [failed, fail] = useState(false);
  useEffect(() => {
    let alive = true;
    async function read() {
      try {
        const { data: row, error } = await client
          .from("trackers")
          .select("revision,items,currency,email_enabled,budget_cents")
          .eq("user_id", user.id)
          .maybeSingle();
        if (error) throw error;
        if (alive)
          set({
            items: row?.items ?? [],
            budgetCents: row?.budget_cents ?? null,
            currency: row?.currency ?? "PHP",
            emailEnabled: row?.email_enabled ?? true,
            revision: row?.revision,
            demo: false,
            examples: sample(iso(new Date())),
          });
      } catch {
        if (alive) fail(true);
      }
    }
    read();
    return () => {
      alive = false;
    };
  }, [user.id]);
  if (failed)
    return (
      <main className="account-status">
        <Brand />
        <p role="alert">Could not load your subscriptions.</p>
        <button className="primary" onClick={() => location.reload()}>
          Retry
        </button>
        <button onClick={logout}>Sign out</button>
      </main>
    );
  return data ? (
    <App user={user} initial={data} />
  ) : (
    <main className="account-status">
      <Brand />
      <p role="status">Loading subscriptions…</p>
    </main>
  );
}
export function Accounts({ App }) {
  const [user, set] = useState();
  const [callbackFailed, setCallbackFailed] = useState(false);
  useEffect(() => {
    if (!client) return;
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION") {
        const failed = clearFailedCallback();
        setCallbackFailed(failed && !session);
      } else if (session) setCallbackFailed(false);
      set(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);
  if (!client)
    return import.meta.env.DEV && !url && !key ? (
      <App />
    ) : (
      <main className="account-status">
        <Brand />
        Account setup is incomplete. Contact the site owner.
      </main>
    );
  if (!window.crypto?.subtle || typeof TextEncoder === "undefined")
    return (
      <main className="account-status" role="alert">
        Secure sign-in requires HTTPS and a browser with Web Crypto support.
      </main>
    );
  if (user === undefined)
    return (
      <main className="account-status">
        <Brand />
        <p role="status">Checking sign-in…</p>
      </main>
    );
  return user ? (
    <Tracker key={user.id} user={user} App={App} />
  ) : (
    <Login callbackFailed={callbackFailed} />
  );
}
