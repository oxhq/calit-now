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

test("iCalendar revisions and cancellations keep the caller's event identity", () => {
  const uid = "talk@example.org";
  const url = "https://example.org/events/talk?view=public&lang=en";
  const original = toICS({ ...event, uid, sequence: 0, url });
  const edited = toICS({
    ...event, uid, url, sequence: 1,
    start: "2026-12-03T18:00",
    lastModified: "2026-11-28T15:30:00-08:00",
  });
  const cancelled = toICS({
    ...event, uid, url, sequence: 2, status: "CANCELLED",
    start: "2026-12-03T18:00",
  });
  for (const file of [original, edited, cancelled]) {
    assert.ok(file.includes("UID:talk@example.org\r\n"));
    assert.ok(file.includes("URL:" + url + "\r\n"));
  }
  assert.match(original, /SEQUENCE:0\r\n/);
  assert.match(edited, /DTSTART:20261204T020000Z\r\n/);
  assert.match(edited, /SEQUENCE:1\r\n/);
  assert.match(edited, /LAST-MODIFIED:20261128T233000Z\r\n/);
  assert.match(edited, /DTSTAMP:20261128T233000Z\r\n/);
  assert.match(cancelled, /SEQUENCE:2\r\n/);
  assert.match(cancelled, /STATUS:CANCELLED\r\n/);
  assert.doesNotMatch(toICS(event), /^(SEQUENCE|LAST-MODIFIED|URL):/m);
});

test("invalid iCalendar metadata is rejected without affecting provider links", () => {
  for (const patch of [
    { uid: "", sequence: 1 },
    { uid: " ", status: "CANCELLED" },
    { status: "CANCELLED", sequence: 0 },
    { sequence: -1 }, { sequence: 1.5 }, { sequence: 2147483648 },
    { sequence: "1e3" }, { sequence: "" }, { sequence: null },
    { status: "DELETED" },
    { lastModified: "2026-11-28T15:30:00" },
    { lastModified: "0001-01-01T00:00:00+01:00" },
    { url: "/relative" }, { url: "javascript:alert(1)" },
    { url: "https://example.org/\r\nSTATUS:CANCELLED" },
  ]) {
    const e = { ...event, uid: "talk@example.org", ...patch };
    assert.throws(() => toICS(e));
    assert.deepEqual(buildCalendarLinks(e), buildCalendarLinks(event));
  }
});
