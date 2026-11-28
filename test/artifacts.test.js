import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { normalizeEvent, buildCalendarLinks, toICS } from "../dist/core.js";

test("the built headless module works in Node without browser globals", () => {
  const e = { title: "A & B", start: "2027-07-04" };
  assert.equal(normalizeEvent(e).allDay, true);
  assert.equal(
    new URL(buildCalendarLinks(e).google).searchParams.get("text"),
    "A & B",
  );
  assert.match(toICS(e), /DTSTART;VALUE=DATE:20270704/);
});
test("self-hosted entry points ship their license and no unresolved imports", async () => {
  for (const file of ["cal-it.js", "cal-it.embed.js", "core.js"]) {
    const code = await readFile(
      new URL("../dist/" + file, import.meta.url),
      "utf8",
    );
    assert.match(code, /Copyright \(c\) 2025 David Garay/);
    assert.doesNotMatch(
      code,
      /\bimport\s*[({"'*]/,
      "an asset must not depend on other modules at runtime",
    );
  }
});
