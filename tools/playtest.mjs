// node tools/playtest.mjs [shots-dir]  -> plays Episode 1 three times against `npm run dev`, once per choice, and checks every step
import { chromium } from 'playwright'; import { readFileSync, mkdirSync } from 'node:fs';
const URL_ = process.env.URL || 'http://localhost:5183/', dir = process.argv[2], ep = JSON.parse(readFileSync('public/episodes/ep1.json', 'utf8')); if (dir) mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=gl-egl', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
let bad = 0; const check = (ok, what) => { console.log(ok ? '  ok  ' : '  FAIL', what); if (!ok) bad++; };
for (const [n, id] of Object.keys(ep.choices).entries()) {
  const c = ep.choices[id], typed = n === 0, pg = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); pg.on('pageerror', e => { console.log('pageerror', e.message); bad++; });
  const state = () => pg.evaluate(() => __game.game.state), shot = name => dir && pg.screenshot({ path: `${dir}/${id}-${name}.jpg`, type: 'jpeg', quality: 85 });
  const to = async (want, skip = true) => { for (let i = 0; i < 120; i++) { if (await state() === want) return true; if (skip) await pg.keyboard.press('Space'); await pg.waitForTimeout(150); } return false; };
  console.log(id); await pg.goto(URL_); await pg.waitForFunction(() => window.__game?.game, null, { timeout: 90000 });
  check(await state() === 'ROAM' && await pg.textContent('#goaltext') === ep.objective, 'starts roaming with the objective'); await pg.waitForTimeout(500); await shot('1-roam');
  check(await pg.evaluate(() => __game.marker.on) && /\d+ मी/.test(await pg.textContent('#dist')), 'a marker is lit and its distance is shown');
  await pg.keyboard.down('KeyW'); const walked = await to('PROBLEM', false); await pg.keyboard.up('KeyW'); check(walked, 'walking into the marker starts the problem'); // he starts facing it
  check(!(await pg.evaluate(() => __game.marker.on)), 'the marker goes out once the story starts'); await pg.waitForTimeout(1500); await shot('2-problem');
  check((await pg.textContent('#sub')).startsWith(ep.problem[0]), 'subtitle shows the first line'); check(await to('ASK'), 'lines can be skipped');
  await pg.waitForSelector('#answer:not([hidden])', { timeout: 15000 }); await shot('3-ask');
  if (typed) { // no matcher on the server yet: a typed reply must fall back to the three buttons
    await pg.fill('#say', 'कुर्सियाँ वापस भेज दो'); await pg.keyboard.press('Enter'); await pg.waitForSelector('#choices:not([hidden])', { timeout: 8000 }); check(true, 'typed reply falls back to buttons'); await shot('4-buttons');
  } else { await pg.click('#more'); }
  await pg.click(`#choices button:nth-child(${n + 1})`); check(await to('CHANGE'), 'choice leads to the change');
  const s = await pg.evaluate(() => __game.game.save); check(s.layout === c.layout && s.scores.trust === 50 + c.scores.trust && s.scores.peace === 50 + c.scores.peace && s.file[0].mark === c.file, 'scores, layout and file come from the episode file');
  await pg.reload(); await pg.waitForFunction(() => window.__game?.game, null, { timeout: 90000 }); check(await state() === 'CHANGE', 'reload continues from the save');
  check(await pg.evaluate(() => __game.marker.on && Math.abs(__game.marker.pos.x - 5) < 0.01), 'a marker is lit at the tea stall'); await pg.waitForTimeout(400); await shot('4b-roam-to-tv');
  await pg.evaluate(() => __game.pos.set(5.0, 0.05, -2.8)); check(await to('BULLETIN', false), 'stepping into it starts the bulletin'); await pg.waitForTimeout(1200); await shot('5-bulletin');
  check(await to('SUMMARY'), 'bulletin leads to the summary'); await pg.waitForTimeout(300); await shot('6-summary');
  check((await pg.textContent('#summary')).includes(c.bulletin.headline), 'summary shows the headline'); await pg.keyboard.press('Enter'); check(await to('FREE', false), 'continue frees the player');
  await pg.context().close();
}
await b.close(); console.log(bad ? `${bad} problem(s)` : 'all good'); process.exit(bad ? 1 : 0);
