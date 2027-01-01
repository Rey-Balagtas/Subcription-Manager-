import { createServer } from "vite";
const server = await createServer({
  envDir: false,
  server: { host: "127.0.0.1", port: 0 },
});
await server.listen();
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1360, 390]) {
    const p = await browser.newPage({ viewport: { width, height: 860 } });
    p.setDefaultTimeout(3500);
    const errors = [];
    p.on("pageerror", (error) => errors.push(error.message));
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    await p.addInitScript(() => {
      window.Notification = class {
        static permission = "default";
        static async requestPermission() {
          return (this.permission = "granted");
        }
        constructor(title) {
          window.alerts = (window.alerts || []).concat(title);
        }
      };
    });
    await p.emulateMedia({ colorScheme: "dark" });
    await p.goto(server.resolvedUrls.local[0]);
    await p.waitForSelector(".item");
    const theme = () => p.locator("html").getAttribute("data-theme");
    assert.equal(await theme(), "dark");
    await click("Dark mode");
    assert.equal(await theme(), "light");
    await p.reload();
    await p.waitForSelector(".item");
    assert.equal(await theme(), "light");
    await click("Dark mode");
    await p.emulateMedia({ colorScheme: "light" });
    await p.reload();
    await p.waitForSelector(".item");
    assert.equal(await theme(), "dark");
    if (width === 1360) await click("Dark mode");
    await click("Set budget");
    await p.locator("[name=limit]").fill("10");
    await click("Save budget");
    await p.locator(".over-limit").waitFor();
    await p.reload();
    await p.locator(".over-limit").waitFor();
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await click("Edit budget");
    await click("Remove limit");
    await p.getByText("Set budget").waitFor();
    const subscriptions = p.locator(".item");
    const search = p.getByRole("searchbox");
    await p.keyboard.press("/");
    assert.ok(
      await search.evaluate((input) => input === document.activeElement),
    );
    await search.fill("nonexistent");
    await click("Clear search and filters");
    assert.equal(await subscriptions.count(), 8);
    await click("Filters");
    await p.locator("select[name=category]").selectOption("Productivity");
    await p.locator("select[name=sort]").selectOption("price");
    await click("Apply filters");
    assert.equal(await subscriptions.count(), 2);
    assert.match(await subscriptions.first().innerText(), /ChatGPT/);
    await click("Remove category Productivity");
    await click("Reset sort");
    const actions = p.getByRole("button", { name: "Actions for Spotify" });
    await actions.focus();
    await p.keyboard.press("Enter");
    await p.keyboard.press("Tab");
    assert.equal(await p.locator(":focus").innerText(), "Edit subscription");
    await p.keyboard.press("Escape");
    assert.ok(
      await actions.evaluate((button) => document.activeElement === button),
    );
    assert.equal(await actions.getAttribute("aria-expanded"), "false");
    await click("Actions for Netflix");
    await click("Pause tracking");
    await click("Paused");
    assert.equal(await subscriptions.count(), 1);
    assert.match(await subscriptions.innerText(), /Netflix/);
    await click("Actions for Netflix");
    await click("Resume tracking");
    await click("All");
    await p.getByLabel("Spending period").selectOption("Yearly");
    const annual = await p.locator(".heroText strong").innerText();
    await click("Insights");
    assert.equal(await p.locator(".donut strong").innerText(), annual);
    await click("Monthly");
    await p.locator("summary").filter({ hasText: "Productivity" }).click();
    assert.equal(await p.locator("details[open] button").count(), 2);
    await click("Overview");
    assert.equal(await p.getByLabel("Spending period").inputValue(), "Monthly");
    await click("Add subscription");
    await p.locator("[name=name]").fill("   ");
    assert.equal(
      await p.locator("[name=name]").evaluate((input) => input.validity.valid),
      false,
    );
    await p.locator("[name=name]").fill("Test service");
    await p.locator("[name=cycle]").selectOption("Yearly");
    await p.locator("[name=price]").fill("1200");
    assert.match(await p.locator(".estimate").innerText(), /₱100\.00/);
    await p.locator("[name=cycle]").selectOption("Monthly");
    await p.locator("[name=price]").fill("1234.50");
    await p.locator("form .primary").click();
    await p.waitForSelector(".item");
    await p.reload();
    assert.equal(await p.locator(".heroText strong").innerText(), "₱1,234.50");
    assert.equal(await p.locator(".item").count(), 1);
    await click("Settings");
    await click("Enable desktop alerts");
    assert.equal(await p.locator("select[name=currency]").inputValue(), "PHP");
    await click("Turn off desktop alerts");
    await click("Enable desktop alerts");
    assert.deepEqual(await p.evaluate(() => window.alerts), [
      "Subly · Test service renews today",
    ]);
    const ics = p.waitForEvent("download");
    await click("Download calendar (.ics)");
    assert.equal((await ics).suggestedFilename(), "subly-renewals.ics");
    const download = p.waitForEvent("download");
    await click("Download personal backup");
    const backup = await (await download).path();
    await click("Close");
    await click("Calendar");
    await p.locator(".has-bills").first().click();
    assert.equal(await p.locator(".agenda .renew").count(), 1);
    assert.equal(
      await p.locator(".agenda-total strong").innerText(),
      "₱1,234.50",
    );
    await click("Show all");
    await click("Next month");
    await click("Today");
    await p.locator(".renew").first().click();
    await p.locator("select[name=status]").selectOption("Paused");
    await click("Save changes");
    await click("Overview");
    assert.equal(await p.locator(".heroText strong").innerText(), "₱0.00");
    await p.locator(".item").click();
    await p.locator("[name=plan]").fill("Unsaved plan");
    await click("Delete");
    await click("Back");
    assert.equal(await p.locator("[name=plan]").inputValue(), "Unsaved plan");
    await click("Delete");
    await click("Delete");
    await p.waitForSelector(".empty");
    await click("Spotify");
    assert.equal(await p.locator("[name=name]").inputValue(), "Spotify");
    assert.equal(await p.locator("[name=price]").inputValue(), "");
    assert.equal(await p.locator("[name=category]").inputValue(), "Music");
    await click("Cancel");
    await click("Settings");
    p.once("dialog", (d) => d.accept());
    await p.locator("input[type=file]").setInputFiles(backup);
    await p.waitForSelector(".item");
    await click("My data");
    await click("View sample data");
    await p.getByRole("searchbox").fill("netflix");
    await p.getByText("Netflix", { exact: true }).last().waitFor();
    assert.equal(await p.locator(".item").count(), 1);
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await p.evaluate(() => {
      const data = JSON.parse(localStorage.getItem("subly.v1"));
      delete data.currencyChosen;
      data.currency = "USD";
      data.demo = false;
      localStorage.setItem("subly.v1", JSON.stringify(data));
    });
    await p.reload();
    assert.equal(await p.locator(".heroText strong").innerText(), "$1,234.50");
    await p.evaluate(() => {
      const data = JSON.parse(localStorage.getItem("subly.v1"));
      data.items = [];
      localStorage.setItem("subly.v1", JSON.stringify(data));
    });
    await p.reload();
    assert.equal(await p.locator(".heroText strong").innerText(), "₱0.00");
    assert.deepEqual(errors, []);
    await p.close();
    console.log("Passed at width", width);
  }
} finally {
  await browser.close();
  await server.close();
}
