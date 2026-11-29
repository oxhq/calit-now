<div align="center">

<img src="site/mark.svg" width="48" height="48" alt="">

# Calit.now

**Put it on the calendar.**

Give your event a button people can use with the calendar they already have.<br>
One snippet, no account, and nothing to run on your server.

**[Build your button](https://oxhq.github.io/calit-now/#generator)** · [Try a live example](https://oxhq.github.io/calit-now/) · [Add your own RSVP link](#add-your-own-actions)

</div>

## Quick start

See the [documentation](https://docs.calit.now) for installation from npm, styling, and deciding between saving a copy, subscribing, and joining an event.

[Fill out the generator](https://oxhq.github.io/calit-now/#generator), try the preview, and copy **Quick embed**. Paste it into the body of your page, where you want the button:

```html
<script src="https://oxhq.github.io/calit-now/dist/cal-it.embed.js#title=Open+studio&amp;start=2027-04-10"></script>
```

That's a one-day event on April 10. Visitors can choose Google Calendar, Outlook, Yahoo Calendar, or download an `.ics` file for Apple Calendar and other calendar apps.

Each script adds one button. Edit the part after `#` or use the generator to configure another event. The browser doesn't send that fragment to the asset server, but the details are still visible in the page source. Keep private information out of public embeds.

### Prefer HTML?

Load the module once, then add a `<cal-it>` wherever you need one:

```html
<script type="module" src="https://oxhq.github.io/calit-now/dist/cal-it.js"></script>

<cal-it
  title="Design night"
  start="2027-04-10T18:00"
  end="2027-04-10T20:00"
  timezone="America/Tijuana"
  location="Estudio 4"
  lang="es"
></cal-it>
```

Use **HTML tag** in the generator if you want it to write this version. You can change an attribute after the component loads; the next link or download will use the new details.

> **What happens if the event moves?** Update your embed or HTML and new visitors get the new time. Entries already saved in someone's calendar are independent copies. The component doesn't send invitations, update attendees' calendars, or track RSVPs.

## Add your own actions

Already have a registration page, ticket link, or event details? Put it in the same menu. Use the HTML component and add an ordinary link with `slot="actions"`:

```html
<cal-it title="Open studio" start="2027-04-10"
        providers="google,ics" button="Event options">
  <a slot="actions" href="/events/open-studio/rsvp">RSVP for open studio</a>
  <a slot="actions" href="/events/open-studio">Read the event details</a>
</cal-it>
```

Your actions appear after the calendar choices, in the order you write them. Set `providers=""` for a custom-only menu; the event still needs a valid title and date. For an action that runs your own JavaScript, use `<button slot="actions" type="button">` and attach your handler as usual.

[Try the custom menu in the demo](https://oxhq.github.io/calit-now/#custom-actions) or open the [full HTML example](examples/component.html). The one-line quick embed takes event settings, not arbitrary HTML, so use the component when you need the slot.

## Event settings

These names work as HTML attributes or in the quick embed's URL fragment.

| Setting | What to enter |
| --- | --- |
| `title` | Required event name, as plain text. |
| `start`, `end` | A date (`2027-04-10`) or date and time (`2027-04-10T18:00`). See the examples below. |
| `timezone` | An IANA zone like `America/Tijuana`, for times without an offset. |
| `location`, `description` | Optional plain text. Line breaks are supported. |
| `lang` | English by default; use `es` or `es-MX` for Spanish. |
| `button` | Your own button label. The menu keeps the selected language. |
| `providers` | Comma-separated choices in the order you want. Default: `google,outlook,yahoo,ics`. |
| `uid` | Optional iCalendar identity like `talk-17@example.org`. Not a hosted event ID. |
| `sequence` | Optional nonnegative iCalendar revision. Requires an explicit `uid`. |
| `last-modified` | Optional ISO timestamp with an explicit offset, for iCalendar. |
| `url` | Optional canonical HTTP(S) URL written to the iCalendar file. |
| `status` | iCalendar status: `CONFIRMED` (default), `TENTATIVE`, or `CANCELLED`. Cancellation requires a `uid` and positive `sequence`. |

- **One day:** use `start="2027-04-10"` and leave out `end`.
- **Several days:** `end` is exclusive. April 10 through April 12 is `start="2027-04-10" end="2027-04-13"`. The generator handles this for you: choose April 12 as the last day.
- **Timed:** include both start and end. Add a named time zone or put `Z` or a numeric offset on each endpoint, such as `2027-04-10T18:00-07:00`. An explicit offset determines the instant. If a clock change makes a local time ambiguous or nonexistent, the button won't silently guess.

### Make it look like your site

Set CSS variables or target the component's exposed parts from your stylesheet:

```css
cal-it {
  --cal-it-accent: #1d4638;
  --cal-it-on-accent: white;
  --cal-it-radius: 999px;
}

cal-it::part(button) { font-family: inherit; }
cal-it::part(menu) { border-radius: .75rem; }
cal-it::part(option):hover { text-decoration: underline; }
```

Parts: `button`, `menu`, `option`, `error`. The picker works with Tab, Enter or Space, Arrow Down to reach the first choice, and Escape to close.

## Host it yourself

Download the standalone [HTML component](https://oxhq.github.io/calit-now/dist/cal-it.js), [quick embed](https://oxhq.github.io/calit-now/dist/cal-it.embed.js), or [headless module](https://oxhq.github.io/calit-now/dist/core.js) and serve it from your own site. Change the script URL in your snippet; keep the attributes or fragment. The demo's URLs follow the latest build. In production, pin an exact npm release or serve its files from your own versioned path.

Want to generate links or `.ics` files without rendering a button? The headless module works without a DOM. In Node, use an ES module project or save it as `core.mjs`.

```js
import { buildCalendarLinks, toICS } from './core.mjs';

const event = { title: 'Open studio', start: '2027-04-10' };
const { google, outlook, yahoo } = buildCalendarLinks(event);
const calendarFile = toICS(event);
```

Calendar links open the provider's event editor; they don't write the event directly. To export revisions, keep the same explicit `uid` and increase `sequence` when the event changes. Without a UID, the fallback is derived from event content and may change on edit. Neither reimporting a file nor using a provider link subscribes the visitor to changes; what happens on reimport depends on the calendar app.

## Examples and development

[HTML component with custom action](examples/component.html) · [Two independent embeds](examples/quick-embed.html) · [Headless export](examples/headless.mjs)

```sh
npm ci
npm test
npx playwright-core install chromium
npm run test:browser
```

The test command builds `dist/`. Serve the repo root over HTTP to open the HTML examples. `CALIT_BROWSER` can point the browser test at an existing Chrome or Chromium executable.

[MIT](LICENSE). Built on calendar-date and file-format work from [Calendarizer](https://github.com/garaekz/calendarizer).
