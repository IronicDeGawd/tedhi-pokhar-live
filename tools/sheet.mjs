// node tools/sheet.mjs out.jpg '[{"view":"face","open":0.6},...]' [cellW] [cellH] [cols]   -> contact sheet of stills
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const [out, json, w = '700', h = '700', cols = '2', q = ''] = process.argv.slice(2), jobs = JSON.parse(json);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: +w, height: +h } });
pg.on('console', m => { if (['error', 'warning'].includes(m.type())) console.log(m.type(), m.text().slice(0, 1500)); });
pg.on('pageerror', e => console.log('pageerror', e.message));
await pg.goto(`http://localhost:5199/?still=1&${q}`);
await pg.waitForFunction(() => document.title === 'done', null, { timeout: 60000 }).catch(e => console.log('timeout'));
await pg.addStyleTag({ content: 'nav{display:none!important}' });
const files = [];
for (const [i, j] of jobs.entries()) { await pg.evaluate(o => __render(o), j); const f = `/tmp/sh_${i}.png`; await pg.screenshot({ path: f }); files.push(f); }
await b.close();
writeFileSync('/tmp/sheet.py', `import sys\nfrom PIL import Image\nout,cols=sys.argv[1],int(sys.argv[2]); a=[Image.open(f).convert('RGB') for f in sys.argv[3:]]\nw,h=a[0].size; r=-(-len(a)//cols); s=Image.new('RGB',(w*cols,h*r))\nfor i,m in enumerate(a): s.paste(m,(i%cols*w,i//cols*h))\ns.save(out,quality=93)`);
execFileSync('python3', ['/tmp/sheet.py', out, cols, ...files]);
console.log('saved', out);
