// node tools/shot.mjs out.png "v=face&ry=0.4" [width] [height]
import { chromium } from 'playwright';
const [out, query = '', w = '900', h = '1200'] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: +w, height: +h } });
pg.on('console', m => { if (['error', 'warning'].includes(m.type())) console.log(m.type(), m.text().slice(0, 400)); });
pg.on('pageerror', e => console.log('pageerror', e.message));
await pg.goto(`http://localhost:5199/?still=1&${query}`);
await pg.waitForFunction(() => document.title === 'done', null, { timeout: 80000 }).catch(e => console.log('timeout', e.message));
await pg.screenshot({ path: out });
await b.close();
console.log('saved', out);
