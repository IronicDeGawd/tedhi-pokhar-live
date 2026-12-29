// Talk to anyone: walk up to a villager, hold the button and speak. Sarvam hears you, 105B words the reply from what that person knows, and Bulbul says it.
// What is true is decided here, from what has really happened in this game; the server only accepts ids it knows.
import { answer, tell } from './hear.js';
import { VOICE } from './voices.js';

export const TALKERS = ['pintu', 'shivnath', 'savitri', 'gupta', 'girdhari', 'raju']; // who /api/tell can speak for
const OWN = { shivnath: 'shivnath_insulted', raju: 'crash', girdhari: 'stall_broken', gupta: 'gupta_bill', savitri: 'pump_dry', pintu: 'mallika_rough' }; // what each of them cares about most
const MOODS = new Set(['calm', 'warm', 'worried', 'doubtful', 'surprised', 'annoyed']), NEAR = 2.1, AWAY = 2.8; // metres

// Everything that has happened by now, oldest first. Follows the calendar in events.js, crash.js, wedding.js and mla.js.
export function happened({ layout, day, hour, crashed = false, dry = false, rain = false, choices = null }) { // choices: once the chapters are played, the MLA has come when chapter 5 has its answer
  const moved = layout === 'returned' || layout === 'meeting', since = (d, h) => day > d || (day === d && hour >= h), crash = moved && (crashed || day > 2);
  return [[moved, 'shivnath_insulted'], [crash, 'mallika_rough'], [crash, 'crash'], [crash, 'stall_broken'], [moved && since(3, 12), 'gupta_bill'], [since(3, 21), 'wedding_held'], [choices ? !!choices.ep5 : since(5, 12), 'mla_visited'], [since(5, 20), 'power_cut'], [dry, 'pump_dry'], [rain, 'rain']].filter(f => f[0]).map(f => f[1]);
}
// One fact at a time: what you asked about, or else what concerns this person, or else the latest news. Given two, people wander off to the one you did not ask about.
const ABOUT = [[/पानी|पंप|नल|मटक|घड़/, 'pump_dry'], [/साइकिल|टक्कर|दूध/, 'crash'], [/गिलास|दुकान|चाय/, 'stall_broken'], [/बिल|किराय|पैस|रुप/, 'gupta_bill'], [/शादी|किरण|बारात/, 'wedding_held'], [/विधायक|नेता/, 'mla_visited'], [/बिजली|लाइट|अँधेर|अंधेर/, 'power_cut'], [/मल्लिका|भैंस/, 'mallika_rough'], [/नाराज|नाराज़|गुस्स|ग़ुस्स|अपमान/, 'shivnath_insulted'], [/बारिश/, 'rain']];
export function factsFor(who, now, heard = '') {
  const all = happened(now), asked = ABOUT.find(([words, f]) => all.includes(f) && words.test(heard.normalize('NFC'))); return [asked?.[1] || (all.includes(OWN[who]) ? OWN[who] : all.at(-1))].filter(Boolean);
}

// folk, pal, you: as in chatter.js. free(): the story is not talking. now(): what happened() needs, and the choice made. calm(): no crash or the like is going on
export function createConverse({ folk, pal, you, game, chatter, free, now, calm }) {
  const { turns, note } = game; let who = null, busy = false, stood = 0, off = 0; const last = { x: 0, z: 0 };
  const at = id => (id === 'pintu' ? pal.pos : folk.all.get(id)?.pos), far = id => { const p = at(id); return p ? Math.hypot(p.x - you.pos.x, p.z - you.pos.z) : 1e9; };
  const can = id => { if (id === 'pintu') return stood > 1.2; const b = folk.all.get(id); return !!b?.person?.face && b.out && !b.script && !b.held && !b.riding; };
  const pick = () => { if (who && who !== 'pintu' && can(who) && far(who) < AWAY) return who; const near = TALKERS.filter(id => can(id) && far(id) < NEAR); return near.filter(id => id !== 'pintu').sort((a, b) => far(a) - far(b))[0] || near[0] || null; }; // Pintu is always beside you, so anyone else comes first
  const say = (t, s = 4000) => { clearTimeout(off); note(t); if (t) off = setTimeout(() => { if (!busy && free()) note(''); }, s); };

  async function offer(id) {
    const name = VOICE[id][2].split(',')[0], r = await turns.ask(s => { if (s === 'LISTEN') { clearTimeout(off); chatter.hold(true); folk.hail = id; } else { chatter.hold(false); folk.hail = null; } }, `🎤 ${name} से बात कीजिए, दबाए रखिए`);
    if (!r) { chatter.hold(false); folk.hail = null; return; }
    busy = true; chatter.hold(true); folk.hail = id; turns.close();
    try {
      note('…'); const { text } = await answer(game.episode, r.blob); if (!text) return say('कुछ सुनाई नहीं दिया। फिर से बोलिए।');
      note(`आपने कहा: ${text}`); const w = now(), mood = id === 'pintu' ? 'warm' : folk.all.get(id).mood;
      const line = await tell({ who: id, kind: 'chat', heard: text.slice(0, 200), choice: w.choice, facts: factsFor(id, w, text), mood: MOODS.has(mood) ? mood : 'calm' });
      if (free()) await chatter.reply(id, line.text, line.audio); say(free() ? `आपने कहा: ${text}` : '', 1500);
    } catch (e) { console.warn('talk', e.message); if (free()) say(e.message.endsWith('429') ? 'बहुत बातें हो गईं। थोड़ी देर बाद बोलिए।' : 'आवाज़ नहीं पहुँची। फिर से बोलिए।'); } finally { busy = false; who = null; chatter.hold(false); folk.hail = null; }
  }

  return {
    get who() { return who; }, get busy() { return busy; },
    update(dt) {
      stood = Math.hypot(you.pos.x - last.x, you.pos.z - last.z) < 0.004 ? stood + dt : 0; last.x = you.pos.x; last.z = you.pos.z;
      if (busy || turns.recording) return; if (!free() || !now().choice) { if (who) { who = null; turns.drop(); } return; } // before the first decision there is nothing to talk about yet
      const next = calm() && !chatter.telling ? pick() : null; if (next === who) return;
      turns.drop(); who = next; if (who) offer(who);
    },
  };
}
