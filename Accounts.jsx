import { backup } from "./backup.js";
import React, { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { iso, sample } from "./billing.js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const client = url && key ? createClient(url, key) : null;
export async function persist(user, data) {
  const row = {
    user_id: user.id,
    items: data.items,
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
function Login() {
  function localBackup() {
    try {
      const data = JSON.parse(localStorage.getItem("subly.v1"));
      if (data?.items?.length) return backup(data);
      set("No personal subscriptions saved in this browser.");
    } catch {
      set("Could not read local data.");
    }
  }
  const [status, set] = useState(""),
    [busy, wait] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const email = e.currentTarget.email.value.trim();
    wait(true);
    try {
      const { error } = await client.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: location.origin + "/" },
      });
      set(
        error
          ? error.message
          : "Check your inbox for a sign-in link. Open it on this device.",
      );
    } catch {
      set("Could not send a link. Check your connection and try again.");
    } finally {
      wait(false);
    }
  }
  return (
    <main className="account">
      <section>
        <div className="bar">
          <strong>
            <i />
            Subly
          </strong>
        </div>
        <h1>Track your subscriptions</h1>
        <p>
          Sign in or create a private account with an email link. Track expenses
          and see upcoming renewals across devices.
          {import.meta.env.MAIL_CONFIGURED &&
            " We’ll email you three days before renewals unless you turn reminders off in Settings."}
        </p>
        <form onSubmit={submit}>
          <label>
            Email address
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
            />
          </label>
          <footer>
            <button className="primary" disabled={busy}>
              {busy ? "Sending…" : "Email me a sign-in link"}
            </button>
          </footer>
        </form>
        {status && <p role="status">{status}</p>}
        {import.meta.env.DEV && (
          <p>
            <button className="link" onClick={localBackup}>
              Download previous local data
            </button>
            Import your backup in Settings after signing in.
          </p>
        )}
      </section>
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
          .select("revision,items,currency,email_enabled")
          .eq("user_id", user.id)
          .maybeSingle();
        if (error) throw error;
        if (alive)
          set({
            items: row?.items ?? [],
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
      <main className="account">
        Could not load your subscriptions.
        <button onClick={() => location.reload()}>Retry</button>
        <button onClick={logout}>Sign out</button>
      </main>
    );
  return data ? (
    <App user={user} initial={data} />
  ) : (
    <main className="account">Loading subscriptions…</main>
  );
}
export function Accounts({ App }) {
  const [user, set] = useState();
  useEffect(() => {
    if (!client) return;
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, session) =>
      set(session?.user ?? null),
    );
    return () => subscription.unsubscribe();
  }, []);
  if (!client)
    return import.meta.env.DEV && !url && !key ? (
      <App />
    ) : (
      <main className="account">
        Account setup is incomplete. Contact the site owner.
      </main>
    );
  if (user === undefined)
    return <main className="account">Checking sign-in…</main>;
  return user ? <Tracker key={user.id} user={user} App={App} /> : <Login />;
}
