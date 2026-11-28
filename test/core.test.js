import test from "node:test";
import assert from "node:assert/strict";
import { normalizeEvent, buildCalendarLinks, toICS } from "../src/core.js";

const event = {
  title: "Noche & café #1",
  start: "2026-12-03T17:00",
  end: "2026-12-03T19:00",
  timezone: "America/Tijuana",
  location: "Sala, 2",
  description: "Uno\nDos",
};
const query = (url, k) => new URL(url).searchParams.get(k);

test("the same Tijuana evening appears at 01:00 UTC in every provider", () => {
  const e = normalizeEvent(event),
    links = buildCalendarLinks(event);
  assert.equal(e?.from, Date.UTC(2026, 11, 4, 1));
  assert.equal(
    query(links.google, "dates"),
    "20261204T010000Z/20261204T030000Z",
  );
  assert.equal(query(links.google, "text"), event.title);
  assert.equal(query(links.outlook, "startdt"), "2026-12-04T01:00:00Z");
  assert.equal(query(links.yahoo, "et"), "20261204T030000Z");
  assert.match(
    toICS(event),
    /DTSTART:20261204T010000Z\r\nDTEND:20261204T030000Z/,
  );
});
test("date-only events preserve exclusive ends and year rollover", () => {
  const e = { title: "Festival", start: "2026-12-30", end: "2027-01-02" };
  const links = buildCalendarLinks(e);
  assert.equal(query(links.google, "dates"), "20261230/20270102");
  assert.equal(query(links.outlook, "allday"), "true");
  assert.equal(query(links.yahoo, "st"), "20261230");
  assert.match(
    toICS({ title: "New Year's Eve", start: "2026-12-31" }),
    /DTEND;VALUE=DATE:20270101/,
  );
});
test("invalid or ambiguous wall clocks never silently shift", () => {
  for (const patch of [
    { title: " " },
    { timezone: "" },
    { timezone: "Mars/Olympus" },
    { end: event.start },
    { start: "2026-02-30T16:00" },
    { start: "2026-03-08T02:30" },
    { start: "2026-11-01T01:30" },
    { start: "2026-12-03" },
    { end: undefined },
  ])
    assert.throws(() => normalizeEvent({ ...event, ...patch }));
  assert.equal(
    normalizeEvent({ ...event, start: "2026-11-01T01:30-07:00" }).from,
    Date.UTC(2026, 10, 1, 8, 30),
  );
  const across = normalizeEvent({
    ...event,
    start: "2026-03-08T01:30",
    end: "2026-03-08T03:30",
  });
  assert.equal(across.until - across.from, 3600000);
  assert.equal(
    normalizeEvent({ ...event, timezone: "Asia/Kathmandu" }).from,
    Date.UTC(2026, 11, 3, 11, 15),
  );
});
test("RFC 5545 output preserves literal text, stable identity, CRLF and octet folding", () => {
  const e = {
    ...event,
    title: "Ñ🚀".repeat(50),
    description: "literal <br>; comma, slash\\\r\nEND:VEVENT",
    uid: "talk@example.org",
  };
  const out = toICS(e, { now: new Date("2026-11-28T00:00Z") });
  assert.ok(out.endsWith("END:VCALENDAR\r\n"));
  assert.ok(out.split("\r\n").every((line) => Buffer.byteLength(line) <= 75));
  const unfolded = out.replace(/\r\n /g, "");
  assert.ok(unfolded.includes("SUMMARY:" + e.title + "\r\n"));
  assert.ok(
    unfolded.includes(
      String.raw`DESCRIPTION:literal <br>\; comma\, slash\\\nEND:VEVENT` +
        "\r\n",
    ),
  );
  assert.ok(unfolded.includes("DTSTAMP:20261128T000000Z\r\n"));
  assert.ok(unfolded.includes("UID:talk@example.org\r\n"));
  assert.equal(
    toICS(event).match(/^UID:.+$/m)[0],
    toICS(event).match(/^UID:.+$/m)[0],
  );
});
