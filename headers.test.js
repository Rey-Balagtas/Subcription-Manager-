import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";

test("the site-wide script policy allows the exact theme bootstrap", async () => {
  const { headers } = JSON.parse(await readFile("vercel.json", "utf8"));
  const site = headers.find((rule) => rule.source === "/(.*)");
  const policy = site.headers.find(
    (h) => h.key === "Content-Security-Policy",
  ).value;
  const html = (await readFile("index.html", "utf8")).replaceAll("\r\n", "\n");
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const hash = createHash("sha256").update(script).digest("base64");
  assert.equal(
    policy.split("; ").find((rule) => rule.startsWith("script-src ")),
    "script-src 'self' 'sha256-" + hash + "'",
  );
  assert.ok(policy.split("; ").includes("frame-ancestors 'none'"));
});
