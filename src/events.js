// The village's own stories after the first one: money, saying yes too often, gossip, and good days.
// The village brain will decide what happens when. Until that exists, eventAt() below is the calendar, and the choices of every chapter fill it (story.js). `events.fixed` = a name (or '' for none) overrides it.
import { GUESTS, PLACES } from './folk.js';
import { SPOTS, MARKS, afterOn, blocked, mallikaGone, pintuQuiet, versionsOf, weddingFor } from './story.js';
import { O, H } from './layout.js';

Object.assign(PLACES, SPOTS); // the chapters' own standing spots, beside the village's

const p = (place, doing, mood) => ({ place, doing, mood });
const PARTY = { shivnath: p('wed_dance', 'dance', 'warm'), raju: p('wed_dance', 'dance', 'warm'), gupta: p('wed_clap', 'clap', 'warm'), savitri: p('wed_clap', 'clap', 'warm'), girdhari: p('wed_clap', 'clap', 'warm'), kiran: p('wed_kiran', 'dance', 'warm') };
// hours: from and to. who: what these people do meanwhile (the same orders as in folk.js). call: Pintu tells you about it. scene: what they say once you are near.
// cue: { somebody: orders }: from the moment that person speaks, these take the place of the ones in `who`, until the event is over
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
  // What a choice leaves behind on a later day: see AFTER in story.js
  campaign: { hours: [17, 19], at: [5, -0.8], who: { gupta: p('camp_a', 'talk', 'warm'), raju: p('camp_a', 'talk', 'doubtful') } },
  no_seat: { hours: [17, 19], at: [5.5, -1.5], who: { girdhari: p('stall_front', 'argue', 'annoyed'), raju: p('stall_front', 'stand', 'surprised') } },
  register: { hours: [7.6, 9.3], at: [-5.4, -2.0], who: { savitri: p('panchayat', 'read', 'annoyed'), shivnath: p('panchayat', 'stand', 'doubtful') } },
  two_thanks: { hours: [17, 19], at: [5.6, 0.2], who: { shivnath: p('feast', 'feast', 'warm'), gupta: p('feast', 'feast', 'warm'), girdhari: p('feast', 'feast', 'warm') } },
  no_credit: { hours: [15.2, 17], at: [3.5, 3.6], who: { gupta: p('rent', 'show_bill', 'annoyed'), girdhari: p('rent', 'stand', 'doubtful') } },
  lenders: { hours: [15.2, 17], at: [-5.4, -2.0], who: { raju: p('office_line', 'queue', 'warm'), girdhari: p('office_line', 'queue', 'warm'), gupta: p('office_side', 'show_bill', 'calm') } }, // the line is for you, and Gupta ji writes down who stands in it
  committee: { hours: [8.6, 11], at: [-5.4, -2.0], who: { savitri: p('panchayat', 'read', 'annoyed'), raju: p('panchayat', 'stand', 'surprised') } },
  queue: { hours: [8.6, 11], at: [-5.4, -2.0], who: { savitri: p('read_out', 'sign', 'calm'), shivnath: p('office_side', 'talk', 'warm'), girdhari: p('office_line', 'queue', 'warm'), gupta: p('office_line', 'queue', 'annoyed'), raju: p('office_line', 'queue', 'calm') }, cue: { savitri: { shivnath: p('office_line', 'queue', 'surprised') } } }, // she tells her husband to join the line, and he does
  coin_found: { hours: [17, 19], at: [5, -0.8], who: { girdhari: p('stall_front', 'talk', 'doubtful'), raju: p('stall_front', 'pay_coin', 'worried'), gupta: p('camp_a', 'argue', 'surprised'), shivnath: p('camp_a', 'stand', 'calm') } },
  sore_loser: { hours: [17, 19], at: [5, -0.8], who: { gupta: p('camp_a', 'show_bill', 'annoyed'), raju: p('camp_a', 'stand', 'doubtful'), shivnath: p('camp_b', 'stand', 'calm'), girdhari: p('camp_b', 'stand', 'warm') }, cue: { raju: { gupta: p('camp_a', 'vote', 'surprised'), raju: p('camp_a', 'vote', 'warm'), shivnath: p('camp_b', 'vote', 'calm'), girdhari: p('camp_b', 'vote', 'warm') } } }, // every hand goes up, his own too
  two_orders: { hours: [17, 19], at: [5, -0.8], who: { gupta: p('camp_a', 'argue', 'calm'), raju: p('camp_a', 'stand', 'worried'), savitri: p('camp_b', 'argue', 'annoyed') } },
  // What you see at once after a choice. The chapter starts these itself (events.play), so they have no hours. A "marker" in the episode file sends you there
  fix_pump: { at: [-3, -2.5], who: { suman: p('pump_side', 'talk', 'warm'), girdhari: p('pump', 'pump_water', 'warm'), savitri: p('pump_queue', 'queue', 'warm'), gupta: p('pump_queue', 'queue', 'warm'), raju: p('pump_queue', 'queue', 'calm') } }, // he works the handle and fills her pot first, and there is a line again
  fix_road: { at: [0.3, 6.8], who: { raju: p('road_work', 'fill_hole', 'warm'), girdhari: p('road_work', 'fill_hole', 'calm'), shivnath: p('road_work', 'argue', 'annoyed') } },
  fix_split: { at: [-3, -2.5], who: { suman: p('pump_fix', 'mend', 'annoyed'), raju: p('pump_line', 'stand', 'worried') } },
  paper_girdhari: { at: [3.5, 3.6], who: { gupta: p('rent', 'argue', 'annoyed'), girdhari: p('rent', 'argue', 'annoyed'), shivnath: p('camp_a', 'stand', 'worried') } },
  paper_gupta: { at: [5.5, -0.8], who: { girdhari: p('stall_front', 'argue', 'annoyed'), gupta: p('stall_front', 'show_bill', 'warm'), shivnath: p('camp_a', 'stand', 'worried') } },
  found: { at: [-13, -2.4], who: { mallika: p('pond_found', 'graze', 'calm'), shivnath: p('pond_edge', 'talk', 'warm'), raju: p('pond_edge', 'stand', 'surprised') } },
  paid: { at: [-5.4, -2.0], who: { gupta: p('office_side', 'show_bill', 'annoyed'), savitri: p('read_out', 'pay', 'calm'), shivnath: p('peepal', 'stand', 'annoyed') /* at this hour he would stand where she does */ } }, // she counts out Pintu's nine thousand, and Gupta ji has to watch
  bill_paid: { at: [-5.4, -2.0], who: { savitri: p('office_give', 'pay', 'doubtful'), gupta: p('office_give', 'show_bill', 'warm'), shivnath: p('peepal', 'stand', 'doubtful') } },
  own_pocket: { at: [-5.4, -2.0], who: { savitri: p('read_out', 'stand', 'worried'), girdhari: p('office_line', 'queue', 'worried'), raju: p('office_line', 'queue', 'warm'), shivnath: p('peepal', 'stand', 'doubtful') /* at this hour he would stand where she does */ } }, // the word has gone round, and the line begins at once
  pond_search: { at: [-13.5, -2.4], who: { gupta: p('pond_in', 'wade', 'surprised'), raju: p('pond_in', 'wade', 'worried'), shivnath: p('pond_in', 'wade', 'warm'), savitri: p('pond_edge', 'stand', 'calm'), girdhari: p('pond_in', 'wade', 'doubtful') }, cue: { shivnath: { gupta: p('pond_in', 'hold_hands', 'doubtful'), shivnath: p('pond_in', 'hold_hands', 'warm') } } }, // the whole village in the water. The two enemies stand side by side in it, and end up hand in hand
  revote: { at: [-5.2, -1], who: { savitri: p('read_out', 'read', 'calm'), gupta: p('read_to', 'stand', 'annoyed'), shivnath: p('read_to', 'stand', 'warm'), girdhari: p('read_to', 'clap', 'warm'), raju: p('read_to', 'clap', 'warm') }, cue: { shivnath: { shivnath: p('read_to', 'vote', 'warm'), girdhari: p('read_to', 'vote', 'warm'), raju: p('read_to', 'vote', 'warm') } } }, // he shows how he voted, and the others show it with him
  two_chairs: { at: [-5.2, -1], who: { savitri: p('read_out', 'read', 'calm'), gupta: p('read_to', 'talk', 'warm'), shivnath: p('read_to', 'stand', 'surprised'), raju: p('read_to', 'stand', 'surprised') } },
  end_city: { at: [-5.2, -1], who: { savitri: p('read_out', 'read', 'worried'), girdhari: p('read_to', 'stand', 'worried'), shivnath: p('read_to', 'stand', 'calm'), gupta: p('read_to', 'clap', 'surprised'), raju: p('read_to', 'stand', 'worried') } },
  end_alone: { at: [-5.2, -1], who: { shivnath: p('home_shivnath', 'sleep', 'calm'), savitri: p('home_savitri', 'sleep', 'calm') } }, // nobody comes but Pintu: even those who were standing here go home
};
// `at` is written as measured round the old crossing. Each event is moved with the part of the village its people stand in (the office, the pradhan's street, the bazaar: src/layout.js), or to the pond's bank:
// of those four, the one that brings `at` nearest to where they stand. So a new event needs no entry here.
for (const E of Object.values(EVENTS)) { if (!E.at) continue; const spots = Object.values(E.who).filter(o => !o.place.startsWith('home_')).map(o => PLACES[o.place]?.[0]).filter(Boolean); if (!spots.length) { E.at = O(...E.at); continue; } /* nobody comes: that is the reading at the office */
  const c = [0, 1].map(k => spots.reduce((s, p) => s + p[k], 0) / spots.length), far = p => Math.hypot(p[0] - c[0], p[1] - c[1]); E.at = [E.at, O(...E.at), H(...E.at), [...MARKS.pond]].sort((a, b) => far(a) - far(b))[0]; }
const CALENDAR = { insulted: { 2: ['camps'], 3: ['bill','defend'], 4: ['pakora'], 5: ['ghost'] }, kept: { 2: ['poles'], 3: ['pen'], 4: ['no', 'pakora'], 5: ['ghost'] } }, LATER = [['pakora'], ['ghost'], []];
// DISABLED (2026-12-29): 'strike' on day 4 of the insulted calendar. The strike is chapter 4 now, and starts when that chapter is due, whatever you did with the chairs.
export const WEDDING = 3; // the day of it. Which one is decided by where the repair money went: weddingFor in story.js
const within = (n, hour) => hour >= EVENTS[n].hours?.[0] && hour < EVENTS[n].hours[1];
const wed = (hour, layout, choices, peace) => { const n = weddingFor(choices, peace, layout); return within(n, hour) || (n === 'wed_mud' && within('wed_late', hour)) ? n : null; }; // createEvents turns the mud into the late party once the car is out
export const FORGIVEN = 4; // the day after Girdhari has spoken up, Shivnath stops sulking
// DISABLED (2026-12-29): the MLA on day 5 and the letter on day 7, both picked by the chairs. They are chapters 5 and 7 now, and the player decides them.
// const VISIT = 5, LETTER = 7, VISITS = { slept: 'mla_hide', meeting: 'mla_savitri' }, ending = trust => (trust >= 60 ? 'end_stay' : trust < 45 ? 'end_transfer' : 'end_split');
export function eventAt(day, hour, layout, { choices = {}, peace = 50 } = {}) { // the name of what is happening, or null. day: the story's day, see game.js
  const list = CALENDAR[layout === 'slept' ? 'kept' : 'insulted'][day] || (day > 5 ? LATER[day % LATER.length] : []), more = [...afterOn(day, choices), ...(day === WEDDING && layout === 'returned' ? ['chairs_twice'] : [])];
  return [...more, ...list].find(n => within(n, hour) && !blocked(n, day, choices)) || (day === WEDDING ? wed(hour, layout, choices, peace) : null);
}
export const polesAt = (day, hour, layout) => layout === 'slept' && (day === 3 || (day === 2 && hour >= 9.8) || (day === 4 && hour < 11.8)); // while Gupta ji's poles lie at the panchayat

export const FEAST = { x: 5.6, z: 0.2 }, POLES = O.at({ x: -8.4, z: -2.75 }), WAIT = 150; // WAIT: the most seconds an event holds the hour back for late-comers
const poleBlocks = [-0.9, -0.3, 0.3, 0.9].map(d => ({ x: POLES.x + d, z: POLES.z, r: 0.14 })), crateBlock = { ...FEAST, r: 0.28 };

export function createEvents({ scene, props, floor, folk, sky, you, wedding, visit }) {
  const put = (name, { x, z }) => { const g = props.make(name, props.light(x, z)); g.position.set(x, floor(x, z) ?? 0.05, z); g.visible = false; scene.add(g); return g; };
  const poles = put('poles', POLES), snack = put('snack', FEAST), lantern = put('lantern', FEAST), told = new Set(); let now = null, since = 0, cued = null, telling = false; // cued: the orders that have taken over since somebody spoke. telling: this event's own scene is being spoken
  const block = (list, on) => { for (const s of list) { const i = folk.extra.indexOf(s); if (on && i < 0) folk.extra.push(s); else if (!on && i >= 0) folk.extra.splice(i, 1); } };
  let story = null, hushed = false, seen = {}; // story: the event a chapter has asked for, { name, near, said, done }
  const lost = m => { if (m && !m.script && m.place !== 'pond_found') { const [x, z, a, b] = SPOTS.pond_found[0]; m.pos.set(x, floor(x, z) ?? 0.05, z); Object.assign(m, { place: 'pond_found', slot: 0, face: [a, b], doing: 'sleep', mood: 'calm', out: false, arrived: true, held: false, goal: null, path: null, speed: 0 }); } }; // Mallika is out of sight, already at the place where she will be found
  const events = {
    fixed: null, tell() {}, has: () => false, /* has(name): are there lines for it. Both set by main.js */ poles, snack, lantern, get now() { return now; }, get strike() { return now === 'strike'; }, get story() { return story?.name || null; }, get said() { return !!story?.said; },
    // A chapter shows what your answer has done: everyone goes to their place, and the promise is kept once you have come near and they have spoken.
    play(name) { for (const n of versionsOf(name, seen)) told.delete(n); return new Promise(done => { story = { name, near: 0, said: false, done }; }); },
    update(dt, { free, busy, layout, speaking, day = folk.day, choices = {}, peace = 50, hush = false, strike = false }) { // free: the first story is over. busy: the crash is happening. day: the story's day. hush: a chapter is being told, so nobody else speaks. strike: Pintu's chapter is waiting
      hushed = hush; seen = choices; let want = !free || busy ? null : events.fixed !== null ? events.fixed || null : story ? story.name : strike ? 'strike' : folk.rain ? null : eventAt(day, folk.hour, layout, { choices, peace }); if (folk.rain && !story && want !== 'strike') want = null; visit?.update(dt, { event: want, day: folk.day });
      if (wedding) { if (want === 'wed_late') wedding.free(); if (want === 'wed_mud') { if (folk.hour >= EVENTS.wed_late.hours[0] && events.fixed === null) wedding.free(); if (!wedding.stuck) want = 'wed_late'; } else if (!want && !wedding.stuck && day !== WEDDING) wedding.reset(); wedding.update(dt, { event: want, ready: free && events.fixed === null && day === WEDDING, speaking }); }
      if (want !== now) { if (now === 'strike' && !busy && !choices.ep4) { once('strike_over'); told.delete('call_strike'); told.delete('strike_over'); } now = want; since = 0; cued = null; telling = false; } since += dt; const cue = telling && EVENTS[now]?.cue?.[folk.speaker]; if (cue) cued = cue;
      const gone = free && events.fixed === null && mallikaGone(day, folk.hour, choices) && story?.name !== 'found', under = gone ? { mallika: p('pond_found', 'sleep', 'calm'), ...(choices.ep3 ? {} : { shivnath: p('shed', 'stand', 'worried') }) } : null; if (gone || story?.name === 'found') lost(folk.all.get('mallika')); /* after a reload too she is found where she was, and does not walk there */ folk.plus = now || under ? { ...under, ...EVENTS[now]?.who, ...cued } : null;
      if (free && day >= FORGIVEN) folk.upset = false;
      const bamboo = free && (events.fixed !== null ? ['poles', 'pen'].includes(now) : polesAt(day, folk.hour, layout)); poles.visible = bamboo; block(poleBlocks, bamboo);
      snack.visible = now === 'pakora' || now === 'two_thanks'; lantern.visible = now === 'ghost'; block([crateBlock], snack.visible || lantern.visible); sky.cut(lantern.visible ? lantern.position : null);
      if (free && !now && day === 7 && folk.hour > 7.4 && choices.ep4 === 'bill') once('quiet_over'); // the day after his silence, Pintu cannot bear it any longer
      if (!now) return; const E = EVENTS[now], mine = story?.name === now;
      if (E.hours && events.fixed === null && since < WAIT && !Object.keys(E.who).every(id => { const b = folk.all.get(id); return b ? b.arrived : GUESTS.includes(id); })) folk.hour = Math.min(folk.hour, Math.max(E.hours[0] + 0.05, E.hours[1] - 1.2)); /* the hour waits for people who are still on their way: the village takes a minute or two to cross */
      if (!mine && since > 1.5 && !pintuQuiet(day, choices)) once(`call_${now}`); if (!E.at) return;
      const near = Math.hypot(you.pos.x - E.at[0], you.pos.z - E.at[1]) < 7.5; if (mine && near) story.near += dt; const late = mine && story.near > 60; // someone who cannot get there does not hold up the story for ever
      if (since < (mine ? 2 : 9) || (now.startsWith('mla_') && !visit?.ready(now) && !late)) return; // Pintu finishes first, and the car has to be there
      if (!near || !(late || Object.keys(E.who).every(id => { const b = folk.all.get(id); return b ? b.arrived && (b.out || E.who[id].doing === 'sleep') : GUESTS.includes(id); }))) return;
      telling = true; if (!mine) return void once(now === 'bill' ? `bill_${layout === 'meeting' ? 'meeting' : 'returned'}` : linesFor(now));
      if (!story.said && !hush) { const s = story; s.said = true; Promise.resolve(events.tell(linesFor(now), true)).finally(() => { if (story === s) story = null; s.done(); }); }
    },
  };
  const linesFor = name => versionsOf(name, seen).find(n => events.has(n)) || name;
  const once = name => { if (!hushed && !told.has(name)) { told.add(name); events.tell(name); } };
  return events;
}
