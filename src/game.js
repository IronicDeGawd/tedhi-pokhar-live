// The chapters, one after another. Each one start to finish: walk, meet, hear the problem, answer, see what changed, hear what the village says.
// The plot lives in the episode files, and what one chapter does to the next in story.js. Nothing here, and no model, invents choices, scores or consequences.
import * as T from 'three';
import '@fontsource/khand/500.css'; import '@fontsource/khand/700.css';
import { speak, prepare } from './speak.js';
import { VOICE, lines } from './voices.js';
import { createTurns, answer } from './hear.js';
import { CHAPTERS, dueNow, markAt, nextOf, problemOf, sceneFor } from './story.js';

const $ = id => document.getElementById(id), el = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
const wait = ms => new Promise(ok => setTimeout(ok, ms)), KEY = 'tedhi-pokhar-save';
const NEWS = false; // DISABLED (2026-12-27): the TV bulletin. The owner wants the village's reaction to come from Pintu at the tea stall, not from a news channel. See also the TV in world.js.
const DEV_KEYS = new URLSearchParams(location.search).has('dev'); // `npm run dev` only: ?dev lets keys 1 2 3 answer while there is no speech server. Built games leave it out.
const TALK = ['PROBLEM', 'ASK', 'LISTEN', 'MATCH', 'CLARIFY', 'REACT'], TEA = [5.0, -2.8], HIS = [3.7, -2.8], MARK = { good: 'अच्छा', mixed: 'मिला-जुला', bad: 'ख़राब' };
// TEA is where the tea stall marker is, HIS is beside it: where you and Pintu stand when you get up from the bench. The stall's own floor cannot be walked onto.
const WORDS = { // [went down, went up]
  trust: ['गाँव का भरोसा थोड़ा घटा', 'गाँव का भरोसा थोड़ा बढ़ा'], money: ['पंचायत का पैसा थोड़ा कम हुआ', 'पंचायत के पास थोड़ा पैसा बढ़ा'], peace: ['दोनों खेमों में तनातनी बढ़ी', 'दोनों खेमों में थोड़ी शांति आई'],
};
const VIEW = { // the closing card: [name, low, in between, high]
  trust: ['गाँव का भरोसा', 'लोग अभी आप पर भरोसा नहीं करते', 'लोग अभी आपको परख रहे हैं', 'लोग आप पर भरोसा करने लगे हैं'],
  money: ['पंचायत का पैसा', 'पंचायत का हाथ थोड़ा तंग है', 'पैसा जितना था, उतना ही है', 'पंचायत के पास थोड़ा पैसा है'],
  peace: ['गाँव की शांति', 'दोनों खेमे खिंचे हुए हैं', 'दोनों खेमे अभी चुपचाप देख रहे हैं', 'दोनों खेमे फ़िलहाल शांत हैं'],
};
const band = score => score <= 45 ? 1 : score < 55 ? 2 : 3; // everyone starts at 50

// clock(): { day, hour, ready } - the village's day and hour, and whether a new chapter may begin just now. onScene(name): shows what an answer has done; resolves once it has been seen. onDay(day, hour): puts a saved game back on its day.
export async function createGame({ pintu, pal, pos, tv, stand, sit, marker, onLayout = () => {}, onMorning = () => {}, clock = () => ({ day: 1, hour: 6, ready: true }), onScene = async () => {}, onDay = () => {} }) {
  const eps = Object.fromEntries(await Promise.all(CHAPTERS.map(async id => [id, await (await fetch(`episodes/${id}.json`)).json()])));
  const fresh = () => ({ at: 'ROAM', ep: CHAPTERS[0], scores: { trust: 50, money: 50, peace: 50 }, file: [], choices: {}, layout: eps.ep1.startLayout, bulletin: null, late: 0 }); // layout: the chairs. late: whole days a chapter has been kept waiting
  let S = fresh(); try { const old = JSON.parse(localStorage.getItem(KEY)); if (old?.at === 'CHANGE' || old?.at === 'FREE') S = { ...fresh(), ...old }; } catch { /* no save, or saving is blocked */ }
  // A link for filming and for trying a chapter by hand: ?start=ep4&did=meeting,pump,search opens the game on the morning of that chapter with those answers given before it
  // (the first choice of a chapter where none is named). It takes the place of the save.
  { const q = new URLSearchParams(location.search), to = q.get('start'), k = CHAPTERS.indexOf(to); if (k > 0) { const did = (q.get('did') || '').split(','), s = { ...fresh(), at: 'FREE' };
    CHAPTERS.slice(0, k).forEach((id, i) => { const pick = eps[id].choices[did[i]] ? did[i] : Object.keys(eps[id].choices)[0], c = eps[id].choices[pick]; for (const n in s.scores) s.scores[n] = Math.min(100, Math.max(0, s.scores[n] + (c.scores[n] || 0))); s.file.push({ record: c.record, mark: c.file }); s.choices[id] = pick; s.layout = c.layout || s.layout; s.ep = id; });
    S = { ...s, day: eps[to].when.day, hour: Math.max(6, eps[to].when.hours[0] - 0.3) }; } }
  let ep = eps[S.ep] || eps.ep1, seen = false; prepare(lines(ep)); // every written line is ready before anyone speaks
  const save = () => { const { day, hour } = clock(); try { localStorage.setItem(KEY, JSON.stringify({ ...S, at: S.at === 'CHANGE' ? 'CHANGE' : 'FREE', ...(alive() ? { day, hour } : {}) })); } catch { /* play on without saving */ } }; // a chapter that has only been offered is offered again
  const alive = () => S.at === 'FREE' || S.ep !== 'ep1', today = () => clock().day - (S.late || 0); // alive: the first chapter is over and the village lives its days. today: the story's day, which waits for a chapter nobody has picked up
  const next = () => eps[nextOf(S.choices)] || null, due = e => { const c = clock(); return c.ready && dueNow(e, today(), c.hour); };
  const go = at => { S.at = at; }, near = (x, z, d) => Math.hypot(pos.x - x, pos.z - z) < d, waiting = [];
  const until = test => new Promise(ok => waiting.push({ test, ok }));
  const sub = $('sub'), goalEl = $('goal'), noteEl = $('note'), choices = $('choices'), sum = $('summary');
  const goal = t => { $('goaltext').textContent = t; goalEl.hidden = !t; }, note = t => { noteEl.textContent = t; noteEl.hidden = !t; };
  pal.ask = null; pal.offer = false; pal.mood = null;

  // ---- one spoken line: subtitle always, Bulbul's voice when the server has it, and any line can be skipped ----------------
  let skip = null;
  addEventListener('keydown', ev => { if (skip && (ev.code === 'Space' || ev.code === 'Enter') && !/^(INPUT|BUTTON)$/.test(ev.target.tagName)) { ev.preventDefault(); skip(); } });
  sub.addEventListener('click', () => skip?.());
  let before = null; // set by main.js: waits until nobody else is speaking
  async function say(who, text, mood) {
    const [voice, pace, name] = VOICE[who], face = who === 'pintu' ? pintu.face : null; let gone = false, live = null; await before?.();
    sub.replaceChildren(text, el('small', name)); sub.hidden = false; if (face) { pal.mood = mood; pal.ask = 'wait'; pal.manner.says(text); }
    const skipped = new Promise(ok => { skip = ok; });
    const voiced = speak(text, voice, pace).then(v => {
      if (gone) return v.stop(); live = v; if (face) { pal.ask = 'say'; face.voice = () => { const l = v.level(); return { open: 0.06 + 0.85 * l, wide: 0.4 * l }; }; } return v.done;
    }, () => { if (face && !gone) pal.ask = 'say'; return wait(1100 + text.length * 75); }); // no voice: he mouths it for about as long as it takes to read
    await Promise.race([voiced, skipped]); gone = true; live?.stop(); skip = null; if (face) { face.voice = null; pal.ask = null; } sub.hidden = true; await wait(220);
  }

  // ---- the player's turn: speaking is the only way to answer. The three options are plain text, there to be said aloud -------
  const devKey = ev => { const id = import.meta.env.DEV && DEV_KEYS && S.at === 'ASK' && /^Digit[1-9]$/.test(ev.code) && Object.keys(ep.choices)[ev.code[5] - 1]; return id ? { choice: id } : null; }, turns = createTurns({ note, keys: devKey });
  const options = () => $('list').replaceChildren(...Object.values(ep.choices).map(c => el('li', c.label)));
  async function ask() { pal.offer = true; pal.mood = 'doubtful'; const r = await turns.ask(go); pal.offer = false; return r; } // the recording
  // Whatever the server says, only an id from this episode's file is accepted. When it is half sure, Pintu asks "is this what you mean?" and the next recording answers that.
  async function hear() {
    options(); choices.hidden = false;
    for (let tries = 0, sure = null; ;) {
      const r = await ask(); if (r.choice) return r.choice;
      go('MATCH'); note('पिंटू सोच रहा है…'); let a; try { a = await answer(ep.id, r.blob, sure); } catch { note('आवाज़ नहीं पहुँची। फिर से बोलिए।'); continue; }
      if (!a.text) { note('कुछ सुनाई नहीं दिया। फिर से बोलिए।'); continue; }
      note(`आपने कहा: ${a.text}`); if (Object.hasOwn(ep.choices, a.choice)) return a.choice;
      go('CLARIFY'); const half = !sure && Object.hasOwn(ep.choices, a.maybe) && ep.choices[a.maybe].sure; sure = half ? a.maybe : null;
      if (half) { await say('pintu', half, 'doubtful'); continue; }
      await say('pintu', ep.clarify[tries++ % ep.clarify.length], 'doubtful');
    }
  }

  // ---- the tea stall TV: the same set, with this episode's headline and ticker painted over the bars ------------------------
  const cv = document.createElement('canvas'); cv.width = 860; cv.height = 670; const g = cv.getContext('2d'); let base = null, screen = null;
  async function paintTV(b) {
    if (!b || !tv) return; base ||= await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'textures/sign_tv.webp'; });
    await Promise.all([document.fonts.load('700 60px Khand', b.headline), document.fonts.load('500 40px Khand', b.ticker)]).catch(() => {});
    g.drawImage(base, 0, 0, 860, 670); g.textBaseline = 'middle';
    const line = (text, y, h, bg, fg, font, size) => { g.fillStyle = bg; g.fillRect(0, y, 860, h); do g.font = `${font} ${size}px Khand, sans-serif`; while (g.measureText(text).width > 804 && (size -= 2) > 20); g.fillStyle = fg; g.fillText(text, 28, y + h / 2 + 3); };
    line(b.headline, 492, 92, '#f5c518', '#1d1405', 700, 60); line(b.ticker, 584, 86, '#1b5596', '#ffffff', 500, 40); // a lighter blue than the printed sign: the colour grade crushes the original to black
    if (!screen) { screen = new T.CanvasTexture(cv); screen.colorSpace = T.SRGBColorSpace; screen.flipY = false; screen.anisotropy = tv.material.map?.anisotropy || 1; tv.material.map = screen; tv.material.needsUpdate = true; } screen.needsUpdate = true;
  }

  function summary(c, id) {
    const changed = el('ul'); if (c.changed) changed.append(el('li', c.changed));
    for (const k of Object.keys(WORDS)) if (c.scores[k]) changed.append(el('li', WORDS[k][c.scores[k] > 0 ? 1 : 0]));
    return card('आगे बढ़िए', el('h2', `कड़ी ${CHAPTERS.indexOf(ep.id) + 1}: ${ep.title}`), el('p', 'आपने चुना', 'k'), el('p', ep.choices[id].label), el('p', 'क्या बदला', 'k'), changed, el('p', 'आपकी सर्विस फ़ाइल में', 'k'), el('p', `${c.record} · ${MARK[c.file]}`));
  }
  // What the village thinks so far: every score as a bar and a sentence. It reads only the scores, so it works after any chapter.
  function closing() {
    const rows = Object.keys(VIEW).flatMap(k => {
      const bar = el('div', '', 'bar'), fill = el('i', ''), at = band(S.scores[k]); fill.style.width = `${S.scores[k]}%`; fill.className = ['low', 'mid', 'high'][at - 1]; bar.append(fill);
      return [el('p', VIEW[k][0], 'k'), bar, el('p', VIEW[k][at])];
    });
    const again = el('button', 'फिर से शुरू', 'ghost'); again.onclick = () => { try { localStorage.removeItem(KEY); } catch { /* nothing saved */ } location.reload(); };
    const e = next(), book = e ? [] : [el('p', 'आपकी सर्विस फ़ाइल', 'k'), ...S.file.map(f => el('p', `${f.record} · ${MARK[f.mark]}`))]; // after the last chapter the whole file is laid open
    const done = card('गाँव में घूमिए', el('h2', 'गाँव आपके बारे में क्या सोचता है'), ...rows, ...book, el('p', e ? `अगली कड़ी: ${e.title}` : 'कहानी पूरी हुई। गाँव यहीं है।', 'soon')); sum.append(again);
    if (!e || !alive() || e.when.day <= today()) return done; // after chapter 1 the next morning comes by itself
    const sleep = el('button', 'अगली सुबह तक सोइए', 'ghost'); sum.append(sleep); return Promise.race([done, new Promise(ok => { sleep.onclick = () => { sum.hidden = true; ok('sleep'); }; })]);
  }
  function waitingFor(e) { const days = e.when.day - today(), late = clock().hour >= e.when.hours[1]; return days <= 0 && !late ? 'गाँव में घूमिए · अगली कड़ी आज' : days <= 1 ? 'गाँव में घूमिए · अगली कड़ी कल' : 'गाँव में घूमिए'; }
  function card(label, ...parts) { // resolves when its button is pressed
    const next = el('button', label); sum.replaceChildren(...parts, next); sum.hidden = false; sum.scrollTop = 0; next.focus({ preventScroll: true });
    const from = performance.now(); return new Promise(ok => { next.onclick = () => { if (performance.now() - from < 500) return; sum.hidden = true; ok(); }; }); // a press meant to skip the last line must not close a card nobody has read
  }

  // Between two chapters you roam. When the next one is due its marker lights; if you let its hours go by, it is there again the next day.
  async function offered(e) {
    if (e.id === 'ep1') { goal(e.objective); marker.set(...e.marker); await until(() => near(...e.marker, marker.radius)); marker.hide(); return e.marker; }
    for (;;) {
      let text = ''; await until(() => { const t = waitingFor(e); if (t !== text) goal(text = t); return due(e); });
      ep = e; S.ep = e.id; go('ROAM'); prepare(lines(e)); if (e.marker === 'pintu') await wait(8000); // he says that he is on strike before he says why
      const at = markAt(e.marker, pal.pos), reach = e.marker === 'pintu' ? 1.7 : marker.radius; goal(e.objective); marker.set(...at); let here = false; await until(() => (here = near(...at, reach)) || !due(e)); marker.hide(); if (here) return at;
      go('FREE');
    }
  }
  let deed = null; // what Nikhil's own hands do while Pintu takes in the answer: "act" of a choice, one of ACTS
  async function play() {
    for (onLayout(S.layout); S.at === 'CHANGE' || next();) {
      if (S.at !== 'CHANGE') {
        const at = await offered(next()); ep = next(); S.ep = ep.id; // the marker has been reached
        go('PROBLEM'); goal(''); if (ep.marker === 'pintu') stand(pos.x, pos.z); else stand(...at); for (const l of problemOf(ep, S)) await say('pintu', l, 'warm');
        go('ASK'); await say('pintu', ep.ask, 'doubtful');
        const id = await hear(), c = ep.choices[id]; turns.close(); choices.hidden = true;
        go('REACT'); deed = c.act || null; await say('pintu', c.react, 'surprised'); deed = null; note(''); if (ep.after) await say('pintu', ep.after, 'warm'); pal.mood = null;
        for (const k of Object.keys(S.scores)) S.scores[k] = Math.min(100, Math.max(0, S.scores[k] + (c.scores[k] || 0)));
        S.file.push({ record: c.record, mark: c.file }); S.choices[ep.id] = id; if (ep.startLayout) S.layout = c.layout; S.bulletin = c.bulletin; go('CHANGE'); seen = false; save();
      }
      if (ep.startLayout) onLayout(S.layout); if (NEWS) await paintTV(S.bulletin);
      const id = S.choices[ep.id], c = ep.choices[id];
      if (c.then && !seen) { // what your answer has done, on the same day: go and see it, then go and hear about it
        const shown = onScene(sceneFor(c.then.event, S)), at = markAt(c.then.marker, pal.pos); goal(c.then.goal); marker.set(...at); await until(() => near(...at, marker.radius)); marker.hide(); await shown; seen = true;
      }
      goal('पिंटू के साथ चाय की दुकान चलिए'); marker.set(...TEA); await until(() => near(TEA[0], TEA[1], marker.radius)); marker.hide();
      if (NEWS) { go('BULLETIN'); goal(''); await say('anchor', `${c.bulletin.headline}। ${c.bulletin.ticker}।`); }
      go('GOSSIP'); goal(''); sit(); for (const [i, l] of c.gossip.entries()) await say('pintu', l, i ? 'worried' : 'warm'); pal.mood = null; // first the good news, then the bad
      go('SUMMARY'); await summary(c, id); go('CARD'); const first = ep.id === 'ep1', then = await closing(); stand(...TEA, HIS); go('FREE'); if (first || then === 'sleep') await onMorning(save); else save(); // after the first chapter it is the next morning; after the others the day goes on, unless you sleep
    }
    goal('गाँव में घूमिए');
  }
  onLayout(S.layout); if (S.at === 'FREE' || S.ep !== 'ep1') onDay(S.day || 2, S.hour ?? 7.55); // the saved village is set up behind the title screen. A save without a day is from before the days were kept: the morning after chapter 1

  return {
    saved: S.at !== 'ROAM',
    begin(over) { if (over) { S = fresh(); ep = eps.ep1; prepare(lines(ep)); onDay(1, 6); try { localStorage.removeItem(KEY); } catch { /* nothing saved */ } } play().catch(e => console.error('episode', e)); }, // from the title screen
    set before(f) { before = f; }, get state() { return S.at; }, get save() { return S; }, keep() { if (S.at === 'CHANGE' || (alive() && ['FREE', 'ROAM'].includes(S.at))) save(); }, // keep: something small changed, like the purse. Before the first decision nothing is saved
    get shot() { return TALK.includes(S.at) ? 'talk' : S.at === 'BULLETIN' ? 'tv' : ['GOSSIP', 'SUMMARY', 'CARD'].includes(S.at) ? 'tea' : null; }, // the fixed camera for this moment, if any
    get joined() { return alive() || S.at !== 'ROAM'; }, // once you have met, Pintu walks with you
    get alive() { return alive(); }, get day() { return today(); }, get deed() { return deed; },
    get strike() { return alive() && !S.choices.ep4 && !!S.choices.ep3 && (S.at === 'FREE' ? due(eps.ep4) : S.ep === 'ep4'); }, // Pintu stands with folded arms until chapter 4 has its answer
    // A night has gone by. While a chapter that was due has no answer, the story stays on its day: the weather moves on, the wedding and the letter do not.
    night() { if (!alive()) return; const e = next(); if (e && today() - 1 >= e.when.day) S.late = (S.late || 0) + 1; if (S.at === 'FREE' || S.at === 'ROAM' || S.at === 'CHANGE') save(); },
    turns, note, get episode() { return ep.id; }, // the same button and microphone serve free talk, see converse.js
    update() { turns.update(); for (let i = waiting.length - 1; i >= 0; i--) if (waiting[i].test()) waiting.splice(i, 1)[0].ok(); },
  };
}
