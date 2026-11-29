import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

import { chromium } from "playwright-core";

const listen = async (handler) => {
  const server = createServer(handler);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  return [server, "http://127.0.0.1:" + server.address().port];
};
const close = (s) => new Promise((r) => s.close(r));
const hits = [];
const [cdn, assets] = await listen(async (req, res) => {
  hits.push(req.url);
  const file = ["cal-it.js", "cal-it.embed.js"].find(
    (f) => req.url === "/dist/" + f,
  );
  if (!file) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, {
    "Content-Type": "text/javascript",
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "public, max-age=3600",
  });
  res.end(await readFile(new URL("../dist/" + file, import.meta.url)));
});
const embed = (title) =>
  assets +
  "/dist/cal-it.embed.js#" +
  new URLSearchParams({
    title,
    start: "2026-12-03",
    lang: "es",
    ignored: "ignored",
    uid: "event@example.org",
    sequence: "0",
    "last-modified": "2026-11-27T15:00:00-08:00",
    url: "https://example.org/events/3",
  });
const [host, origin] = await listen((req, res) => {
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(`<!doctype html><html lang="en"><head><script type="module" src="${assets}/dist/cal-it.js"></script>
  <style>cal-it::part(button){border-top-width:7px}</style></head><body>
  <cal-it title="Direct" start="2026-12-03T17:00" end="2026-12-03T19:00" timezone="America/Tijuana"></cal-it>
  <script src="${embed("Uno & Dos")}"></script><script src="${embed("Tres 🗓")}"></script>
  <cal-it title="Extras" start="2027-04-10" providers="ics" button="Calendar options">
    <a slot="actions" href="#rsvp" id="rsvp-link">RSVP</a>
    <button slot="actions" type="button" id="custom-action" onclick="this.dataset.clicked='yes'">Remind me</button>
  </cal-it>
  <cal-it title="Custom only" start="2027-04-10" providers="" button="RSVP options">
    <a slot="actions" href="#follow" id="follow-link">Follow</a>
  </cal-it>
  <button id="outside">Outside</button></body></html>`);
});
let browser;
try {
  browser = await chromium.launch(
    process.env.CALIT_BROWSER
      ? { executablePath: process.env.CALIT_BROWSER }
      : {},
  );
  const page = await browser.newPage({ acceptDownloads: true });
  const errors = [],
    foreign = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("request", (req) => {
    if (![assets, origin].includes(new URL(req.url()).origin))
      foreign.push(req.url());
  });
  await page.goto(origin);
  assert.equal(
    await page.locator("cal-it").count(),
    5,
    "direct, two independent snippets, and two custom action menus",
  );
  const [one, two, three, extra, customOnly] = await page.locator("cal-it").all();
  const toggle = one.getByRole("button", { name: "Add to calendar" });
  await toggle.click();
  assert.equal(
    new URL(
      await one
        .getByRole("link", { name: "Google Calendar" })
        .getAttribute("href"),
    ).searchParams.get("dates"),
    "20261204T010000Z/20261204T030000Z",
  );
  assert.equal(
    await toggle.evaluate((el) => getComputedStyle(el).borderTopWidth),
    "7px",
  );
  await page.keyboard.press("Escape");
  assert.equal(await toggle.getAttribute("aria-expanded"), "false");
  await two.getByRole("button", { name: "Agregar al calendario" }).click();
  assert.equal(
    new URL(
      await two
        .getByRole("link", { name: "Google Calendar" })
        .getAttribute("href"),
    ).searchParams.get("text"),
    "Uno & Dos",
  );
  await page.locator("#outside").click();
  assert.equal(
    await two.getByRole("button").getAttribute("aria-expanded"),
    "false",
  );
  async function downloadICS(widget) {
    await widget.getByRole("button").click();
    const downloaded = page.waitForEvent("download");
    await widget.getByRole("link", { name: /\.ics/i }).click();
    const stream = await (await downloaded).createReadStream();
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    return Buffer.concat(chunks).toString("utf8");
  }
  const original = await downloadICS(three);
  assert.match(original, /SUMMARY:Tres 🗓\r\n/);
  assert.match(original, /UID:event@example.org\r\n/);
  assert.match(original, /SEQUENCE:0\r\n/);
  assert.match(original, /LAST-MODIFIED:20261127T230000Z\r\n/);
  assert.ok(original.includes("URL:https://example.org/events/3\r\n"));
  await three.evaluate((el) => {
    el.setAttribute("providers", "ics");
    el.setAttribute("start", "2026-12-04");
    el.setAttribute("sequence", "1");
    el.setAttribute("status", "CANCELLED");
  });
  const cancelled = await downloadICS(three);
  assert.match(cancelled, /UID:event@example.org\r\n/);
  assert.match(cancelled, /SEQUENCE:1\r\n/);
  assert.match(cancelled, /DTSTART;VALUE=DATE:20261204\r\n/);
  assert.match(cancelled, /STATUS:CANCELLED\r\n/);
  await three.evaluate((el) => el.setAttribute("sequence", "1e2"));
  assert.equal(await three.getByRole("button").isDisabled(), true);
  await one.evaluate((el) => {
    el.setAttribute("title", "Updated");
    el.setAttribute("providers", "ics,yahoo");
  });
  await toggle.click();
  assert.equal(await one.getByRole("link").count(), 2);
  assert.equal(
    new URL(
      await one
        .getByRole("link", { name: "Yahoo Calendar" })
        .getAttribute("href"),
    ).searchParams.get("title"),
    "Updated",
  );
  await one.evaluate((el) => el.setAttribute("start", "bad"));
  assert.equal(await toggle.isDisabled(), true);
  assert.equal(await one.getByRole("link").count(), 0);
  assert.equal(await two.getAttribute("ignored"), null);
  assert.ok(
    hits.every((h) => /^\/dist\/cal-it(\.embed)?\.js$/.test(h)),
    "CDN must receive only asset paths, not event data",
  );
  const actionToggle = extra.getByRole("button", { name: "Calendar options" });
  const customButton = extra.locator("#custom-action");
  const rsvp = extra.getByRole("link", { name: "RSVP" });
  assert.equal(await rsvp.isVisible(), false);
  await actionToggle.focus();
  await page.keyboard.press("ArrowDown");
  assert.equal(await extra.getByRole("link", { name: "Download .ics" }).evaluate((el) => el.getRootNode().activeElement === el), true);
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => document.activeElement?.id), "rsvp-link");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  assert.equal(await customButton.getAttribute("data-clicked"), "yes");
  assert.equal(await actionToggle.getAttribute("aria-expanded"), "false");
  assert.equal(await actionToggle.evaluate((el) => el.getRootNode().activeElement === el), true);
  const customToggle = customOnly.getByRole("button", { name: "RSVP options" });
  await customToggle.focus();
  await page.keyboard.press("ArrowDown");
  const follow = customOnly.getByRole("link", { name: "Follow" });
  assert.equal(await follow.evaluate((el) => document.activeElement === el), true);
  await page.keyboard.press("Escape");
  assert.equal(await follow.isVisible(), false);
  await customToggle.click();
  await follow.click();
  assert.equal(new URL(page.url()).hash, "#follow");
  await customOnly.locator("#follow-link").evaluate((el) => el.remove());
  await page.waitForFunction(() => document.querySelector('cal-it[title="Custom only"]').shadowRoot.querySelector('button').disabled);
  assert.deepEqual(errors, []);
  assert.deepEqual(foreign, []);
  console.log(
    "PASS: cross-origin standalone embeds, isolation, timezone, file download, CSS parts, keyboard, slotted links and buttons, custom-only actions, reactive props, invalid input and external request guard.",
  );
} finally {
  if (browser) await browser.close();
  await Promise.all([close(host), close(cdn)]);
}
