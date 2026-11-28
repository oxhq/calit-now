# Calit.now

One button for putting an event on a calendar. Visitors can open Google Calendar, Outlook or Yahoo Calendar, or download an iCalendar file for Apple Calendar and other apps. Events are plain HTML data. No account, API key, tracking, iframe or runtime dependencies.

**[Try the button and generate an embed →](https://oxhq.github.io/calit-now/)**

## Paste one line

Put this classic script **in the body, where you want the button**:

```html
<script src="https://oxhq.github.io/calit-now/dist/cal-it.embed.js#title=Open+studio&amp;start=2027-04-10"></script>
```

That is a one-day event. Each script inserts one button after itself. Configure a different event by editing the URL fragment (everything after `#`), or [use the generator](https://oxhq.github.io/calit-now/) to encode the fields for you. Fragments are not sent to the asset server. Anyone who can see the page can still read them: this is not a way to hide private details.

## Or use the component directly

Load the module once, then place as many `<cal-it>` elements as you like:

```html
<script type="module" src="https://oxhq.github.io/calit-now/dist/cal-it.js"></script>

<cal-it title="Design night"
        start="2027-04-10T18:00" end="2027-04-10T20:00"
        timezone="America/Tijuana" location="Estudio 4" lang="es">
</cal-it>
```

The same attribute names work in the quick embed. You can change an attribute after the element mounts; the next calendar link or file uses the new value. No remote event ID, account lookup or server-side record is involved. An event a visitor has **already saved** does not automatically change.

| Field | Meaning |
| --- | --- |
| `title` | Required event name, in plain text. |
| `start`, `end` | Date-only `YYYY-MM-DD`, or timed `YYYY-MM-DDTHH:mm[:ss]`. See the rules below. |
| `timezone` | IANA zone such as `America/Tijuana` for local wall-clock times. |
| `location`, `description` | Optional plain text. Line breaks are supported. |
| `uid` | Optional stable iCalendar UID, e.g. `talk-17@example.org`. This is file metadata, not a lookup key. |
| `lang`, `button` | English (default) or Spanish (`es` or `es-MX`); `button` overrides just the button label. |
| `providers` | Comma-separated list, in your preferred order. Default: `google,outlook,yahoo,ics`. |

### Add your own actions

Put native links or buttons in the named slot. They appear after the built-in calendar choices, in DOM order.

```html
<cal-it title="Open studio" start="2027-04-10" providers="google,ics"
        button="Event options">
  <a slot="actions" href="/events/open-studio/rsvp">Join the event</a>
  <a slot="actions" href="/events/open-studio/calendar.ics">Subscription details</a>
</cal-it>
```

Set `providers=""` to show only your own actions; the event still needs valid title and dates. Use `<button slot="actions" type="button">` for your own JavaScript actions and attach handlers as usual. These are your elements and destinations: Calit does not implement RSVP, verify the linked content, or fetch it in the background. The slot is available on the direct HTML component; the one-line quick embed still accepts event attributes in its URL, not HTML.

### Dates without surprises

- For an all-day event, the end date is **exclusive**. April 10–12 inclusive is `start="2027-04-10" end="2027-04-13"`. Omit `end` for one day.
- A timed event needs both endpoints. Use local times plus a named zone, or give each endpoint its own `Z` or numeric offset (`2027-04-10T18:00-07:00`). An explicit offset determines the instant.
- A wall-clock time that does not exist, or occurs twice during a daylight-saving transition, is rejected rather than guessed. Use an explicit offset to pick an instant.
- Invalid input disables the button instead of silently creating the wrong event. The headless API throws an error so forms can validate before export.

### Match your site's style

CSS custom properties and shadow parts work from your page's own stylesheet:

```css
cal-it {
  --cal-it-accent: #1d4638;
  --cal-it-on-accent: white;
  --cal-it-radius: 999px;
}
cal-it::part(button) { font-family: inherit; }
cal-it::part(menu)   { border-radius: .75rem; }
cal-it::part(option):hover { text-decoration: underline; }
```

The available parts are `button`, `menu`, `option` and `error`. The picker supports Tab, Enter/Space, Arrow Down to the first available action, and Escape to close.

## Self-host or use the headless API

Each file in [the demo's distribution](https://oxhq.github.io/calit-now/) is standalone. Save [the component](https://oxhq.github.io/calit-now/dist/cal-it.js), [the embed](https://oxhq.github.io/calit-now/dist/cal-it.embed.js), or [the headless module](https://oxhq.github.io/calit-now/dist/core.js) to your own static server. Change the script URL in your snippet and keep the same fragment or tag. Pin a local copy if you need a fixed version. The GitHub Pages URLs track the project's current version.

The core runs without a DOM, including in Node. Download the module as `core.mjs` for Node, or use `dist/core.js` in an ES module project:

```js
import { normalizeEvent, buildCalendarLinks, toICS } from "./dist/core.js";

const event = { title: "Open studio", start: "2027-04-10" };
const { allDay, from, until } = normalizeEvent(event); // UTC epoch milliseconds
const { google, outlook, yahoo } = buildCalendarLinks(event);
const fileContents = toICS(event); // text/calendar, CRLF, UTF-8 line folding
```

Omit `uid` for a deterministic, content-derived file identity. Supply your own if two simultaneous events need distinct IDs or edits should retain an identity. Calendar clients decide how they treat imported files. URL-based integrations open the provider’s compose screen; Calit.now does not write directly to anyone’s calendar.

## Examples & development

[Direct component](examples/component.html) · [Two independent embeds](examples/quick-embed.html) · [Headless export](examples/headless.mjs)

```sh
npm ci
npm test
npm run build
```

Open the HTML examples from a local HTTP server at the repository root after building. To run the real-browser check, install Chromium with `npx playwright-core install chromium`, then run `npm run test:browser`. You can point `CALIT_BROWSER` to an existing Chrome/Chromium executable instead. The script starts two loopback servers to test loading the real bundles across origins.

## License

[MIT](LICENSE). Calit.now carries forward calendar-date and file-format work from David Garay's [Calendarizer](https://github.com/garaekz/calendarizer) and uses a new component and embed API.
