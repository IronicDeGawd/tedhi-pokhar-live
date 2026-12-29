// node tools/chaptertest.mjs [shots-dir]  -> plays all the chapters three times against `npm run dev`, so that every one of their three choices is heard, shown and remembered. The village's days are wound forward by hand.
// Each run is cut in three, each part starting from the save the one before would have left, and the nine parts go side by side in pages of one browser.
// NODRAW=1 needs no graphics card. ONLY=1 plays one of the three runs (1, 2 or 3), PART=2 only that part of it. The rules behind it are checked without a browser in storytest.mjs, and chapter 1 in detail in playtest.mjs.
import { chromium } from 'playwright'; import { readFileSync, mkdirSync, existsSync } from 'node:fs'; import { voiceFile } from '../src/voices.js'; import { CHAPTERS, MARKS, afterOn, problemOf, sceneFor, versionsOf, weddingFor } from '../src/story.js'; import { EVENTS, WEDDING } from '../src/events.js';
const URL_ = process.env.URL || 'http://localhost:5183/', dir = process.argv[2], nodraw = !!process.env.NODRAW, CUTS = [0, 2, 5, CHAPTERS.length], eps = Object.fromEntries(CHAPTERS.map(id => [id, JSON.parse(readFileSync(`public/episodes/${id}.json`, 'utf8'))])); if (dir) mkdirSync(dir, { recursive: true });
const gpu = nodraw ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [process.env.VULKAN ? '--use-angle=vulkan' : '--use-angle=gl-egl', ...(process.env.VULKAN ? ['--enable-features=Vulkan'] : []), '--enable-gpu', '--ignore-gpu-blocklist'];
const b = await chromium.launch({ args: ['--use-gl=angle', ...gpu, '--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--disable-renderer-backgrounding', '--disable-background-timer-throttling'] });
let bad = 0; const pickOf = (run, id) => Object.keys(eps[id].choices)[(run + CHAPTERS.indexOf(id)) % 3]; // over three runs, each choice of each chapter once
const add = (s, id, pick) => { const c = eps[id].choices[pick]; for (const k in s.scores) s.scores[k] = Math.min(100, Math.max(0, s.scores[k] + (c.scores[k] || 0))); s.file.push({ record: c.record, mark: c.file }); s.choices[id] = pick; s.layout = c.layout || s.layout; return s; };

async function play(run, part) {
  const out = [`run ${run + 1}, part ${part + 1}`], say = (...a) => out.push(a.join(' ')), check = (ok, what) => { say(ok ? '  ok  ' : '  FAIL', what, process.env.TIMES ? `[${((performance.now() - from) / 1000).toFixed(1)}]` : ''); if (!ok) bad++; };
  const pg = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), from = performance.now(); let choice = null, asked = 0, sent = '';
  try {
    pg.on('pageerror', e => { say('pageerror', e.message); bad++; }); pg.on('console', m => { if (m.type() === 'error' && /^episode/.test(m.text())) { say(m.text()); bad++; } });
    await pg.route('**/api/health', r => r.fulfill({ json: { hear: true, match: true, speak: true } })); await pg.route('**/api/answer*', r => { sent = r.request().url(); return r.fulfill({ json: { text: 'ठीक है', choice } }); });
    await pg.route('**/api/speak', r => { const { text, speaker, pace } = r.request().postDataJSON(); if (existsSync(`public/${voiceFile(text, speaker, pace)}`)) asked++; return r.fulfill({ status: 503, json: {} }); });
    if (nodraw) await pg.addInitScript(() => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const real = WebGL2RenderingContext.prototype[k]; WebGL2RenderingContext.prototype[k] = function (...a) { if (window.__draw) return real.apply(this, a); }; } });
    if (part) { const past = CHAPTERS.slice(0, CUTS[part]), s = { at: 'FREE', ep: past.at(-1), scores: { trust: 50, money: 50, peace: 50 }, file: [], choices: {}, late: run === 1 ? 1 : 0 }; for (const id of past) add(s, id, pickOf(run, id)); Object.assign(s, { day: eps[s.ep].when.day + 1 + s.late, hour: 7.55 }); await pg.addInitScript(s => { if (!sessionStorage.seeded) { sessionStorage.seeded = 1; localStorage.setItem('tedhi-pokhar-save', JSON.stringify(s)); } }, s); }

    const shot = async name => { if (!dir) return; if (nodraw) await pg.evaluate(() => new Promise(ok => { window.__draw = true; requestAnimationFrame(() => requestAnimationFrame(ok)); })); await pg.screenshot({ path: `${dir}/${run + 1}-${name}.jpg`, type: 'jpeg', quality: 85, timeout: 60000 }); if (nodraw) await pg.evaluate(() => { window.__draw = false; }); };
    const state = () => pg.evaluate(() => __game.game.state), save = () => pg.evaluate(() => structuredClone(__game.game.save)), when = (f, a, ms = 15000) => pg.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false);
    const to = async (want, skip = true, tries = 300) => { for (let i = 0; i < tries; i++) { if (await state() === want) return true; if (skip) await pg.keyboard.press('Space'); await pg.waitForTimeout(60); } return false; };
    const put = (x, z) => pg.evaluate(([x, z]) => { const G = __game; G.pos.set(x, G.floor(x, z) ?? 0.05, z); }, [x, z]), forward = s => pg.evaluate(s => { const G = __game; window.__t ||= 5000; for (let i = 0; i < s * 30; i++) G.village(window.__t += 1 / 30, 1 / 30); }, s);
    const day = (d, h) => pg.evaluate(([d, h]) => { const G = __game; G.folk.day = d; G.folk.hour = h; G.village(window.__t = (window.__t || 5000) + 1 / 30, 1 / 30); G.folk.jump(h); }, [d, h]); // the day by the calendar, late chapters included
    const who = name => pg.evaluate(n => { const G = __game, E = G.events, off = Object.keys(G.folk.plus || {}).map(id => G.folk.all.get(id)).filter(b => !b.arrived); return `${E.now === n ? '' : ` (now: ${E.now})`}${off.map(b => ` (${b.id} at ${b.pos.x.toFixed(1)}, ${b.pos.z.toFixed(1)}, to ${b.goal?.map(v => v.toFixed(1))})`).join('')}`; }, name); // empty when that is what is happening and nobody is missing
    const start = async () => { // from the title. The villagers' scenes are noted but only really spoken in one chapter: a scene is most of a minute long
      await pg.waitForSelector('#play', { timeout: 90000 }); await pg.click('#play'); await pg.waitForSelector('#load', { state: 'detached', timeout: 15000 }); await when(() => __game.folk.all.size === 9, null, 60000);
      if (nodraw && !dir) await pg.evaluate(() => { const G = __game; G.stage.composer.render = () => { G.scene.updateMatrixWorld(); G.camera.updateMatrixWorld(); }; }); // nobody looks at these frames, and nine pages share one graphics process
      await pg.evaluate(() => { window.__told = []; window.__subs = []; const G = __game, E = G.events, tell = E.tell, s = document.getElementById('sub'); G.crash.plan = () => {}; G.crash.clean(); /* the crash is played in playtest.mjs */ E.tell = n => { window.__told.push(n); return window.__speak ? tell(n) : new Promise(ok => { const t = setInterval(() => { if (!window.__hold) { clearInterval(t); ok(); } }, 50); }); }; /* the scene lasts until the test has looked at it */ new MutationObserver(() => { const t = s.firstChild?.textContent; if (!s.hidden && t && window.__subs.at(-1) !== t) window.__subs.push(t); }).observe(s, { childList: true, attributes: true }); });
    };
    await pg.goto(URL_ + '?fixed&q=0'); await start(); const L = () => pg.evaluate(() => __game.game.save.late || 0);

    for (const id of CHAPTERS.slice(CUTS[part], CUTS[part + 1])) {
      const ep = eps[id], pick = pickOf(run, id), c = ep.choices[pick], next = eps[CHAPTERS[CHAPTERS.indexOf(id) + 1]]; say(` ${id}: ${pick}`); const before = await save();
      if (ep.when) {
        if (id === 'ep2' && run === 1) { await day(2, 17); await pg.evaluate(() => __game.morning()); check(await pg.evaluate(() => __game.folk.day === 3 && __game.game.day === 2 && !__game.events.now?.startsWith('wed_')), 'let a chapter wait and the story waits a day with it, the wedding too'); }
        const D = ep.when.day + await L(); await day(D, ep.when.hours[0] - 0.4); await forward(0.2); await pg.waitForTimeout(150); check(await when(() => !__game.marker.on, null, 3000), 'before its hour there is no marker'); if (id === 'ep4') await put(1.5, 3); // where Pintu will be standing on strike
        await day(D, ep.when.hours[0] + 0.1); check(await when(() => __game.marker.on && __game.game.state === 'ROAM', null, 20000) && await pg.textContent('#goaltext') === ep.objective, `its marker lights on day ${D}, with the objective`); await shot(`${id}-0-marker`);
        if (id === 'ep3') check(await pg.evaluate(() => !__game.folk.all.get('mallika').out && !__game.folk.all.get('mallika').person.root.visible), 'Mallika is nowhere to be seen'); if (id === 'ep4') check(await pg.evaluate(() => __game.events.strike), 'Pintu is on strike');
      }
      // ---- the problem and the answer
      const at = await pg.evaluate(() => [__game.marker.pos.x, __game.marker.pos.z]); if (typeof ep.marker === 'string' && ep.marker !== 'pintu') check(Math.hypot(at[0] - MARKS[ep.marker][0], at[1] - MARKS[ep.marker][1]) < 0.01, `at the ${ep.marker}`);
      await pg.evaluate(() => { window.__subs = []; }); await put(...at); check(await to('PROBLEM', false), 'walking into it starts the problem'); await pg.waitForTimeout(700); const gap = await pg.evaluate(() => Math.hypot(__game.pos.x - __game.pal.pos.x, __game.pos.z - __game.pal.pos.z)); check(gap > 0.6 && gap < 2.6, `Pintu stands in front of you (${gap.toFixed(1)} m)`); await shot(`${id}-1-problem`);
      const clock = await pg.evaluate(() => __game.folk.hour); await to('ASK'); await pg.waitForSelector('#talk:not([hidden])', { timeout: 15000 }); if (ep.when) check(await pg.evaluate(() => __game.folk.hour) - clock < 0.02, 'the clock waits while he talks'); // before the first evening nothing depends on the hour
      const heard = await pg.evaluate(() => window.__subs), wanted = [...problemOf(ep, before), ep.ask]; check(wanted.every(l => heard.includes(l)), `he says all of it${wanted.length > ep.problem.length + 1 ? ', and remembers what you did before' : ''}`); const shown = await pg.textContent('#choices'); check(Object.values(ep.choices).every(o => shown.includes(o.label)), 'the three options can be read');
      choice = pick; await pg.keyboard.down('Space'); await pg.waitForTimeout(900); await pg.keyboard.up('Space'); check(await to('CHANGE') && sent.includes(`episode=${id}`), 'a spoken answer is taken');
      const s = await save(), want = add(structuredClone(before), id, pick); check(JSON.stringify([s.choices, s.scores, s.file]) === JSON.stringify([want.choices, want.scores, want.file]), 'the scores and the file are written down');
      if (id === 'ep3') { await pg.reload(); await start(); check(await state() === 'CHANGE' && (await save()).ep === 'ep3' && await pg.evaluate(d => __game.folk.day === d, ep.when.day + s.late), 'a reload goes on in the same chapter, on the same day'); }
      // ---- what it has done, seen at once
      if (c.then) {
        const name = sceneFor(c.then.event, s), line = versionsOf(name, s.choices), aloud = id === 'ep2' && run === 0; await pg.evaluate(on => { window.__speak = on; window.__hold = true; }, aloud); check(await when(goal => document.getElementById('goaltext').textContent === goal, c.then.goal, 5000), `you are sent to see it: ${name}`);
        await put(...(MARKS[c.then.marker] || at)); await forward(80); /* the test jumps to the marker, so people get no head start: some have 130 m to walk, the last 75 m of it in your sight */ const w = await who(name); check(!w, `everyone is there${w}`); await shot(`${id}-2-${name}`); if (name === 'found') check(await pg.evaluate(() => __game.folk.all.get('mallika').person.root.visible), 'and so is Mallika');
        check(await when(line => window.__told.some(n => line.includes(n)), line), 'and they speak'); await pg.evaluate(() => { window.__hold = false; }); check(await when(() => !__game.events.story, null, 90000), `and are done${aloud ? ', with every line spoken' : ''}`); await pg.evaluate(() => { window.__speak = false; });
      }
      // ---- the tea stall, the file, the card
      check(await when(() => __game.marker.on && Math.abs(__game.marker.pos.x - 5) < 0.01, null, 30000), 'then on to the tea stall'); await put(5.0, -2.8); check(await to('GOSSIP', false), 'and the gossip'); check(await to('SUMMARY') && (await pg.textContent('#summary')).includes(c.record), 'the summary shows the entry'); await shot(`${id}-3-summary`);
      await pg.waitForTimeout(600); await pg.keyboard.press('Enter'); await to('CARD', false); await pg.waitForTimeout(600); const text = await pg.textContent('#summary'), last = await save(); check(next ? text.includes(next.title) : last.file.every(f => text.includes(f.record)), next ? 'the card names the next chapter' : 'the last card lays the whole service file open'); await shot(`${id}-4-card`);
      const was = await pg.evaluate(() => __game.folk.day), sleep = pg.locator('#summary button', { hasText: 'सोइए' }), beds = await sleep.count(); if (beds) await sleep.click(); else await pg.click('#summary button'); await to('FREE', false);
      if (id === 'ep1' || beds) check(await when(d => __game.folk.day === d + 1 && document.getElementById('veil').hidden, was), `the next morning comes${beds ? ' when you sleep' : ''}`); else check(!next, 'and there is no next morning to wait for');
      // ---- what comes back on a later day, before the next chapter begins
      const l = await L(), order = (d, h) => d * 24 + h, a = ep.when ? order(ep.when.day, ep.when.hours[0]) : 0, z = next ? order(next.when.day, next.when.hours[0]) : 1e9;
      const back = Array.from({ length: 9 }, (_, i) => i + 1).flatMap(d => [...afterOn(d, last.choices), ...(d === WEDDING && last.choices.ep2 ? [weddingFor(last.choices, last.scores.peace, last.layout)] : [])].map(n => [d, n])).filter(([d, n]) => { const o = order(d, EVENTS[n].hours[0]); return o >= a && o < z; });
      for (const [d, n] of back) {
        const E = EVENTS[n], h = E.hours[0] + 0.15; await put(E.at[0] + 0.5, E.at[1] + 2.5); await pg.evaluate(() => { window.__told = []; }); await day(d + l, h); await forward(1); await pg.evaluate(h => __game.folk.jump(h), h); await forward(24); const w = await who(n), said = await when(l => window.__told.some(n => l.includes(n)), versionsOf(n, last.choices), 4000);
        check(!w && said, `day ${d}: ${n}${w}${said ? '' : ' (not a word)'}`); await shot(`${id}-5-${n}`);
      }
    }
    if (CUTS[part + 1] === CHAPTERS.length) {
      check(await pg.evaluate(() => !__game.marker.on && __game.game.state === 'FREE') && await pg.textContent('#goaltext') === 'गाँव में घूमिए', 'the story is told, and the village stays open'); const done = await save(); await pg.reload(); await start(); await pg.waitForTimeout(500);
      check(await state() === 'FREE' && JSON.stringify((await save()).choices) === JSON.stringify(done.choices) && !(await pg.evaluate(() => __game.marker.on)), 'and a saved game that is over stays over');
    }
    check(asked === 0, 'no recorded line asked the voice service');
  } catch (e) { check(false, `stopped: ${e.message.split('\n')[0]}`); }
  await pg.context().close(); return [`${out[0]} (${Math.round((performance.now() - from) / 1000)} s)`, ...out.slice(1)].join('\n');
}
const parts = [0, 1, 2].filter(run => !process.env.ONLY || +process.env.ONLY === run + 1).flatMap(run => [0, 1, 2].filter(k => !process.env.PART || +process.env.PART === k + 1).map(k => play(run, k).then(text => console.log(text))));
await Promise.all(parts); await b.close(); console.log(bad ? `${bad} problem(s)` : 'all good'); process.exit(bad ? 1 : 0);
