import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../', import.meta.url));
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

test('generator handoff opens a public unsaved Studio draft', { skip: !process.env.CALIT_BROWSER }, async () => {
  const server = createServer(async (request, response) => {
    try {
      const requested = decodeURIComponent((request.url || '/').split('?')[0]);
      const relative = requested === '/dist/cal-it.js' || requested === '/dist/core.js' || requested === '/dist/cal-it.embed.js'
        ? join(root, 'dist', requested.split('/').pop())
        : join(root, 'site', requested === '/' ? 'index.html' : requested.slice(1));
      const safe = normalize(relative);
      if (!safe.startsWith(normalize(root))) throw Error('path');
      response.writeHead(200, { 'content-type': mime[extname(safe)] || 'application/octet-stream' });
      response.end(await readFile(safe));
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ executablePath: process.env.CALIT_BROWSER });
  try {
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${server.address().port}/#generator`);
    const draft = page.locator('#studio-draft');
    await draft.waitFor({ state: 'visible' });
    const href = await draft.getAttribute('href');
    const url = new URL(href);
    assert.equal(url.pathname, '/start-event');
    const params = new URLSearchParams(url.hash.slice('#button?'.length));
    assert.deepEqual([...params.keys()].sort(), ['end', 'location', 'start', 'timezone', 'title']);
    assert.equal(params.get('title'), 'Open studio night');
    assert.equal(params.get('location'), 'Studio 04, Tijuana');
    assert.equal(params.get('timezone'), 'America/Tijuana');
    assert.equal(params.get('start'), '2027-10-17T01:00:00.000Z');
    assert.equal(params.get('end'), '2027-10-17T03:00:00.000Z');
    assert.equal(params.has('attendees'), false);
    assert.equal(params.has('destination'), false);
    await page.getByRole('checkbox', { name: 'All-day event' }).check();
    const allDay = new URLSearchParams(new URL(await draft.getAttribute('href')).hash.slice('#button?'.length));
    assert.equal(allDay.get('start'), '2027-10-16');
    assert.equal(allDay.get('end'), '2027-10-17');
    await page.getByRole('textbox', { name: 'Event name' }).fill('');
    assert.equal(await draft.isVisible(), false);
    assert.equal(await draft.getAttribute('href'), null);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});
