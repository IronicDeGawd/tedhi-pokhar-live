// What the villagers say aloud when you are near: a word as you pass, two people talking at the stall, and the lines of an event.
// Only one person speaks at a time. Every line is a stored recording (public/voice/), and it gets quieter with distance.
import { speak, speakThis, prepare } from './speak.js';
import { VOICE, smallTalk, voiceOf } from './voices.js';
import { holds } from './story.js';

export const HEAR = 13, NEAR = 3; // metres: silent beyond the first, full loudness within the second
const wait = ms => new Promise(ok => setTimeout(ok, ms));
export const loud = d => Math.min(1, Math.max(0, (HEAR - d) / (HEAR - NEAR))) ** 1.5;
export const fits = (o, layout, day, rain = false, dry = false, choices = {}) => holds(choices, o.if) && (o.rain || false) === rain && /* "if": an answer in an earlier chapter, "ep2:pump" */ (o.dry || false) === (dry && !rain) && (!o.when || o.when.includes(layout)) && day >= (o.day || 1) && day <= (o.until || 1e9);

// folk: the villagers. you: { pos }. pal: Pintu's place in the world. visit: the MLA's car, which has a voice too. face: Pintu's face. free(): false while the story itself is talking. event(): true while something is happening, so nobody makes small talk. now(): { layout, day }. cam(): which way the camera looks
export async function createChatter({ folk, you, pal, visit, face: his, free, event, now, cam }) {
  const talk = await (await fetch('village/talk.json')).json().catch(() => null) || { scenes: {}, greet: [], chats: [] }, box = document.getElementById('hear');
  let turn = 0, live = null, who = null, rest = 6, queue = Promise.resolve(), busy = false, ready = false, held = false, scene = null; const said = new Map(), used = new Map();
  const at = id => (id === 'pintu' ? pal.pos : id === 'mla' && !visit.outside ? visit.car.position : folk.all.get(id)?.pos), far = id => { const p = at(id); return p ? Math.hypot(p.x - you.pos.x, p.z - you.pos.z) : 1e9; };
  const ears = () => { const p = at(who), dx = p.x - you.pos.x, dz = p.z - you.pos.z, d = Math.hypot(dx, dz) || 1, a = cam(); live?.place(loud(d), Math.max(-0.7, Math.min(0.7, (dx * Math.cos(a) - dz * Math.sin(a)) / d)) * Math.min(1, d / 2)); box.hidden = loud(d) < 0.06; };
  const quiet = () => { turn++; live?.stop(); live = null; if (who) { const f = who === 'pintu' ? his : folk.all.get(who)?.person?.face; if (f) f.voice = null; if (who === 'pintu') pal.ask = null; } who = folk.speaker = null; box.hidden = true; };

  const hands = id => (id === 'pintu' ? pal.manner : folk.all.get(id)?.person?.actor?.manner); // the body that goes with the voice
  async function say(id, text, live105) { // live105: the voice of a line made just now, or null when it has none. Resolves when it has been said, or at once if someone else has taken over
    quiet(); const mine = turn, face = id === 'pintu' ? his : folk.all.get(id)?.person?.face; if (!at(id)) return; const [voice, pace, name] = VOICE[id]; who = folk.speaker = id;
    const small = document.createElement('small'); small.textContent = id === 'mla' && !visit.outside ? `${name}, गाड़ी के अंदर से` : name; box.replaceChildren(text, small); ears(); hands(id)?.says(text); if (id === 'pintu') pal.ask = 'say';
    try { const v = await (live105 === undefined ? speak(text, voice, pace, true) : speakThis(live105)); if (mine !== turn) return v.stop(); live = v; if (id === 'mla' && !visit.outside) v.horn(); ears(); if (face) face.voice = () => { const l = v.level(); return { open: 0.06 + 0.85 * l, wide: 0.4 * l }; }; await v.done; } catch { if (mine === turn) await wait(900 + text.length * 70); }
    if (mine === turn) quiet();
  }
  const over = async (most = 8000) => { for (const end = performance.now() + most, mine = turn; who && turn === mine && performance.now() < end;) await wait(40); }; // whoever is speaking has said their line
  async function run(lines, gap = 250) { busy = true; const own = {}; run.own = own; prepare(voiceOf(lines)); /* a scene's recordings are fetched when it starts, all at once */ if (who) { await over(); await wait(gap); } for (let i = 0; i < 40 && (held || !free()) && run.own === own; i += held ? 0.1 : 1) await wait(100); /* it lets you finish talking to someone */ for (const [id, text] of lines) { if (run.own !== own || !free()) break; await say(id, text); await wait(gap); } if (run.own === own) { busy = false; rest = 7; } }

  const list = (o, key) => o.filter(l => fits(l, now().layout, now().day, now().rain, now().dry, now().choices)).sort((a, b) => (used.get(key(a)) || 0) - (used.get(key(b)) || 0))[0], mark = k => used.set(k, (used.get(k) || 0) + 1);
  return {
    get speaker() { return who; }, talk,
    // An event comes before small talk, but nobody is cut off in the middle of a line. Two events take turns; an urgent one (a chapter's, or the crash) waits only for the line being said, and the rest of what was going on is dropped.
    scene(name, urgent = false) { const l = talk.scenes[name]; if (!l) return; const mine = scene = {}, go = () => run(l).finally(() => { if (scene === mine) scene = null; }), told = urgent ? go() : queue.then(go); queue = Promise.all([queue, told]).catch(() => {}); return told; },
    async finish() { run.own = null; busy = false; await over(6000); if (who) quiet(); }, // the story wants to speak: the line being said is the last one
    get telling() { return !!scene; }, reply: (id, text, audio) => say(id, text, audio),
    hold(on) { if (on === held) return; if (on && !scene) this.stop(); held = on; if (!on) rest = Math.max(rest, 5); }, // you are talking to someone: small talk waits
    stop() { run.own = null; busy = false; quiet(); },
    update(dt) {
      if (!ready) { ready = true; setTimeout(() => prepare(smallTalk(talk)), 2500); } // small talk is fetched once the game is running, not before. It used to be every line of the game: 21 MB on a phone's data
      if (who) ears(); if (!free()) { if (who) { run.own = null; busy = false; } return; } if (busy || held || event() || (rest -= dt) > 0) return; rest = 0.4;
      const here = [...folk.all.values()].filter(b => b.person?.face && b.out && !b.script && !b.held);
      const chat = list(talk.chats.filter(c => c.lines.every(([id]) => here.some(b => b.id === id && b.arrived && b.place === c.at)) && far(c.lines[0][0]) < 7), c => c.lines[0][1]);
      if (chat && (said.get('chat') || 0) < performance.now()) { said.set('chat', performance.now() + 25000); mark(chat.lines[0][1]); run(chat.lines); return; }
      const b = here.filter(b => far(b.id) < 2.5 && (said.get(b.id) || 0) < performance.now()).sort((a, c) => far(a.id) - far(c.id))[0]; if (!b) return;
      const g = list(talk.greet.filter(g => g.who === b.id), g => g.line); said.set(b.id, performance.now() + 40000); if (g) { mark(g.line); run([[b.id, g.line]]); }
    },
  };
}
