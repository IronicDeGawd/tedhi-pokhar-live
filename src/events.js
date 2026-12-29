// The village's own stories after the first one: money, saying yes too often, gossip, and good days.
// The village brain will decide what happens when. Until that exists, eventAt() below is the calendar. `events.fixed` = a name (or '' for none) overrides it.
import { GUESTS } from './folk.js';
import { O, H } from './layout.js';

const p = (place, doing, mood) => ({ place, doing, mood });
const PARTY = { shivnath: p('wed_dance', 'dance', 'warm'), raju: p('wed_dance', 'dance', 'warm'), gupta: p('wed_clap', 'clap', 'warm'), savitri: p('wed_clap', 'clap', 'warm'), girdhari: p('wed_clap', 'clap', 'warm'), kiran: p('wed_kiran', 'dance', 'warm') };
// hours: from and to. who: what these people do meanwhile (the same orders as in folk.js). call: Pintu tells you about it. scene: what they say once you are near.
export const EVENTS = {
  // Money: Gupta ji's bill, and Pintu, who has not been paid
  bill: { hours: [11, 12.7], at: [-5.4, -2.0], who: { gupta: p('panchayat', 'show_bill', 'annoyed'), savitri: p('panchayat', 'stand', 'doubtful'), shivnath: p('peepal', 'stand', 'annoyed') } },
  strike: { hours: [11, 12.7], who: {} },
  // Saying yes too often: first the poles, then your pen, until Savitri Devi says no in your name
  poles: { hours: [9.8, 11.2], at: [-5.4, -2.0], who: { gupta: p('panchayat', 'talk', 'warm'), savitri: p('panchayat', 'talk', 'annoyed') } },
  pen: { hours: [11, 12.7], at: [-5.4, -2.0], who: { shivnath: p('panchayat', 'sign', 'calm'), savitri: p('panchayat', 'stand', 'annoyed') } },
  no: { hours: [11, 12.7], at: [-5.4, -2.0], who: { savitri: p('panchayat', 'argue', 'annoyed'), gupta: p('panchayat', 'stand', 'surprised') } },
  // Gossip: two camps at the tea stall, until a friend speaks up
  camps: { hours: [17, 19], at: [5, -0.8], who: { shivnath: p('camp_a', 'whisper', 'annoyed'), gupta: p('camp_a', 'whisper', 'doubtful'), girdhari: p('camp_b', 'whisper', 'doubtful'), raju: p('camp_b', 'whisper', 'worried') } },
  defend: { hours: [15.2, 17.3], at: [5.5, -1.5], who: { girdhari: p('stall_front', 'talk', 'warm'), shivnath: p('stall_front', 'talk', 'annoyed') } },
  // The wedding of Kiran, Shivnath's daughter: exactly one of these. See wedding.js
  wed_good: { hours: [17.6, 21.6], at: [-5, 0.9], who: PARTY },
  wed_dry: { hours: [17.6, 21.6], at: [-4.5, 0.9], who: { shivnath: p('wed_row', 'argue', 'annoyed'), gupta: p('wed_row', 'argue', 'doubtful'), savitri: p('wed_side', 'stand', 'annoyed'), girdhari: p('wed_side', 'stand', 'warm'), raju: p('wed_side', 'stand', 'worried'), kiran: p('wed_kiran_dry', 'stand', 'annoyed') } },
  wed_split: { hours: [17.6, 21.6], at: [-5, 0.9], who: { shivnath: p('wed_left', 'dine', 'annoyed'), gupta: p('wed_left', 'dine', 'annoyed'), girdhari: p('wed_right', 'dine', 'doubtful'), raju: p('wed_right', 'dine', 'worried'), savitri: p('wed_between', 'stand', 'annoyed'), kiran: p('wed_kiran_split', 'stand', 'doubtful') } },
  wed_mud: { hours: [17.6, 19.8], at: [1.4, 8.2], who: { raju: p('push', 'push_car', 'worried'), gupta: p('push', 'push_car', 'annoyed'), shivnath: p('push_call', 'argue', 'annoyed'), girdhari: p('push_call', 'stand', 'doubtful'), savitri: p('wed_side', 'stand', 'worried'), kiran: p('wed_kiran_gate', 'stand', 'worried') } },
  wed_late: { hours: [19.8, 21.6], at: [-5, 0.9], who: PARTY }, // the car is out, and the dancing begins after all
  // The MLA's visit: exactly one of these. See mla.js
  mla_hide: { hours: [8.8, 12], at: [0, 2.5], who: { shivnath: p('mla_front', 'clap', 'warm'), gupta: p('mla_front', 'clap', 'warm'), savitri: p('mla_side', 'stand', 'annoyed'), raju: p('mla_side', 'stand', 'doubtful'), girdhari: p('mla_side', 'stand', 'doubtful') } },
  mla_show: { hours: [8.8, 12], at: [0, 2.5], who: { raju: p('mla_front', 'argue', 'worried'), savitri: p('mla_side', 'talk', 'calm'), shivnath: p('mla_side', 'stand', 'annoyed'), girdhari: p('mla_side', 'stand', 'warm') } },
  mla_savitri: { hours: [8.8, 12], at: [0, 2.5], who: { savitri: p('mla_window', 'argue', 'annoyed'), girdhari: p('mla_side', 'stand', 'surprised'), raju: p('mla_side', 'stand', 'surprised'), shivnath: p('mla_front', 'stand', 'surprised') } },
  // What was done earlier comes back: the chairs you sent away are rented a second time, and the village hears what the MLA was told
  chairs_twice: { hours: [9, 10.8], at: [3.5, 3.6], who: { gupta: p('rent', 'show_bill', 'warm'), shivnath: p('rent', 'argue', 'annoyed') } },
  truth_out: { hours: [17, 19], at: [5, -0.8], who: { gupta: p('camp_a', 'whisper', 'surprised'), shivnath: p('camp_a', 'stand', 'worried'), girdhari: p('camp_b', 'whisper', 'annoyed'), raju: p('camp_b', 'whisper', 'annoyed') } },
  // The letter from the district, on the seventh morning: do you stay? Again one of these
  end_stay: { hours: [8.6, 11.3], at: [-5.2, -1], who: { savitri: p('read_out', 'read', 'warm'), shivnath: p('read_to', 'stand', 'calm'), girdhari: p('read_to', 'clap', 'warm'), gupta: p('read_to', 'stand', 'surprised'), raju: p('read_to', 'clap', 'warm') } },
  end_split: { hours: [8.6, 11.3], at: [-5.2, -1], who: { savitri: p('read_out', 'read', 'doubtful'), shivnath: p('read_to', 'stand', 'annoyed'), girdhari: p('read_to', 'stand', 'warm'), gupta: p('read_to', 'stand', 'doubtful'), raju: p('read_to', 'stand', 'worried') } },
  end_transfer: { hours: [8.6, 11.3], at: [-5.2, -1], who: { savitri: p('read_out', 'read', 'worried'), shivnath: p('read_to', 'stand', 'surprised'), girdhari: p('read_to', 'stand', 'worried'), gupta: p('read_to', 'stand', 'calm'), raju: p('read_to', 'stand', 'worried') } },
  // Good days
  pakora: { hours: [17, 19], at: [5.6, 0.2], who: { shivnath: p('feast', 'feast', 'warm'), gupta: p('feast', 'feast', 'warm'), girdhari: p('feast', 'feast', 'warm'), raju: p('feast', 'feast', 'warm') } },
  ghost: { hours: [19.3, 20.8], at: [5.6, 0.2], who: { girdhari: p('feast', 'talk', 'doubtful'), raju: p('feast', 'huddle', 'worried'), gupta: p('feast', 'huddle', 'surprised') } },
};
// `at` is written as measured round the old crossing. What happens at the office, at the wedding and round the MLA's car is moved to where those stand now (src/layout.js)
for (const [n, E] of Object.entries(EVENTS)) { const to = /^(bill|poles|pen|no|end_|mla_)/.test(n) ? O : n.startsWith('wed_') ? H : null; if (to && E.at) E.at = to(...E.at); }
const CALENDAR = { insulted: { 2: ['camps'], 3: ['bill', 'defend'], 4: ['strike', 'pakora'], 5: ['ghost'] }, kept: { 2: ['poles'], 3: ['pen'], 4: ['no', 'pakora'], 5: ['ghost'] } }, LATER = [['pakora'], ['ghost'], []];
export const WEDDING = 3; // the day of it. Which one: keep the chairs and all goes well; hold the meeting and the pump is remembered; send the chairs back and the village sits on two sides
const wed = (hour, layout) => { const n = { slept: 'wed_good', meeting: 'wed_dry' }[layout] || 'wed_split'; return hour >= EVENTS[n].hours[0] && hour < EVENTS[n].hours[1] ? n : null; }; // wed_mud needs a road broken by rain, which only the village brain keeps track of
export const FORGIVEN = 4; // the day after Girdhari has spoken up, Shivnath stops sulking
export const VISIT = 5, LETTER = 7; // both in the morning: it rains on these two afternoons
const VISITS = { slept: 'mla_hide', meeting: 'mla_savitri' }; // who says yes to everybody also tells the MLA that all is well; after an open meeting Savitri Devi speaks for herself; otherwise he is shown the road
export const ending = trust => (trust >= 60 ? 'end_stay' : trust < 45 ? 'end_transfer' : 'end_split'); // the village's trust, 0 to 100, decides what the letter says
export function eventAt(day, hour, layout, trust = 50) { // the name of what is happening, or null
  const list = CALENDAR[layout === 'slept' ? 'kept' : 'insulted'][day] || (day > 5 ? LATER[day % LATER.length] : []), more = day === VISIT ? [VISITS[layout] || 'mla_show'] : day === LETTER ? [ending(trust)] : day === WEDDING && layout === 'returned' ? ['chairs_twice'] : day === VISIT + 1 && layout === 'slept' ? ['truth_out'] : []; return [...more, ...list].find(n => hour >= EVENTS[n].hours[0] && hour < EVENTS[n].hours[1]) || (day === WEDDING ? wed(hour, layout) : null);
}
export const polesAt = (day, hour, layout) => layout === 'slept' && (day === 3 || (day === 2 && hour >= 9.8) || (day === 4 && hour < 11.8)); // while Gupta ji's poles lie at the panchayat

export const FEAST = { x: 5.6, z: 0.2 }, POLES = O.at({ x: -8.4, z: -2.75 }), WAIT = 150; // WAIT: the most seconds an event holds the hour back for late-comers
const poleBlocks = [-0.9, -0.3, 0.3, 0.9].map(d => ({ x: POLES.x + d, z: POLES.z, r: 0.14 })), crateBlock = { ...FEAST, r: 0.28 };

export function createEvents({ scene, props, floor, folk, sky, you, wedding, visit }) {
  const put = (name, { x, z }) => { const g = props.make(name, props.light(x, z)); g.position.set(x, floor(x, z) ?? 0.05, z); g.visible = false; scene.add(g); return g; };
  const poles = put('poles', POLES), snack = put('snack', FEAST), lantern = put('lantern', FEAST), told = new Set(); let now = null, since = 0;
  const block = (list, on) => { for (const s of list) { const i = folk.extra.indexOf(s); if (on && i < 0) folk.extra.push(s); else if (!on && i >= 0) folk.extra.splice(i, 1); } };
  const events = {
    fixed: null, tell() {}, poles, snack, lantern, get now() { return now; }, get strike() { return now === 'strike'; },
    update(dt, { free, busy, layout, speaking, trust }) { // free: the first story is over. busy: the crash is happening. trust: the village's trust in you
      let want = !free || busy || folk.rain ? null : events.fixed !== null ? events.fixed || null : eventAt(folk.day, folk.hour, layout, trust); visit?.update(dt, { event: want, day: folk.day });
      if (wedding) { if (want === 'wed_late') wedding.free(); if (want === 'wed_mud') { if (folk.hour >= EVENTS.wed_late.hours[0] && events.fixed === null) wedding.free(); if (!wedding.stuck) want = 'wed_late'; } else if (!want && !wedding.stuck && folk.day !== WEDDING) wedding.reset(); wedding.update(dt, { event: want, ready: free && events.fixed === null && folk.day === WEDDING, speaking }); }
      if (want !== now) { if (now === 'strike' && !busy) once('strike_over'); now = want; since = 0; folk.plus = now ? EVENTS[now].who : null; } since += dt;
      if (free && folk.day >= FORGIVEN) folk.upset = false;
      const bamboo = free && (events.fixed !== null ? ['poles', 'pen'].includes(now) : polesAt(folk.day, folk.hour, layout)); poles.visible = bamboo; block(poleBlocks, bamboo);
      snack.visible = now === 'pakora'; lantern.visible = now === 'ghost'; block([crateBlock], snack.visible || lantern.visible); sky.cut(lantern.visible ? lantern.position : null);
      if (!now) return; if (since > 1.5) once(`call_${now}`); const E = EVENTS[now], here = Object.keys(E.who).every(id => { const b = folk.all.get(id); return b ? b.arrived && b.out : GUESTS.includes(id); });
      if (!here && events.fixed === null && since < WAIT) folk.hour = Math.min(folk.hour, Math.max(E.hours[0] + 0.05, E.hours[1] - 1.2)); // the hour waits for people who are still on their way: the village takes a minute or two to cross
      if (!E.at || since < 9 || (now.startsWith('mla_') && !visit?.ready(now))) return; // Pintu finishes first, and the car has to be there
      if (Math.hypot(you.pos.x - E.at[0], you.pos.z - E.at[1]) < 7.5 && here) once(now === 'bill' ? `bill_${layout === 'meeting' ? 'meeting' : 'returned'}` : now);
    },
  };
  const once = name => { if (!told.has(name)) { told.add(name); events.tell(name); } };
  return events;
}
