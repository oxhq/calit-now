// Regenerate the static sharing card from the real hero, styles and font.
import {chromium} from 'playwright-core';
import {fileURLToPath} from 'node:url';
const origin=process.env.LANDING_ORIGIN||'http://127.0.0.1:18188';
if(!['127.0.0.1','localhost','[::1]'].includes(new URL(origin).hostname)) throw Error('Use a local landing preview');
const browser=await chromium.launch({channel:process.env.CHROME_BIN ? undefined : 'chrome',executablePath:process.env.CHROME_BIN});
try {
 const page=await browser.newPage({viewport:{width:1200,height:630},colorScheme:'light'});
 await page.goto(origin);await page.evaluate(()=>document.fonts.ready);
 await page.addStyleTag({content:'.shell{width:calc(100% - 100px)}.mast{border:0}.top{min-height:104px}nav,.actions,.stages,.paper-rule,.devband,footer,.proof-label{display:none}.hero{min-height:470px;gap:35px;padding-block:15px}.proof{padding:20px}.demo-note,.demo-action,.plan-strip{display:none}.demo-card{margin-top:18px}.lede{max-width:38ch;font-size:20px}.logo{font-size:38px}h1{font-size:80px}.hero .eyebrow{font-size:14px}'});
 await page.screenshot({path:fileURLToPath(new URL('./public/assets/share.png',import.meta.url))});
} finally{await browser.close()}
