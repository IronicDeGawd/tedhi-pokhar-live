// One episode, start to finish: walk, meet, hear the problem, answer, see what changed, watch the bulletin.
// The plot lives in the episode file. Nothing here, and no model, invents choices, scores or consequences.
import * as T from 'three';
import '@fontsource/khand/500.css'; import '@fontsource/khand/700.css';
import { speak } from './speak.js';

const $ = id => document.getElementById(id), el = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
const wait = ms => new Promise(ok => setTimeout(ok, ms)), KEY = 'tedhi-pokhar-save';
const VOICE = { lallan: ['rahul', 1.15, 'लल्लन, कसम से न्यूज़'], anchor: ['kavya', 1.2, 'कसम से न्यूज़, स्टूडियो'] };
const TALK = ['PROBLEM', 'ASK', 'MATCH', 'CLARIFY', 'REACT'], TV = [5.0, -2.8], MARK = { good: 'अच्छा', mixed: 'मिला-जुला', bad: 'ख़राब' };
// TV is where you stand to watch the bulletin: open ground in front of the tea stall. The stall's own floor cannot be walked onto.
const WORDS = { // [went down, went up]
  trust: ['गाँव का भरोसा थोड़ा घटा', 'गाँव का भरोसा थोड़ा बढ़ा'], money: ['पंचायत का पैसा थोड़ा कम हुआ', 'पंचायत के पास थोड़ा पैसा बढ़ा'], peace: ['दोनों खेमों में तनातनी बढ़ी', 'दोनों खेमों में थोड़ी शांति आई'],
};

export async function createGame({ lallan, lal, pos, tv, stand, marker, onLayout = () => {} }) {
  const ep = await (await fetch('episodes/ep1.json')).json();
  const fresh = () => ({ at: 'ROAM', scores: { trust: 50, money: 50, peace: 50 }, file: [], choices: {}, layout: ep.startLayout, bulletin: null });
  let S = fresh(); try { const old = JSON.parse(localStorage.getItem(KEY)); if (old?.at === 'CHANGE' || old?.at === 'FREE') S = old; } catch { /* no save, or saving is blocked */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* play on without saving */ } };
  const go = at => { S.at = at; }, near = (x, z, d) => Math.hypot(pos.x - x, pos.z - z) < d, waiting = [];
  const until = test => new Promise(ok => waiting.push({ test, ok }));
  const sub = $('sub'), goalEl = $('goal'), noteEl = $('note'), answer = $('answer'), input = $('say'), choices = $('choices'), sum = $('summary');
  const goal = t => { $('goaltext').textContent = t; goalEl.hidden = !t; }, note = t => { noteEl.textContent = t; noteEl.hidden = !t; };
  lal.ask = null; lal.offer = false; lal.mood = null;

  // ---- one spoken line: subtitle always, Bulbul's voice when the server has it, and any line can be skipped ----------------
  let skip = null;
  addEventListener('keydown', ev => { if (skip && (ev.code === 'Space' || ev.code === 'Enter') && !/^(INPUT|BUTTON)$/.test(ev.target.tagName)) { ev.preventDefault(); skip(); } });
  sub.addEventListener('click', () => skip?.());
  async function say(who, text, mood) {
    const [voice, pace, name] = VOICE[who], face = who === 'lallan' ? lallan.face : null; let gone = false, live = null;
    sub.replaceChildren(text, el('small', name)); sub.hidden = false; if (face) { lal.mood = mood; lal.ask = 'wait'; }
    const skipped = new Promise(ok => { skip = ok; });
    const voiced = speak(text, voice, pace).then(v => {
      if (gone) return v.stop(); live = v; if (face) { lal.ask = 'say'; face.voice = () => { const l = v.level(); return { open: 0.06 + 0.85 * l, wide: 0.4 * l }; }; } return v.done;
    }, () => { if (face && !gone) lal.ask = 'say'; return wait(1100 + text.length * 75); }); // no voice: he mouths it for about as long as it takes to read
    await Promise.race([voiced, skipped]); gone = true; live?.stop(); skip = null; if (face) { face.voice = null; lal.ask = null; } sub.hidden = true; await wait(220);
  }

  // ---- the player's turn: type it, or tap one of the three written choices ---------------------------------------------------
  let reply = null;
  for (const [id, c] of Object.entries(ep.choices)) { const b = el('button', c.label); b.type = 'button'; b.onclick = () => reply?.({ choice: id }); choices.append(b); }
  answer.addEventListener('submit', ev => { ev.preventDefault(); const text = input.value.trim(); if (text) reply?.({ text }); });
  $('more').onclick = () => { choices.hidden = false; };
  function ask(all) {
    lal.offer = true; lal.mood = 'doubtful'; answer.hidden = false; choices.hidden = !all; input.value = ''; if (!matchMedia('(pointer: coarse)').matches) input.focus();
    return new Promise(ok => { reply = r => { reply = null; answer.hidden = choices.hidden = true; lal.offer = false; input.blur(); ok(r); }; });
  }
  // The server matches the words to a choice. Whatever it says, only an id from this episode's file is accepted.
  async function match(text) {
    try {
      const r = await fetch('/api/match', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ episode: ep.id, text }), signal: AbortSignal.timeout(3000) }); if (!r.ok) throw new Error(r.status);
      const { choice } = await r.json(); return { choice: Object.hasOwn(ep.choices, choice) ? choice : null };
    } catch { return { failed: true }; }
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
    const next = el('button', 'आगे बढ़िए'), again = el('button', 'फिर से शुरू', 'ghost');
    sum.replaceChildren(el('h2', `कड़ी 1: ${ep.title}`), el('p', 'आपने चुना', 'k'), el('p', ep.choices[id].label), el('p', 'क्या बदला', 'k'), changed, el('p', 'आपकी सर्विस फ़ाइल में', 'k'), el('p', `«${c.bulletin.headline}» · ${MARK[c.file]}`), next, again);
    sum.hidden = false; next.focus(); again.onclick = () => { try { localStorage.removeItem(KEY); } catch { /* nothing saved */ } location.reload(); };
    return new Promise(ok => { next.onclick = () => { sum.hidden = true; ok(); }; });
  }

  async function play() {
    onLayout(S.layout);
    if (S.at === 'ROAM') {
      goal(ep.objective); marker.set(...ep.marker); await until(() => near(ep.marker[0], ep.marker[1], marker.radius)); marker.hide();
      go('PROBLEM'); goal(''); stand(...ep.marker); for (const l of ep.problem) await say('lallan', l, 'warm');
      go('ASK'); await say('lallan', ep.ask, 'doubtful');
      let id = null, tries = 0, all = false;
      while (!id) {
        const r = await ask(all); if (r.choice) { id = r.choice; break; }
        go('MATCH'); note(`आपने कहा: ${r.text}`); const m = await match(r.text);
        if (m.choice) id = m.choice;
        else if (m.failed) { all = true; go('ASK'); note('लल्लन ठीक से सुन नहीं पाया। नीचे से एक चुन लीजिए।'); }
        else { go('CLARIFY'); await say('lallan', ep.clarify[Math.min(tries, ep.clarify.length - 1)], 'doubtful'); if (++tries >= 2) all = true; }
      }
      note(''); const c = ep.choices[id]; go('REACT'); await say('lallan', c.react, 'surprised'); lal.mood = null;
      for (const k of Object.keys(S.scores)) S.scores[k] = Math.min(100, Math.max(0, S.scores[k] + (c.scores[k] || 0)));
      S.file.push({ headline: c.bulletin.headline, mark: c.file }); S.choices[ep.id] = id; S.layout = c.layout; S.bulletin = c.bulletin; go('CHANGE'); save();
    }
    onLayout(S.layout); await paintTV(S.bulletin);
    if (S.at === 'CHANGE') {
      const id = S.choices[ep.id], c = ep.choices[id];
      goal('चाय की दुकान पर टीवी देखिए'); marker.set(...TV); await until(() => near(TV[0], TV[1], marker.radius)); marker.hide();
      go('BULLETIN'); goal(''); await say('anchor', `${c.bulletin.headline}। ${c.bulletin.ticker}।`);
      go('SUMMARY'); await summary(c, id); go('FREE'); save();
    }
    goal('कड़ी 2 जल्द आ रही है');
  }
  play().catch(e => console.error('episode', e));

  return {
    get state() { return S.at; }, get save() { return S; },
    get shot() { return TALK.includes(S.at) ? 'talk' : S.at === 'BULLETIN' || S.at === 'SUMMARY' ? 'tv' : null; }, // the fixed camera for this moment, if any
    update() { for (let i = waiting.length - 1; i >= 0; i--) if (waiting[i].test()) waiting.splice(i, 1)[0].ok(); },
  };
}
