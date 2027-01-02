import { createServer } from "vite";
import { chromium } from "playwright";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const server = await createServer({
  envDir: false,
  define: {
    "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(
      "https://test.supabase.co",
    ),
    "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY":
      JSON.stringify("test-public"),
  },
  server: { host: "127.0.0.1", port: 0 },
});
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  const errors = [];
  p.on("pageerror", (error) => errors.push(error.message));
  p.setDefaultTimeout(5000);
  let row;
  let emailRequest;
  let emailRedirect;
  let rateLimited = false;
  let googleChallenge;
  const exchanges = [];
  let google = false;
  const user = {
    id: crypto.randomUUID(),
    email: "example@example.org",
    aud: "authenticated",
  };
  await p.route("https://test.supabase.co/**", async (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (url.pathname === "/auth/v1/settings")
      return route.fulfill({ json: { external: { google } } });
    if (url.pathname === "/auth/v1/authorize")
      return route.fulfill({ contentType: "text/html", body: "Google" });
    if (url.pathname === "/auth/v1/user") return route.fulfill({ json: user });
    if (url.pathname === "/auth/v1/logout")
      return route.fulfill({ status: 204 });
    if (url.pathname === "/auth/v1/otp") {
      if (rateLimited)
        return route.fulfill({
          status: 429,
          headers: {
            "x-supabase-api-version": "2024-01-01",
            "access-control-expose-headers": "x-supabase-api-version",
          },
          json: {
            code: "over_email_send_rate_limit",
            msg: "Too many requests",
          },
        });
      emailRedirect = url.searchParams.get("redirect_to");
      emailRequest = req.postDataJSON();
      return route.fulfill({ json: {} });
    }
    if (url.pathname === "/auth/v1/token") {
      const { auth_code, code_verifier } = req.postDataJSON();
      const expected =
        auth_code === "google-code"
          ? googleChallenge
          : emailRequest.code_challenge;
      exchanges.push(auth_code);
      if (
        url.searchParams.get("grant_type") !== "pkce" ||
        !code_verifier ||
        createHash("sha256").update(code_verifier).digest("base64url") !==
          expected ||
        auth_code === "expired"
      )
        return route.fulfill({
          status: 400,
          json: { message: "Invalid code" },
        });
      return route.fulfill({
        json: {
          access_token: "test-token",
          refresh_token: "test-refresh",
          expires_in: 3600,
          token_type: "bearer",
          user,
        },
      });
    }
    if (url.pathname !== "/rest/v1/trackers") return route.abort();
    if (req.method() === "GET")
      return route.fulfill({ json: row ? [row] : [] });
    if (
      req.method() === "PATCH" &&
      url.searchParams.get("revision") !== "eq." + row.revision
    )
      return route.fulfill({ json: [] });
    row = req.postDataJSON();
    return route.fulfill({ json: [{ revision: row.revision }] });
  });
  const base = server.resolvedUrls.local[0];
  function callbackUrl(redirect, code) {
    const url = new URL(redirect);
    assert.equal(url.origin + url.pathname, base);
    assert.ok(url.searchParams.get("sb_flow_id"));
    url.searchParams.set("code", code);
    return url.href;
  }
  for (const callback of [
    "?code=missing-verifier",
    "#access_token=test-token&refresh_token=test-refresh&expires_in=3600&token_type=bearer",
  ]) {
    await p.goto("about:blank");
    await p.goto(base + callback);
    await p.getByRole("alert").filter({ hasText: "Sign-in failed" }).waitFor();
    assert.equal(p.url(), base);
    assert.deepEqual(exchanges, []);
  }
  await p.reload();
  await p.emulateMedia({ colorScheme: "light" });
  await p.getByRole("button", { name: "Dark mode" }).click();
  assert.equal(await p.locator("html").getAttribute("data-theme"), "dark");
  await p.getByLabel("Email address").fill(user.email);
  await p.getByText("Email me a sign-in link").click();
  await p.getByText(/Check your inbox/).waitFor();
  assert.equal(emailRequest.code_challenge_method.toLowerCase(), "s256");
  await p.goto(callbackUrl(emailRedirect, "expired"));
  await p.getByRole("alert").filter({ hasText: "Sign-in failed" }).waitFor();
  assert.equal(p.url(), base);
  await p.getByLabel("Email address").fill(user.email);
  await p.getByText("Email me a sign-in link").click();
  await p.getByText(/Check your inbox/).waitFor();
  rateLimited = true;
  await p.getByText("Back to sign in").click();
  await p.getByLabel("Email address").fill(user.email);
  await p.getByText("Email me a sign-in link").click();
  await p
    .getByRole("alert")
    .filter({ hasText: "Email limit reached" })
    .waitFor();
  await p.goto(callbackUrl(emailRedirect, "email-code"));
  await p.getByText("Add subscription", { exact: true }).waitFor();
  assert.equal(p.url(), base);
  assert.deepEqual(exchanges, ["expired", "email-code"]);
  await p.getByLabel("Settings", { exact: true }).click();
  await p.getByText("Sign out").click();
  await p.getByLabel("Email address").waitFor();
  const button = p.getByRole("button", { name: "Continue with Google" });
  assert.equal(await button.count(), 0);
  google = true;
  await p.setViewportSize({ width: 375, height: 812 });
  await p.reload();
  await button.waitFor();
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await button.click();
  await p.waitForURL("https://test.supabase.co/auth/v1/authorize**");
  const params = new URL(p.url()).searchParams;
  assert.equal(params.get("provider"), "google");
  await p.setViewportSize({ width: 1280, height: 800 });
  assert.equal(params.get("code_challenge_method").toLowerCase(), "s256");
  googleChallenge = params.get("code_challenge");
  assert.notEqual(googleChallenge, emailRequest.code_challenge);
  await p.goto(callbackUrl(params.get("redirect_to"), "google-code"));
  await p.getByText("Add subscription", { exact: true }).waitFor();
  assert.equal(await p.locator("html").getAttribute("data-theme"), "dark");
  assert.equal(p.url(), base);
  assert.deepEqual(exchanges, ["expired", "email-code", "google-code"]);
  await p.reload();
  await p.getByText("Add subscription", { exact: true }).click();
  await p.locator("[name=name]").fill("Private plan");
  await p.locator("[name=price]").fill("99");
  await p.locator("form .primary").click();
  await p.locator(".item").waitFor();
  assert.equal(row.user_id, user.id);
  assert.equal(row.email_enabled, true);
  await p.getByText("Set budget").click();
  await p.locator("[name=limit]").fill("125.50");
  await p.getByText("Save budget").click();
  await p.getByText(/26.50 left/).waitFor();
  assert.equal(row.budget_cents, 12550);
  await p.reload();
  await p.locator(".item").waitFor();
  await p.getByText(/26.50 left/).waitFor();
  await p.getByRole("button", { name: "Actions for Private plan" }).click();
  await p.getByText("Pause tracking", { exact: true }).click();
  await p.locator(".item .paused").waitFor();
  assert.equal(row.items[0].paused, true);
  await p.getByRole("button", { name: "Actions for Private plan" }).click();
  await p.getByText("Resume tracking", { exact: true }).click();
  await p.locator(".item .badge:not(.paused)").waitFor();
  assert.equal(row.items[0].paused, false);
  row.revision = crypto.randomUUID();
  await p.locator(".item").click();
  await p.locator("[name=plan]").fill("Draft");
  await p.getByText("Save changes").click();
  await p.getByText(/Unable to save/).waitFor();
  assert.equal(await p.locator("[name=plan]").inputValue(), "Draft");
  assert.equal(row.items[0].plan, "");
  await p.keyboard.press("Escape");
  await p.reload();
  await p.getByLabel("Settings", { exact: true }).click();
  await p.getByRole("checkbox").uncheck();
  await p.getByText("Save settings").click();
  await p.locator("dialog").waitFor({ state: "detached" });
  assert.equal(row.email_enabled, false);
  await p.getByLabel("Settings", { exact: true }).click();
  await p.getByText("Sign out").click();
  await p.getByLabel("Email address").waitFor();
  assert.equal(await p.getByText("Private plan").count(), 0);
  assert.deepEqual(errors, []);
  console.log("Account smoke passed with simulated Supabase responses");
} finally {
  await browser.close();
  await server.close();
}
