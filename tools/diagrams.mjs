// node tools/diagrams.mjs  -> draws the diagrams in specs/architecture.md as pictures, specs/img/architecture-N.png (needs internet for mermaid)
import { chromium } from 'playwright'; import { readFileSync, mkdirSync } from 'node:fs';
const src = [...readFileSync('specs/architecture.md', 'utf8').matchAll(/```mermaid\n([\s\S]*?)```/g)].map(m => m[1]); mkdirSync('specs/img', { recursive: true });
const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1500, height: 1200 }, deviceScaleFactor: 1.5 }); await pg.setContent('<body style="margin:0;background:#fff"><div id="d" style="display:inline-block;padding:24px"></div>');
await pg.addScriptTag({ url: 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js' });
for (const [i, s] of src.entries()) {
  await pg.evaluate(async ([s, i]) => { mermaid.initialize({ startOnLoad: false, theme: 'neutral', themeVariables: { fontSize: '17px', fontFamily: 'Arial, sans-serif' }, flowchart: { useMaxWidth: false } }); document.getElementById('d').innerHTML = (await mermaid.render('m' + i, s)).svg; }, [s, i]);
  await pg.locator('#d').screenshot({ path: `specs/img/architecture-${i + 1}.png` });
}
await b.close(); console.log(src.length, 'diagrams drawn');
