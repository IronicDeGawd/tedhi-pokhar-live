// One episode, start to finish: walk, meet, hear the problem, answer, see what changed, hear what the village says.
// The plot lives in the episode file. Nothing here, and no model, invents choices, scores or consequences.
import * as T from 'three';
import '@fontsource/khand/500.css'; import '@fontsource/khand/700.css';
import { speak, prepare } from './speak.js';
import { VOICE, lines } from './voices.js';
import { createMic, answer } from './hear.js';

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

export async function createGame({ pintu, pal, pos, tv, stand, sit, marker, onLayout = () => {}, onMorning = () => {} }) {
  const ep = await (await fetch('episodes/ep1.json')).json(); prepare(lines(ep)); // every written line is ready before anyone speaks
  const fresh = () => ({ at: 'ROAM', scores: { trust: 50, money: 50, peace: 50 }, file: [], choices: {}, layout: ep.startLayout, bulletin: null });
  let S = fresh(); try { const old = JSON.parse(localStorage.getItem(KEY)); if (old?.at === 'CHANGE' || old?.at === 'FREE') S = old; } catch { /* no save, or saving is blocked */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* play on without saving */ } };
  const go = at => { S.at = at; }, near = (x, z, d) => Math.hypot(pos.x - x, pos.z - z) < d, waiting = [];
  const until = test => new Promise(ok => waiting.push({ test, ok }));
  const sub = $('sub'), goalEl = $('goal'), noteEl = $('note'), talk = $('talk'), meter = $('level'), choices = $('choices'), sum = $('summary');
  const goal = t => { $('goaltext').textContent = t; goalEl.hidden = !t; }, note = t => { noteEl.textContent = t; noteEl.hidden = !t; };
  pal.ask = null; pal.offer = false; pal.mood = null;

  // ---- one spoken line: subtitle always, Bulbul's voice when the server has it, and any line can be skipped ----------------
  let skip = null;
  addEventListener('keydown', ev => { if (skip && (ev.code === 'Space' || ev.code === 'Enter') && !/^(INPUT|BUTTON)$/.test(ev.target.tagName)) { ev.preventDefault(); skip(); } });
  sub.addEventListener('click', () => skip?.());
  async function say(who, text, mood) {
    const [voice, pace, name] = VOICE[who], face = who === 'pintu' ? pintu.face : null; let gone = false, live = null;
    sub.replaceChildren(text, el('small', name)); sub.hidden = false; if (face) { pal.mood = mood; pal.ask = 'wait'; }
    const skipped = new Promise(ok => { skip = ok; });
    const voiced = speak(text, voice, pace).then(v => {
      if (gone) return v.stop(); live = v; if (face) { pal.ask = 'say'; face.voice = () => { const l = v.level(); return { open: 0.06 + 0.85 * l, wide: 0.4 * l }; }; } return v.done;
    }, () => { if (face && !gone) pal.ask = 'say'; return wait(1100 + text.length * 75); }); // no voice: he mouths it for about as long as it takes to read
    await Promise.race([voiced, skipped]); gone = true; live?.stop(); skip = null; if (face) { face.voice = null; pal.ask = null; } sub.hidden = true; await wait(220);
  }

  // ---- the player's turn: speaking is the only way to answer. The three options are plain text, there to be said aloud -------
  const mic = createMic(), ids = Object.keys(ep.choices); let turn = null, recording = false;
  $('list').append(...ids.map(id => el('li', ep.choices[id].label)));
  talk.addEventListener('pointerdown', ev => { ev.preventDefault(); talk.setPointerCapture(ev.pointerId); turn?.hold(); });
  for (const type of ['pointerup', 'pointercancel']) talk.addEventListener(type, () => turn?.release());
  talk.addEventListener('contextmenu', ev => ev.preventDefault()); // a long press on a phone is a hold, not a menu
  addEventListener('keydown', ev => { if (!turn) return; if (ev.code === 'Space') { ev.preventDefault(); if (!ev.repeat) turn.hold(); } else if (import.meta.env.DEV && DEV_KEYS && /^Digit[1-9]$/.test(ev.code) && ids[ev.code[5] - 1]) turn.end({ choice: ids[ev.code[5] - 1] }); });
  addEventListener('keyup', ev => { if (ev.code === 'Space') turn?.release(); }); addEventListener('blur', () => turn?.release());

  function ask() { // resolves with the recording
    pal.offer = true; pal.mood = 'doubtful'; talk.hidden = false; go('ASK');
    return new Promise(ok => {
      let held = false, busy = false, from = 0, timer = 0;
      const end = r => { clearTimeout(timer); turn = null; recording = false; talk.hidden = true; talk.classList.remove('on'); pal.offer = false; ok(r); };
      const release = async () => {
        held = false; if (!recording) return; recording = false; busy = true; clearTimeout(timer); talk.classList.remove('on');
        const long = performance.now() - from >= 400, blob = await mic.stop(); busy = false; if (!turn) return;
        if (long && blob.size) end({ blob }); else { go('ASK'); note('बटन दबाकर रखिए और बोलिए'); }
      };
      const hold = async () => {
        if (held || busy) return; held = true;
        try { await mic.open(); } catch { held = false; note('माइक नहीं मिला। ब्राउज़र में माइक की अनुमति दीजिए, फिर दबाकर बोलिए।'); return; }
        if (recording || !turn) return; if (!held) return note('माइक तैयार है। दबाकर रखिए और बोलिए'); // they let go to press "Allow"
        mic.start(); recording = true; from = performance.now(); note(''); talk.classList.add('on'); go('LISTEN'); timer = setTimeout(release, 12000);
      };
      turn = { hold, release, end };
    });
  }
  // Whatever the server says, only an id from this episode's file is accepted.
  async function hear() {
    choices.hidden = false;
    for (let tries = 0; ;) {
      const r = await ask(); if (r.choice) return r.choice;
      go('MATCH'); note('पिंटू सोच रहा है…'); let a; try { a = await answer(ep.id, r.blob); } catch { note('आवाज़ नहीं पहुँची। फिर से बोलिए।'); continue; }
      if (!a.text) { note('कुछ सुनाई नहीं दिया। फिर से बोलिए।'); continue; }
      note(`आपने कहा: ${a.text}`); if (Object.hasOwn(ep.choices, a.choice)) return a.choice;
      go('CLARIFY'); await say('pintu', ep.clarify[tries++ % ep.clarify.length], 'doubtful');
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
    return card('आगे बढ़िए', el('h2', `कड़ी 1: ${ep.title}`), el('p', 'आपने चुना', 'k'), el('p', ep.choices[id].label), el('p', 'क्या बदला', 'k'), changed, el('p', 'आपकी सर्विस फ़ाइल में', 'k'), el('p', `${c.record} · ${MARK[c.file]}`));
  }
  // What the village thinks so far: every score as a bar and a sentence. It reads only the scores, so it works after any chapter.
  function closing() {
    const rows = Object.keys(VIEW).flatMap(k => {
      const bar = el('div', '', 'bar'), fill = el('i', ''), at = band(S.scores[k]); fill.style.width = `${S.scores[k]}%`; fill.className = ['low', 'mid', 'high'][at - 1]; bar.append(fill);
      return [el('p', VIEW[k][0], 'k'), bar, el('p', VIEW[k][at])];
    });
    const again = el('button', 'फिर से शुरू', 'ghost'); again.onclick = () => { try { localStorage.removeItem(KEY); } catch { /* nothing saved */ } location.reload(); };
    const done = card('गाँव में घूमिए', el('h2', 'गाँव आपके बारे में क्या सोचता है'), ...rows, el('p', 'कड़ी 2 जल्द आ रही है', 'soon')); sum.append(again); return done;
  }
  function card(label, ...parts) { // resolves when its button is pressed
    const next = el('button', label); sum.replaceChildren(...parts, next); sum.hidden = false; sum.scrollTop = 0; next.focus({ preventScroll: true });
    const from = performance.now(); return new Promise(ok => { next.onclick = () => { if (performance.now() - from < 500) return; sum.hidden = true; ok(); }; }); // a press meant to skip the last line must not close a card nobody has read
  }

  async function play() {
    onLayout(S.layout);
    if (S.at === 'ROAM') {
      goal(ep.objective); marker.set(...ep.marker); await until(() => near(ep.marker[0], ep.marker[1], marker.radius)); marker.hide();
      go('PROBLEM'); goal(''); stand(...ep.marker); for (const l of ep.problem) await say('pintu', l, 'warm');
      go('ASK'); await say('pintu', ep.ask, 'doubtful');
      const id = await hear(), c = ep.choices[id]; mic.close(); choices.hidden = true;
      go('REACT'); await say('pintu', c.react, 'surprised'); note(''); if (ep.after) await say('pintu', ep.after, 'warm'); pal.mood = null;
      for (const k of Object.keys(S.scores)) S.scores[k] = Math.min(100, Math.max(0, S.scores[k] + (c.scores[k] || 0)));
      S.file.push({ record: c.record, mark: c.file }); S.choices[ep.id] = id; S.layout = c.layout; S.bulletin = c.bulletin; go('CHANGE'); save();
    }
    onLayout(S.layout); if (NEWS) await paintTV(S.bulletin);
    if (S.at === 'CHANGE') {
      const id = S.choices[ep.id], c = ep.choices[id];
      goal('पिंटू के साथ चाय की दुकान चलिए'); marker.set(...TEA); await until(() => near(TEA[0], TEA[1], marker.radius)); marker.hide();
      if (NEWS) { go('BULLETIN'); goal(''); await say('anchor', `${c.bulletin.headline}। ${c.bulletin.ticker}।`); }
      go('GOSSIP'); goal(''); sit(); for (const [i, l] of c.gossip.entries()) await say('pintu', l, i ? 'worried' : 'warm'); pal.mood = null; // first the good news, then the bad
      go('SUMMARY'); await summary(c, id); go('CARD'); await closing(); stand(...TEA, HIS); go('FREE'); save(); onMorning(); // the village goes on: you are at the tea stall the next morning
    }
    goal('कड़ी 2 जल्द आ रही है');
  }
  onLayout(S.layout); // the saved village is set up behind the title screen

  return {
    saved: S.at !== 'ROAM',
    begin(over) { if (over) { S = fresh(); try { localStorage.removeItem(KEY); } catch { /* nothing saved */ } } play().catch(e => console.error('episode', e)); }, // from the title screen
    get state() { return S.at; }, get save() { return S; },
    get shot() { return TALK.includes(S.at) ? 'talk' : S.at === 'BULLETIN' ? 'tv' : ['GOSSIP', 'SUMMARY', 'CARD'].includes(S.at) ? 'tea' : null; }, // the fixed camera for this moment, if any
    get joined() { return S.at !== 'ROAM'; }, // once you have met, Pintu walks with you
    update() { if (recording) meter.style.transform = `scaleX(${mic.level().toFixed(2)})`; for (let i = waiting.length - 1; i >= 0; i--) if (waiting[i].test()) waiting.splice(i, 1)[0].ok(); },
  };
}
