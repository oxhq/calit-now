import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeEvent } from '../src/core.js';
import { studioDraftHref } from '../site/handoff.js';

test('Studio handoff contains only the public event fields accepted by #button?', () => {
  const input = {
    title: 'Room change', timezone: 'America/Tijuana', start: '2027-04-15T16:00', end: '2027-04-15T17:00',
    location: 'Studio 04', description: 'Bring a notebook',
    destination: 'do-not-copy', attendees: ['guest@example.test'], meeting_url: 'secret',
  };
  const href = studioDraftHref(input, normalizeEvent(input));
  const url = new URL(href);
  assert.equal(url.origin + url.pathname, 'https://app.calit.now/start-event');
  assert.deepEqual([...url.hash.slice('#button?'.length).split('&').map(pair => pair.split('=')[0]).sort()],
    ['description', 'end', 'location', 'start', 'timezone', 'title']);
  assert.equal(url.hash.includes('destination'), false);
  assert.equal(url.hash.includes('attendees'), false);
  assert.equal(url.hash.includes('meeting_url'), false);
  const fields = new URLSearchParams(url.hash.slice('#button?'.length));
  assert.equal(fields.get('start'), '2027-04-15T23:00:00.000Z');
  assert.equal(fields.get('end'), '2027-04-16T00:00:00.000Z');
});

test('all-day handoff keeps date-only values and UTC timezone', () => {
  const input = {title: 'All day', start: '2027-04-15', end: '2027-04-16'};
  const url = new URL(studioDraftHref(input, normalizeEvent(input)));
  const params = new URLSearchParams(url.hash.slice('#button?'.length));
  assert.equal(params.get('timezone'), 'UTC');
  assert.equal(params.get('start'), '2027-04-15');
  assert.equal(params.get('end'), '2027-04-16');
});
