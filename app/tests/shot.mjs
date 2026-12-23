// node tests/shot.mjs outdir name=route[@selectorToScroll] ... ; sizes via SIZES=1440x900,390x844
import { chromium } from 'playwright-core';
const [dir, ...list] = process.argv.slice(2), b = await chromium.launch({ executablePath: process.env.CHROME });
for (const s of (process.env.SIZES || '1440x900').split(',')) { const [w, h] = s.split('x').map(Number), p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => console.log('ERR', e.message));
  for (const a of list) { const m = a.match(/^([^=]+)=([^@]*)(?:@(.*))?$/); await p.goto('about:blank'); await p.goto((process.env.URL || 'http://localhost:5134/') + '#/' + m[2]); await p.waitForSelector('main[data-ready]'); if (m[3]) await p.evaluate(q => document.querySelector(q).scrollIntoView({ behavior: 'instant' }), m[3]); await p.waitForTimeout(900); await p.screenshot({ path: `${dir}/${m[1]}-${w}.png`, fullPage: !!process.env.FULL }); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 0) console.log(m[1], w, 'overflows by', o); } }
await b.close();
