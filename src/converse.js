// Talk to anyone: walk up to a villager, hold the button and speak. Sarvam hears you, 105B words the reply from what that person knows, and Bulbul says it.
// What is true is decided here, from what has really happened in this game; the server only accepts ids it knows.
import { answer, tell } from './hear.js';
import { VOICE } from './voices.js';
import { AFTER, mallikaGone, pintuQuiet, weddingFor } from './story.js';
import { EVENTS } from './events.js';
import { DECISIONS } from '../village/rules.js';

export const TALKERS = ['pintu', 'shivnath', 'savitri', 'gupta', 'girdhari', 'raju']; // who /api/tell can speak for
export const PLAYED = { ep2: 2, ep3: 4, ep4: 5, ep5: 6, ep6: 8, ep7: 9 }; // the story day of each chapter, as in the episode files
const OWN = { // what each of them cares about most. Of these, whatever happened last comes first
  shivnath: ['shivnath_insulted', 'mallika_gone', 'mallika_found', 'visit_truth', 'queue'], raju: ['crash', 'road_fixed', 'pump_fixed', 'committee', 'coin_found', 'two_orders'],
  girdhari: ['stall_broken', 'complaint_gupta', 'two_thanks', 'truth_out'], gupta: ['gupta_bill', 'complaint_girdhari', 'pintu_paid', 'bill_paid', 'no_credit', 'revoted', 'sore_loser', 'two_pradhans'],
  savitri: ['pump_dry', 'pump_fixed', 'register', 'visit_pradhan', 'truth_out', 'revoted', 'two_pradhans'], pintu: ['mallika_rough', 'pintu_paid', 'bill_paid', 'own_pocket', 'letter_signed', 'letter_torn', 'letter_answered'],
};
const MOODS = new Set(['calm', 'warm', 'worried', 'doubtful', 'surprised', 'annoyed']), NEAR = 2.1, AWAY = 2.8; // metres

// Everything that has happened by now, oldest first. Follows the calendar in events.js, crash.js, wedding.js and mla.js.
export function happened({ layout, day, hour, crashed = false, dry = false, rain = false, choices = null }) { // choices: once the chapters are played, the MLA has come when chapter 5 has its answer
  const moved = layout === 'returned' || layout === 'meeting', since = (d, h) => day > d || (day === d && hour >= h), crash = moved && (crashed || day > 2);
  const list = [[1, moved, 'shivnath_insulted'], [2, crash, 'mallika_rough'], [2, crash, 'crash'], [2, crash, 'stall_broken'], [3, moved && since(3, 12), 'gupta_bill'], [3, since(3, 21), 'wedding_held'], [5, since(5, 20), 'power_cut'], [6, choices ? !!choices.ep5 : since(5, 12), 'mla_visited']];
  if (choices?.ep2) list.push([3, since(3, 21), weddingFor(choices, layout === 'returned' ? 45 : 50, layout)]); // the peace of that evening, not of today: only sending the chairs back had cost enough of it
  for (const [ep, d] of Object.entries(PLAYED)) list.push([d, !!choices?.[ep], DECISIONS[ep][choices?.[ep]]]);
  list.push([4, choices?.ep3 === 'search', 'register_eaten'], [4, mallikaGone(day, hour, choices), 'mallika_gone'], [5, pintuQuiet(day, choices), 'pintu_quiet']);
  for (const [key, days] of Object.entries(AFTER)) { const [ep, id] = key.split(':'); for (const [d, names] of Object.entries(days)) for (const n of names) list.push([+d, choices?.[ep] === id && since(+d, EVENTS[n].hours[0]), n]); }
  return [...list.filter(f => f[1]).sort((a, b) => a[0] - b[0]), [0, dry, 'pump_dry'], [0, rain, 'rain']].filter(f => f[1]).map(f => f[2]); // dry and rain are now
}
// One fact at a time: what you asked about, or else what concerns this person, or else the latest news. Given two, people wander off to the one you did not ask about.
// Of the facts of a topic, the last to happen counts. NFC takes a letter with a dot below apart (ड़ is two characters), hence the .? in some of these.
const ABOUT = [
  [/चिट्ठी|तबादल|ट्रां?सफर|transfer|letter/i, ['letter_signed', 'letter_torn', 'letter_answered']], [/सिक्क|\bcoin/i, ['pond_searched', 'coin_found']],
  [/समिति|कमेटी|कमिटी|रिपोर्ट|जाँच|जांच|committee|report/i, ['visit_truth', 'committee']], [/रजिस्टर|बकरि|बकरी|register|goat/i, ['register_eaten', 'register']],
  [/शिकायत|complain/i, ['complaint_girdhari', 'complaint_gupta']], [/तनख|वेतन|सैलरी|हड.?ताल|salary|strike/i, ['pintu_paid', 'bill_paid', 'own_pocket', 'pintu_quiet']], [/उधार|loan|credit/i, ['own_pocket', 'no_credit', 'lenders']],
  [/सड.?क|गड्ढ|\broad/i, ['road_fixed', 'half_done', 'wed_mud']], [/पानी|पंप|पाइप|नल|मटक|घड़|water|pump/i, ['pump_fixed', 'half_done', 'pump_dry']], [/साइकिल|टक्कर|दूध|cycle/i, ['crash', 'two_orders']], [/गिलास|दुकान|चाय|\btea\b/i, ['stall_broken', 'no_seat', 'two_thanks']],
  [/बिल(?!्?कुल)|किराय|पैस|रुप|\bbill|money/i, ['gupta_bill', 'pintu_paid', 'bill_paid', 'own_pocket', 'no_credit']], [/शादी|किरण|बारात|wedding/i, ['wedding_held', 'wed_good', 'wed_dry', 'wed_split', 'wed_mud']],
  [/विधायक|नेता|झूठ|इनाम|\bmla\b/i, ['mla_visited', 'visit_praise', 'visit_truth', 'visit_pradhan', 'truth_out']], [/वोट|चुनाव|प्रधान|vote|election/i, ['campaign', 'visit_pradhan', 'queue', 'revoted', 'sore_loser', 'two_pradhans', 'two_orders']], [/तालाब|\bpond/i, ['mallika_found', 'pond_searched']],
  [/बिजली|लाइट|अँधेर|अंधेर/, ['power_cut']], [/मल्लिका|भैंस|mallika|buffalo/i, ['mallika_rough', 'mallika_gone', 'complaint_girdhari', 'complaint_gupta', 'mallika_found']], [/नाराज|नाराज़|गुस्स|ग़ुस्स|अपमान/, ['shivnath_insulted', 'truth_out']], [/बारिश/, ['rain']],
];
const lastOf = (all, facts) => all.findLast(f => facts.includes(f));
export function factsFor(who, now, heard = '') {
  const all = happened(now), said = heard.normalize('NFC'); let asked = null; for (const [words, facts] of ABOUT) if (words.test(said) && (asked = lastOf(all, facts))) break;
  return [asked || lastOf(all, OWN[who]) || all.at(-1)].filter(Boolean);
}
// Which of your decisions a fact goes back to: the one the server is told, beside the fact. A fact that comes from none of them (the rain) goes with your latest.
const FROM = { shivnath_insulted: 'ep1', mallika_rough: 'ep1', crash: 'ep1', stall_broken: 'ep1', gupta_bill: 'ep1', wed_good: 'ep2', wed_dry: 'ep2', wed_split: 'ep2', wed_mud: 'ep2', register_eaten: 'ep3', pintu_quiet: 'ep4', mla_visited: 'ep5' };
for (const [ep, all] of Object.entries(DECISIONS)) for (const f of Object.values(all)) FROM[f] = ep;
for (const [key, days] of Object.entries(AFTER)) for (const f of Object.values(days).flat()) FROM[f] = key.split(':')[0];
export const choiceFor = (choices, fact) => choices?.[FROM[fact]] ?? Object.keys(DECISIONS).map(ep => choices?.[ep]).findLast(Boolean);

// folk, pal, you: as in chatter.js. free(): the story is not talking. now(): what happened() needs. calm(): no crash or the like is going on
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
      note(`आपने कहा: ${text}`); const w = now(), facts = factsFor(id, w, text), mood = id === 'pintu' ? 'warm' : folk.all.get(id).mood;
      const line = await tell({ who: id, kind: 'chat', heard: text.slice(0, 200), choice: choiceFor(w.choices, facts[0]), facts, mood: MOODS.has(mood) ? mood : 'calm' });
      if (free()) await chatter.reply(id, line.text, line.audio); say(free() ? `आपने कहा: ${text}` : '', 1500);
    } catch (e) { console.warn('talk', e.message); if (free()) say(e.message.endsWith('429') ? 'बहुत बातें हो गईं। थोड़ी देर बाद बोलिए।' : 'आवाज़ नहीं पहुँची। फिर से बोलिए।'); } finally { busy = false; who = null; chatter.hold(false); folk.hail = null; }
  }

  return {
    get who() { return who; }, get busy() { return busy; },
    update(dt) {
      stood = Math.hypot(you.pos.x - last.x, you.pos.z - last.z) < 0.004 ? stood + dt : 0; last.x = you.pos.x; last.z = you.pos.z;
      if (busy || turns.recording) return; if (!free() || !now().choices.ep1) { if (who) { who = null; turns.drop(); } return; } // before the first decision there is nothing to talk about yet
      const next = calm() && !chatter.telling ? pick() : null; if (next === who) return;
      turns.drop(); who = next; if (who) offer(who);
    },
  };
}
