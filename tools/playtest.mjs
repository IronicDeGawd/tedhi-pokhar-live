// node tools/playtest.mjs [shots-dir]  -> plays Episode 1 three times against `npm run dev`, once per choice, and checks every step
import { chromium } from 'playwright'; import { readFileSync, mkdirSync } from 'node:fs';
const URL_ = process.env.URL || 'http://localhost:5183/', dir = process.argv[2], ep = JSON.parse(readFileSync('public/episodes/ep1.json', 'utf8')); if (dir) mkdirSync(dir, { recursive: true });
// NODRAW=1 needs no graphics card: the story runs at full speed on the processor and the 3D picture is only drawn for screenshots
const nodraw = !!process.env.NODRAW, gpu = nodraw ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [process.env.VULKAN ? '--use-angle=vulkan' : '--use-angle=gl-egl', ...(process.env.VULKAN ? ['--enable-features=Vulkan'] : []), '--enable-gpu', '--ignore-gpu-blocklist'];
const b = await chromium.launch({ args: ['--use-gl=angle', ...gpu,'--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
let bad = 0; const check = (ok, what) => { console.log(ok ? '  ok  ' : '  FAIL', what); if (!ok) bad++; };
for (const [n, id] of Object.keys(ep.choices).entries()) {
  if (process.env.ONLY && process.env.ONLY !== id) continue; // ONLY=keep plays one choice, so the three can run side by side
  const c = ep.choices[id], pg = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); let server = null, sent = null;
  await pg.route('**/api/answer*', r => { const q = r.request(); sent = { url: q.url(), type: q.headers()['content-type'] || '', size: q.postDataBuffer()?.length || 0 }; return r.fulfill(server || { status: 503, json: {} }); }); // stands in for the speech server
  let asked = 0; await pg.route('**/api/speak', r => { asked++; return r.fulfill({ status: 503, json: {} }); }); // every line in an episode has its own file, so nobody should ask for a voice
  pg.on('pageerror',e => { console.log('pageerror', e.message); bad++; });
  if (nodraw) await pg.addInitScript(() => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const real = WebGL2RenderingContext.prototype[k]; WebGL2RenderingContext.prototype[k] = function (...a) { if (window.__draw) return real.apply(this, a); }; } });
  const state = () => pg.evaluate(() => __game.game.state), shot = async name => {
    if (!dir) return; if (nodraw) await pg.evaluate(() => new Promise(ok => { window.__draw = true; requestAnimationFrame(() => requestAnimationFrame(ok)); }));
    await pg.screenshot({ path: `${dir}/${id}-${name}.jpg`, type: 'jpeg', quality: 85, timeout: 60000 }); if (nodraw) await pg.evaluate(() => { window.__draw = false; });
  };
  const to = async (want, skip = true) => { for (let i = 0; i < 120; i++) { if (await state() === want) return true; if (skip) await pg.keyboard.press('Space'); await pg.waitForTimeout(150); } return false; };
  const title = () => pg.waitForSelector('#play', { timeout: 90000 }), press = async (b = '#play') => { await title(); await pg.click(b); await pg.waitForSelector('#load', { state: 'detached', timeout: 15000 }); };
  await pg.route('**/api/health', r => r.fulfill(n === 0 ? { status: 503, json: {} } : { json: { hear: true, match: true, speak: true } }));
  console.log(id); await pg.goto(URL_ + (n === 2 ? '?dev' : '')); await title(); await pg.waitForTimeout(400); await shot('0-title');
  check(await pg.isHidden('#anew') && !(await pg.evaluate(() => __game.marker.on)), 'the title screen waits, with nothing to continue');
  check(await pg.isVisible('#warn') === (n === 0), n === 0 ? 'it says when the speech server is down' : 'no warning when the speech server is up'); await press();
  check(await state() === 'ROAM' && await pg.textContent('#goaltext') === ep.objective, 'starts roaming with the objective'); await pg.waitForTimeout(500); await shot('1-roam');
  check(await pg.evaluate(() => __game.marker.on) && /\d+ मी/.test(await pg.textContent('#dist')), 'a marker is lit and its distance is shown');
  await pg.keyboard.down('KeyW'); const walked = await to('PROBLEM', false); await pg.keyboard.up('KeyW'); check(walked, 'walking into the marker starts the problem'); // he starts facing it
  check(!(await pg.evaluate(() => __game.marker.on)), 'the marker goes out once the story starts'); await pg.waitForTimeout(1500); await shot('2-problem');
  if (n === 1) { await pg.keyboard.press('Space'); const late = await pg.evaluate(() => new Promise(ok => { const real = AudioBufferSourceNode.prototype.start, sub = document.getElementById('sub'), first = sub.textContent; let shown = 0; const look = setInterval(() => { if (!sub.hidden && sub.textContent !== first) { shown ||= performance.now(); } }, 5); AudioBufferSourceNode.prototype.start = function (...a) { AudioBufferSourceNode.prototype.start = real; clearInterval(look); ok(shown ? performance.now() - shown : 0); return real.apply(this, a); }; setTimeout(() => ok(9999), 5000); })); check(late < 150, `the voice starts with the subtitle (${Math.round(late)} ms)`); } else
  check((await pg.textContent('#sub')).startsWith(ep.problem[0]), 'subtitle shows the first line'); check(await to('ASK'), 'lines can be skipped');
  const ready = () => pg.waitForSelector('#talk:not([hidden])', { timeout: 15000 }), noted = async t => { try { await pg.waitForFunction(t => document.getElementById('note').textContent.includes(t), t, { timeout: 9000 }); return true; } catch { return false; } };
  const hold = async (ms = 900) => { await pg.keyboard.down('Space'); await pg.waitForTimeout(ms); await pg.keyboard.up('Space'); };
  await ready(); await shot('3-ask');
  if (n === 0) { // everything that can go wrong, by keyboard, before an answer that is understood
    check(await pg.evaluate(() => !document.querySelector('#choices button, #choices a, #turn input')) && (await pg.textContent('#choices')).includes(c.label), 'the options are plain text');
    await pg.keyboard.press('Digit1'); await pg.waitForTimeout(300); check(await state() === 'ASK', 'number keys do nothing without ?dev');
    await pg.evaluate(() => { const m = navigator.mediaDevices, real = m.getUserMedia.bind(m); m.getUserMedia = async () => { m.getUserMedia = real; throw new DOMException('no', 'NotAllowedError'); }; });
    await hold(200); check(await noted('अनुमति') && await state() === 'ASK', 'a refused microphone is explained and the chapter waits');
    await hold(150); check(await noted('दबाकर'), 'a tap is not an answer');
    server = { status: 502, json: { error: 'down' } }; await hold(); check(await noted('नहीं पहुँची') && await state() === 'ASK', 'a server failure asks again'); await ready();
    server = { json: { text: '', choice: null } }; await hold(); check(await noted('सुनाई नहीं'), 'silence asks again'); await ready();
    server = { json: { text: 'मौसम अच्छा है', choice: 'unclear' } }; await hold(); check(await noted('मौसम') && await to('CLARIFY', false), 'an unknown choice is never accepted'); await shot('4-clarify'); check(await to('ASK'), 'he asks again'); await ready();
    server = { json: { text: 'वापस भेज दो', choice: id } }; await pg.keyboard.down('Space'); check(await to('LISTEN', false), 'holding Space listens'); check(await pg.waitForFunction(() => +/scaleX\((.*)\)/.exec(document.getElementById('level').style.transform)?.[1] > 0.05, null, { timeout: 4000 }).then(() => true, () => false), 'the level bar follows the voice'); await pg.waitForTimeout(500); await shot('4-listen'); await pg.keyboard.up('Space');
    check(sent?.type.startsWith('audio/') && sent.size > 500 && sent.url.includes(`episode=${ep.id}`), `the recording is sent (${sent?.type}, ${sent?.size} bytes)`);
  } else if (n === 1) { // by the on-screen button
    await pg.evaluate(() => { AudioBufferSourceNode.prototype.start = () => {}; }); // the sound stalls and never reports its end
    server = { json: { text: 'मैं यहीं सो जाऊँगा', choice: id } }; await pg.hover('#talk'); await pg.mouse.down(); await pg.waitForTimeout(900); await pg.mouse.up();
    check(await to('CHANGE', false), 'the story goes on by itself when the sound stalls');
  } else await pg.keyboard.press(`Digit${n + 1}`); // by the ?dev keys
  check(await to('CHANGE'), 'the answer leads to the change');
  const s = await pg.evaluate(() => __game.game.save); check(s.layout === c.layout && s.scores.trust === 50 + c.scores.trust && s.scores.peace === 50 + c.scores.peace && s.file[0].mark === c.file, 'scores, layout and file come from the episode file');
  await pg.reload(); await title(); check(await pg.isVisible('#anew') && (await pg.textContent('#play')).includes('जारी'), 'with a save the title offers both continue and start again'); await press(); check(await state() === 'CHANGE', 'continue goes on from the save');
  check(await pg.waitForFunction(() => __game.marker.on && Math.abs(__game.marker.pos.x - 5) < 0.01, null, { timeout: 5000 }).then(() => true, () => false), 'a marker is lit at the tea stall');
  await pg.evaluate(() => { __game.pos.set(0.62, 0.05, 6.53); }); await pg.keyboard.down('KeyW'); await pg.waitForTimeout(3500); const gap = await pg.evaluate(() => Math.hypot(__game.pos.x - __game.pal.pos.x, __game.pos.z - __game.pal.pos.z)); await shot('4b-walking'); await pg.keyboard.up('KeyW');
  check(gap > 0.4 && gap < 2.2, `Pintu walks with you (${gap.toFixed(1)} m away)`);
  await pg.evaluate(() => __game.pos.set(5.0, 0.05, -2.8)); check(await to('GOSSIP', false), 'stepping into it starts the talk at the tea stall'); check((await pg.textContent('#sub')).startsWith(c.gossip[0]), 'Pintu tells what the village says about this choice');
  await pg.waitForTimeout(1200); check(await pg.evaluate(() => Math.hypot(__game.pos.x - __game.pal.pos.x, __game.pos.z - __game.pal.pos.z)) < 1.2 && await pg.evaluate(() => __game.me.actor.seat !== null && __game.pintu.actor.seat !== null) && await pg.isHidden('#map'), 'they sit together, and the map is out of the way'); await shot('5-gossip');
  check(await to('SUMMARY'), 'the talk leads to the summary'); await pg.waitForTimeout(600); await shot('6-summary');
  check((await pg.textContent('#summary')).includes(c.record), 'summary shows the service file entry'); await pg.keyboard.press('Enter'); check(await to('CARD', false), 'then the closing card');
  const bars = await pg.$$eval('#summary .bar i', a => a.map(i => i.style.width).join()), want = ['trust', 'money', 'peace'].map(k => `${50 + c.scores[k]}%`).join();
  check(bars === want, `the closing card shows the scores (${bars})`); await pg.waitForTimeout(600); await shot('7-closing');
  await pg.keyboard.press('Enter'); check(await to('FREE', false), 'continue frees the player');
  await pg.waitForTimeout(300); check(await pg.evaluate(() => __game.me.actor.seat === null && __game.floor(__game.pos.x, __game.pos.z) !== null) && await pg.isVisible('#map'), 'they are back on their feet, with the map'); check(asked === 0, 'no known line asked the voice service');
  await pg.waitForFunction(() => __game.folk.all.size === 6 && __game.folk.day > 1 && document.getElementById('veil').hidden, null, { timeout: 60000 }); check(await pg.evaluate(() => __game.folk.hour >= 7.5 && __game.folk.hour < 9), 'the next morning comes');
  const after = await pg.evaluate(() => { const G = __game; let t = 50, S = null; for (let i = 0; i < 60 * 30 && !G.crash.hit; i++) { G.village(t += 1 / 30, 1 / 30); S ||= G.folk.all.get('shivnath').mood; } for (let i = 0; i < 60; i++) G.village(t += 1 / 30, 1 / 30); return { mood: S, crash: !!G.crash.hit, mess: G.props.spill.on }; });
  check(id === 'keep' ? after.mood === 'calm' && !after.crash && !after.mess : after.mood === 'annoyed' && after.crash && after.mess, id === 'keep' ? 'Shivnath is content, and Mallika stays calm' : 'Shivnath is insulted, Mallika bolts and Raju ends up in the tea stall'); await shot('8-morning');
  const later = await pg.evaluate(() => { const G = __game; let t = 200; const run = (hour, s) => { G.folk.hour = hour; for (let i = 0; i < s * 30; i++) G.village(t += 1 / 30, 1 / 30); return { rain: G.sky.state.rain, lamp: G.sky.lights[0].intensity, sun: G.stage.sun.intensity, wet: G.sky.state.wet, gupta: G.folk.all.get('gupta').place }; }; return { noon: run(12, 4), wet: run(14, 25), night: run(20.2, 20) }; });
  check(!later.noon.rain && later.noon.sun === 4.7 && later.wet.rain === 1 && later.wet.wet > 0.9 && later.wet.gupta === 'stall_dry', 'it rains that afternoon, and people run for the tea stall'); check(!later.night.rain && later.night.lamp > 5 && later.night.sun < 1.5, 'and at night the lamps are on'); await shot('9-night');
  const thirst = await pg.evaluate(() => { const G = __game; let t = 400; const run = (day, hour, s) => { G.folk.day = day; G.folk.hour = hour; let flow = 0, angle = [9, -9]; for (let i = 0; i < s * 30; i++) { G.village(t += 1 / 30, 1 / 30); if (i > 30) flow = Math.max(flow, G.water.flow); /* the first second still holds water from the run before */ angle = [Math.min(angle[0], G.water.angle), Math.max(angle[1], G.water.angle)]; } return { flow, swing: angle[1] - angle[0], line: G.water.line, girdhari: G.folk.all.get('girdhari').doing, load: G.folk.all.get('savitri').load }; }; const works = run(6, 6.2, 30), dry = run(3, 6.2, 52), carry = (G.folk.day = 6, run(6, 8, 21)); return { works, dry, carry }; });
  check(thirst.works.flow > 0.8 && thirst.works.swing > 0.4 && !thirst.works.line, 'on a good morning the handle moves and water comes'); check(thirst.carry.load, 'and Savitri Devi walks home with a full pot'); check(thirst.dry.flow < 0.4 && thirst.dry.line && thirst.dry.girdhari === 'argue', 'on a dry morning there is a line of pots and a quarrel');
  const work = await pg.evaluate(() => { const G = __game; let t = 700; const at = (hour, id) => { G.folk.day = 6; G.folk.jump(hour); for (let i = 0; i < 60; i++) G.village(t += 1 / 30, 1 / 30); const b = G.folk.all.get(id); return `${b.place} ${b.arrived} ${b.person.actor.act?.name}`; }; return [at(10, 'girdhari'), at(10, 'gupta'), at(11.2, 'raju'), at(16, 'savitri'), G.places.swing > 0.2].join(', '); });
  check(work === 'stall true brew, tent_house true count, repair true mend, mandir true pray, true', `everyone is at work: tea, chairs, the wheel, and a prayer with the bell (${work})`);
  const days = await pg.evaluate(kept => { const G = __game; let t = 900; const look = (day, hour) => { G.folk.day = day; G.folk.hour = hour; G.village(t += 1 / 30, 1 / 30); G.folk.jump(hour); for (let i = 0; i < 90; i++) G.village(t += 1 / 30, 1 / 30); const E = G.events, all = Object.keys(E.now ? G.folk.plus : {}).every(id => G.folk.all.get(id).arrived); return `${E.now}${all ? '' : ' (someone is missing)'}${E.poles.visible ? '+poles' : ''}${E.snack.visible ? '+plate' : ''}${E.lantern.visible ? '+lantern' : ''}`; };
    return [...(kept ? [look(2, 10), look(3, 11.5), look(4, 12)] : [look(2, 17.8), look(3, 11.5), look(3, 16.2), look(4, 11.5)]), look(4, 17.5), look(5, 19.6), G.sky.lights[1].intensity === 0].join(', '); }, id === 'keep');
  check(days === (id === 'keep' ? 'poles+poles, pen+poles, no, ' : 'camps, bill, defend, strike, ') + 'pakora+plate, ghost+lantern, true', `the days after bring their own events (${days})`);
  const wed = await pg.evaluate(() => { const G = __game, W = G.wedding, E = G.events; let t = 1200; const run = s => { for (let i = 0; i < s * 30; i++) G.village(t += 1 / 30, 1 / 30); }, look = () => { run(0.1); G.folk.jump(G.folk.hour); run(3); return `${E.now} ${Object.keys(G.folk.plus).every(id => G.folk.all.get(id).arrived)} ${W.tent.visible}`; };
    G.folk.day = 3; G.folk.hour = 12; run(0.1); const noon = W.tent.visible; G.folk.hour = 18.2; const eve = look(), lit = G.sky.lights[0].position.x < -4; const was = G.pos.clone(), s = G.folk.all.get('shivnath').pos; G.pos.set(s.x + 1.2, 0.05, s.z); let does = null; for (let i = 0; i < 40; i++) does = W.join(1 / 30, true); const act = does?.act || null;
    E.fixed = 'wed_mud'; G.folk.hour = 18.2; const mud = look(); G.pos.set(1.95, 0.05, 8.72); let pushed = 0; while (W.stuck && pushed < 20) { W.join(1 / 30, true); pushed += 1 / 30; } run(6); const out = `${E.now} ${W.car.position.z.toFixed(1)}`; E.fixed = null; G.folk.day = 4; G.folk.hour = 9; run(0.2); G.pos.copy(was); return { noon, eve, lit, act, mud, pushed: +pushed.toFixed(1), out, gone: !W.tent.visible && !W.car.visible, stuck: W.stuck }; });
  check(wed.noon && wed.eve === `${{ keep: 'wed_good', meeting: 'wed_dry' }[id] || 'wed_split'} true true` && wed.lit && wed.act === (id === 'keep' ? 'dance' : null), `the wedding this village has earned (${wed.eve}, you ${wed.act || 'only watch'})`); check(wed.mud === 'wed_mud true true' && wed.pushed >= 3.9 && wed.pushed < 6 && wed.out === 'wed_late 3.1' && wed.gone && wed.stuck, `the groom's car comes out when you push (${wed.pushed} s, ${wed.out})`);
  if (n === 1) { // "start again" lives on the closing card: play from the save up to it once more
    await pg.evaluate(() => { const k = 'tedhi-pokhar-save', s = JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify({ ...s, at: 'CHANGE' })); });
    await pg.reload(); await press(); await pg.waitForFunction(() => __game.marker.on); await pg.evaluate(() => __game.pos.set(5.0, 0.05, -2.8));
    await to('SUMMARY'); await pg.waitForTimeout(600); await pg.keyboard.press('Enter'); await to('CARD', false); await Promise.all([pg.waitForNavigation(), pg.click('#summary .ghost')]);
    await title(); check(await pg.isHidden('#anew') && await state() === 'ROAM' && await pg.evaluate(() => __game.game.save.scores.trust === 50), 'start again clears the save');
  }
  if (n === 2) { // and from the title screen
    await pg.reload(); await press('#anew'); check(await state() === 'ROAM' && await pg.evaluate(() => __game.marker.on && __game.game.save.scores.trust === 50 && !localStorage.getItem('tedhi-pokhar-save')), 'start again on the title begins from scratch');
    check(await pg.textContent('#goaltext') === ep.objective, 'with the first objective');
  }
  await pg.context().close();
}
await b.close(); console.log(bad ? `${bad} problem(s)` : 'all good'); process.exit(bad ? 1 : 0);
