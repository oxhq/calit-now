import './dist/cal-it.js';
import { normalizeEvent } from './dist/core.js';

// The snippet is pasted into someone else's website, never relative to this page.
const assets = 'https://oxhq.github.io/calit-now/dist/';
const byId = id => document.getElementById(id);
const form = byId('event-form');
const allDay = byId('all-day');
const start = byId('start');
const end = byId('end');
const previewSlot = byId('preview-button');
const code = byId('code');
const copy = byId('copy');
const studioDraft = byId('studio-draft');
let mode = 'quick';
let current = null;
let storedHours = ['18:00', '20:00'];

const htmlAttr = value => String(value).replace(/[&<>"']/g, c => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[c]).replace(/[\r\n\t]/g, c => '&#' + c.charCodeAt(0) + ';');
function snippet(values) {
  if (mode === 'quick') {
    const fragment = new URLSearchParams(values);
    return '<script src="' + htmlAttr(assets + 'cal-it.embed.js#' + fragment.toString()) + '"></script>';
  }
  const attrs = Object.entries(values).map(([key, value]) => '  ' + key + '="' + htmlAttr(value) + '"');
  return '<script type="module" src="' + assets + 'cal-it.js"></script>\n<cal-it\n' + attrs.join('\n') + '\n></cal-it>';
}
function nextDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw Error('Choose an end date.');
  const day = new Date(value + 'T00:00:00Z');
  day.setUTCDate(day.getUTCDate() + 1);
  return day.toISOString().slice(0,10);
}
function readInput() {
  const values = {title:byId('event-title').value.trim(),start:start.value,end:end.value};
  if (!values.title) throw Error('Give your event a title.');
  if (!values.start || !values.end) throw Error('Choose both a start and an end.');
  if (allDay.checked) {
    if (end.value < start.value) throw Error('The last day must be on or after the first day.');
    // The human-facing field is inclusive; calendar standards use an exclusive end.
    values.end = nextDate(end.value);
  } else {
    values.timezone = byId('zone').value.trim();
    if (!values.timezone) throw Error('Enter an IANA time zone, such as America/Tijuana.');
  }
  for (const key of ['location','description','button','lang']) {
    const value = form.elements.namedItem(key).value.trim();
    if (value && !(key === 'lang' && value === 'en')) values[key] = value;
  }
  return values;
}
function presentSnippet() {
  byId('quick').setAttribute('aria-pressed', String(mode === 'quick'));
  byId('html').setAttribute('aria-pressed', String(mode === 'html'));
  byId('mode-help').textContent = mode === 'quick'
    ? 'Paste the script where the button should appear, inside the page body.'
    : 'Load the module once. Repeat just the <cal-it> tag for additional events.';
  code.textContent = current ? snippet(current) : 'Fix the event details above to generate a snippet.';
  copy.disabled = !current;
  studioDraft.hidden = !current;
  if (current) {
    const normalized = normalizeEvent(current);
    const params = new URLSearchParams({
      title: current.title,
      timezone: current.timezone || 'UTC',
      start: current.timezone ? normalized.from : current.start,
      end: current.timezone ? normalized.to : current.end,
    });
    for (const key of ['location', 'description']) if (current[key]) params.set(key, current[key]);
    studioDraft.href = 'https://app.calit.now/start-event#button?' + params.toString();
  } else studioDraft.removeAttribute('href');
  byId('copy-status').textContent = '';
}
function render() {
  try {
    const values = readInput();
    const normalized = normalizeEvent(values);
    const zone = normalized.allDay ? 'UTC' : values.timezone;
    const first = new Date(normalized.from);
    const format = opts => new Intl.DateTimeFormat('en-US', {timeZone:zone, ...opts}).format(first);
    byId('month').textContent = format({month:'short'}).toUpperCase();
    byId('day').textContent = format({day:'numeric'});
    byId('preview-title').textContent = values.title;
    byId('preview-time').textContent = normalized.allDay
      ? (start.value === end.value ? start.value : start.value + ' to ' + end.value) + ' · all day'
      : format({month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}) + ' · ' + zone;
    const tag = document.createElement('cal-it');
    for (const [key, value] of Object.entries(values)) tag.setAttribute(key, value);
    previewSlot.replaceChildren(tag);
    current = values;
    byId('error').hidden = true;
    byId('preview-card').hidden = false;
  } catch (error) {
    current = null;
    previewSlot.replaceChildren();
    byId('preview-card').hidden = true;
    byId('error').textContent = error.message || 'Check the event title, dates, and time zone.';
    byId('error').hidden = false;
  }
  presentSnippet();
}
function toggleAllDay() {
  const dates = [start.value.slice(0,10), end.value.slice(0,10)];
  if (allDay.checked) storedHours = [start.value.slice(11) || '18:00', end.value.slice(11) || '20:00'];
  [start,end].forEach((input,i) => {
    input.type = allDay.checked ? 'date' : 'datetime-local';
    input.value = dates[i] && (dates[i] + (allDay.checked ? '' : 'T' + storedHours[i]));
  });
  document.querySelector('label[for=end]').textContent = allDay.checked ? 'Last day (included)' : 'Ends';
  byId('zone-field').hidden = allDay.checked;
  byId('zone').disabled = allDay.checked;
}
allDay.addEventListener('input', toggleAllDay);
form.addEventListener('input', render);
form.addEventListener('submit', event => event.preventDefault());
for (const name of ['quick','html']) byId(name).addEventListener('click', () => { mode = name; presentSnippet(); });
copy.addEventListener('click', async () => {
  if (!current) return;
  const value = code.textContent;
  try {
    await navigator.clipboard.writeText(value);
    byId('copy-status').textContent = 'Copied to clipboard.';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(code);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    byId('copy-status').textContent = 'Snippet selected. Use your device’s Copy command.';
  }
});
const zones = new Set(['UTC','America/Tijuana','America/Mexico_City','America/Los_Angeles','America/New_York','Europe/London','Europe/Madrid','Asia/Tokyo']);
for (const zone of Intl.supportedValuesOf?.('timeZone') ?? []) zones.add(zone);
for (const zone of zones) {
  const option = document.createElement('option');
  option.value = zone;
  byId('zones').append(option);
}
render();
