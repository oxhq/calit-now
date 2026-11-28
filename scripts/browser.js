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
  });
const [host, origin] = await listen((req, res) => {
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(`<!doctype html><html lang="en"><head><script type="module" src="${assets}/dist/cal-it.js"></script>
  <style>cal-it::part(button){border-top-width:7px}</style></head><body>
  <cal-it title="Direct" start="2026-12-03T17:00" end="2026-12-03T19:00" timezone="America/Tijuana"></cal-it>
  <script src="${embed("Uno & Dos")}"></script><script src="${embed("Tres 🗓")}"></script>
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
    3,
    "direct + two independent snippet elements",
  );
  const [one, two, three] = await page.locator("cal-it").all();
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
  await three.getByRole("button").click();
  const downloaded = page.waitForEvent("download");
  await three.getByRole("link", { name: /\.ics/i }).click();
  const stream = await (await downloaded).createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  assert.match(Buffer.concat(chunks).toString("utf8"), /SUMMARY:Tres 🗓\r\n/);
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
  assert.deepEqual(errors, []);
  assert.deepEqual(foreign, []);
  console.log(
    "PASS: cross-origin standalone embeds, isolation, timezone, file download, CSS parts, keyboard, reactive props, invalid input and external request guard.",
  );
} finally {
  if (browser) await browser.close();
  await Promise.all([close(host), close(cdn)]);
}
