// The village's own stories after the first one: money, saying yes too often, gossip, and good days.
// The village brain will decide what happens when. Until that exists, eventAt() below is the calendar. `events.fixed` = a name (or '' for none) overrides it.

const p = (place, doing, mood) => ({ place, doing, mood });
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
  defend: { hours: [17, 19], at: [5.5, -1.5], who: { girdhari: p('stall_front', 'talk', 'warm'), shivnath: p('stall_front', 'talk', 'annoyed') } },
  // Good days
  pakora: { hours: [17, 19], at: [5.6, 0.2], who: { shivnath: p('feast', 'feast', 'warm'), gupta: p('feast', 'feast', 'warm'), girdhari: p('feast', 'feast', 'warm'), raju: p('feast', 'feast', 'warm') } },
  ghost: { hours: [19.3, 20.8], at: [5.6, 0.2], who: { girdhari: p('feast', 'talk', 'doubtful'), raju: p('feast', 'huddle', 'worried'), gupta: p('feast', 'huddle', 'surprised') } },
};
const CALENDAR = { insulted: { 2: ['camps'], 3: ['bill', 'defend'], 4: ['strike', 'pakora'], 5: ['ghost'] }, kept: { 2: ['poles'], 3: ['pen'], 4: ['no', 'pakora'], 5: ['ghost'] } }, LATER = [['pakora'], ['ghost'], []];
export const FORGIVEN = 4; // the day after Girdhari has spoken up, Shivnath stops sulking
export function eventAt(day, hour, layout) { // the name of what is happening, or null
  const list = CALENDAR[layout === 'slept' ? 'kept' : 'insulted'][day] || (day > 5 ? LATER[day % LATER.length] : []); return list.find(n => hour >= EVENTS[n].hours[0] && hour < EVENTS[n].hours[1]) || null;
}
export const polesAt = (day, hour, layout) => layout === 'slept' && (day === 3 || (day === 2 && hour >= 9.8) || (day === 4 && hour < 11.8)); // while Gupta ji's poles lie at the panchayat

export const FEAST = { x: 5.6, z: 0.2 }, POLES = { x: -8.4, z: -2.75 };
const poleBlocks = [-0.9, -0.3, 0.3, 0.9].map(d => ({ x: POLES.x + d, z: POLES.z, r: 0.14 })), crateBlock = { ...FEAST, r: 0.28 };

export function createEvents({ scene, props, floor, folk, sky, you }) {
  const put = (name, { x, z }) => { const g = props.make(name, props.light(x, z)); g.position.set(x, floor(x, z) ?? 0.05, z); g.visible = false; scene.add(g); return g; };
  const poles = put('poles', POLES), snack = put('snack', FEAST), lantern = put('lantern', FEAST), told = new Set(); let now = null, since = 0;
  const block = (list, on) => { for (const s of list) { const i = folk.extra.indexOf(s); if (on && i < 0) folk.extra.push(s); else if (!on && i >= 0) folk.extra.splice(i, 1); } };
  const events = {
    fixed: null, tell() {}, poles, snack, lantern, get now() { return now; }, get strike() { return now === 'strike'; },
    update(dt, { free, busy, layout }) { // free: the first story is over. busy: the crash is happening
      const want = !free || busy || folk.rain ? null : events.fixed !== null ? events.fixed || null : eventAt(folk.day, folk.hour, layout);
      if (want !== now) { if (now === 'strike' && !busy) once('strike_over'); now = want; since = 0; folk.plus = now ? EVENTS[now].who : null; } since += dt;
      if (free && folk.day >= FORGIVEN) folk.upset = false;
      const bamboo = free && (events.fixed !== null ? ['poles', 'pen'].includes(now) : polesAt(folk.day, folk.hour, layout)); poles.visible = bamboo; block(poleBlocks, bamboo);
      snack.visible = now === 'pakora'; lantern.visible = now === 'ghost'; block([crateBlock], snack.visible || lantern.visible); sky.cut(lantern.visible ? lantern.position : null);
      if (!now) return; if (since > 1.5) once(`call_${now}`); const E = EVENTS[now]; if (!E.at || since < 9) return; // Pintu finishes first
      if (Math.hypot(you.pos.x - E.at[0], you.pos.z - E.at[1]) < 7.5 && Object.keys(E.who).every(id => { const b = folk.all.get(id); return b?.arrived && b.out; })) once(now === 'bill' ? `bill_${layout === 'meeting' ? 'meeting' : 'returned'}` : now);
    },
  };
  const once = name => { if (!told.has(name)) { told.add(name); events.tell(name); } };
  return events;
}
