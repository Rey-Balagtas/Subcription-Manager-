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
    p.on("pageerror", console.error);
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
    await p.goto(server.resolvedUrls.local[0]);
    await click("Add subscription");
    await p.locator("[name=name]").fill("Test service");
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
    await p.locator(".renew").first().click();
    await p.locator("select[name=status]").selectOption("Paused");
    await click("Save changes");
    await click("Overview");
    assert.equal(await p.locator(".heroText strong").innerText(), "₱0.00");
    await p.locator(".item").click();
    await click("Delete");
    await click("Delete");
    await p.waitForSelector(".empty");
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
    console.log("Passed at width", width);
  }
} finally {
  await browser.close();
  await server.close();
}
