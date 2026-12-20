// Local browser verification only. Set CHROME_BIN to an installed Chromium executable.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright-core';
const origin = process.env.LANDING_ORIGIN || 'http://127.0.0.1:18188';
if (!['127.0.0.1','localhost','[::1]'].includes(new URL(origin).hostname)) throw Error('Run against a local preview');
const out = process.env.SCREENSHOT_DIR;
if (out) await mkdir(out, {recursive:true});
const browser = await chromium.launch({channel:process.env.CHROME_BIN ? undefined : 'chrome', executablePath: process.env.CHROME_BIN});
const snaps = [];
try {
for (const width of [320,390,768,1024,1440]) for (const colorScheme of ['light','dark']) {
 const context = await browser.newContext({viewport:{width,height:width > 800 ? 930 : 844},colorScheme,reducedMotion:'reduce'});
 const page = await context.newPage(), problems = [], failed = [];
 page.on('console', m => { if(m.type()==='error') problems.push(m.text()); });
 page.on('pageerror', e => problems.push(e.message));
 page.on('requestfailed', r => failed.push(r.url()));
 page.on('response', r => {if(r.status() >= 400) failed.push(r.url());});
 const response = await page.goto(origin); assert.equal(response.status(),200); await page.evaluate(() => document.fonts.ready);
 assert.equal(await page.locator('main h1').textContent(),'Plans changed.Who’s in?');
 assert.equal(await page.locator('main').count(),1);
 assert.equal(await page.locator('a[href="https://app.calit.now/pricing"]').count(),4);
assert.equal(await page.locator('a[href="https://docs.calit.now/getting-started/availability"]').count(),1);
 assert.equal(await page.locator('a[href="/privacy"]').count(),1);
 assert.equal(await page.locator('a[href="/terms"]').count(),1);
 assert.match(await page.locator('#plans-title').innerText(),/Free to publish/);
 assert.match(await page.locator('.plan-strip').innerText(),/set up calendar invitations on Free/);
 assert.ok(await page.evaluate(()=>document.fonts.check('800 100px Barlow')));
 const overflowing = await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(n=>n.getClientRects().length && n.getBoundingClientRect().right > innerWidth + 1).map(n=>n.tagName+'.'+n.className));
 assert.deepEqual(overflowing,[],width+'px: '+overflowing.join(', '));
 for(const link of await page.locator('a[href^="#"]').evaluateAll(es=>es.map(e=>e.hash))) assert.equal(await page.locator(link).count(),1);
 const capture = async (name,opts={})=>{ if(!out) return; const file=out+'/'+name+'-'+width+'-'+colorScheme+'.png'; await page.screenshot({path:file,...opts});snapshotsPush(file); };
 const snapshotsPush = file => snaps.push(file);
 if([390,1440].includes(width)) {await capture('hero'); await capture('full',{fullPage:true});}
 await page.keyboard.press('Tab'); assert.equal(await page.locator(':focus').textContent(),'Skip to content'); await page.keyboard.press('Enter');
 for(const label of ['Review change','Guest view','Outcomes']){
  const button = page.getByRole('tab',{name:label,exact:true}); await button.click();
  assert.equal(await button.getAttribute('aria-selected'),'true');
 }
 await page.getByRole('tab',{name:'Guest view',exact:true}).click();
 await page.getByRole('button',{name:'Yes, keep my place',exact:true}).click();
 assert.match(await page.locator('.demo-result').innerText(),/Maya confirmed/);
 await page.getByRole('tab',{name:'Outcomes',exact:true}).click();
 const verifyCounts = async expected => {
  const counts = (await page.locator('.outcome-list b').allTextContents()).map(Number);
  assert.deepEqual(counts, expected);
  assert.equal(counts.reduce((a, b) => a + b), 60);
 };
 await verifyCounts([43,8,5,4]);
 for(const [choice, note] of [['Sat, Oct 17','One seat left'], ['Mon, Oct 19','now full'], [null, 'declined']]) {
  await page.getByRole('button',{name:/Reset example/}).click();
  await verifyCounts([42,8,6,4]);
  await page.getByRole('button',{name:/Reply as Maya/}).click();
  if(choice) {
   await page.getByRole('button',{name:'Choose another session'}).click();
   await page.getByRole('button',{name:new RegExp(choice)}).click();
  } else await page.getByRole('button',{name:'I can’t attend'}).click();
  await page.getByRole('button',{name:/See organizer totals/}).click();
  assert.ok((await page.locator('.demo-outcome').innerText()).includes(note));
  await verifyCounts(choice ? [42,9,5,4] : [42,8,5,5]);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
 }
 await page.keyboard.press('ArrowLeft');
 assert.equal(await page.getByRole('tab',{name:'Guest view'}).getAttribute('aria-selected'),'true');
 const theme = page.getByRole('button',{name:colorScheme==='light'?'Use dark mode':'Use light mode'});
 await theme.click();assert.equal(await page.locator('html').getAttribute('data-mode'),colorScheme==='light'?'dark':'light');
 await page.reload();assert.equal(await page.locator('html').getAttribute('data-mode'),colorScheme==='light'?'dark':'light');
 const sample = JSON.parse(await page.locator('.codepane pre').textContent());assert.equal(sample.attendees[0].rsvp,true);assert.ok(sample.attendees[0].email.endsWith('.test'));
 assert.deepEqual(problems,[]);assert.deepEqual(failed,[]);await context.close(); console.log('PASS',width,colorScheme);
}
const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:320,height:650}});
const page=await context.newPage();await page.goto(origin);
assert.equal(await page.locator('.demo-tabs').isVisible(),false);assert.equal(await page.locator('.proof-label').textContent(),'Illustrative demo');
assert.ok(await page.getByRole('link',{name:'Create an account'}).isVisible());await context.close();
console.log('PASS static / JavaScript disabled. Screenshots:',snaps.length);
} finally {await browser.close();}
