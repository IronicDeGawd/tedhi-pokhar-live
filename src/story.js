// How the chapters hang together: when each one starts, where its marker stands, and what an earlier choice does to later days.
// Everything here is plain rules over the save ({ choices, scores, file }), so tools/storytest.mjs can check it without a browser.
import { O, H, POND } from './layout.js';
export const CHAPTERS = ['ep1', 'ep2', 'ep3', 'ep4', 'ep5', 'ep6', 'ep7']; // in this order, one at a time

// Where the story's markers stand, by name. An episode file says "marker": "pump", never coordinates. When the village moves, only this table and SPOTS below move with it.
// What stands at the office, or on the lane from the road to it, is written as measured inside that part of the village and moved with it (O and H, src/layout.js); the bazaar is where it was; the pond's spots are measured from its middle.
const o2 = s => [...O(s[0], s[1]), ...O(s[2], s[3])], o1 = ([x, z, ...rest]) => [...O(x, z), ...rest], bank = (dx, dz) => [POND[0] + dx, POND[1] + dz, ...POND]; // bank: on the pond's east bank, facing the water
export const MARKS = {
  pump: O(0.7, 0.9) /* south of the line for water: everyone comes up the lane from the south now, and you must not stand in the gap they pass through */, road: O(0.3, 5.0), shed: H(-6.6, -0.6), tent: [2.4, 1.9], stall: [4.4, 0.1], pond: [POND[0] + 12.6, POND[1] - 4.0] /* on open ground behind the people on the bank, out of their way */, office: O(-4.8, 0.7),
  visit: O(-2.6, 1.7), // beside the lane the MLA's car comes up, never in it
}; // "pintu" is not a place: that marker stands where he does

// Standing spots the chapters need beside the ones in folk.js: [x, z, look at x, look at z]
export const SPOTS = {
  road_work: [[0.3, 7.6, 0.5, 6.6], [1.3, 6.4, 0.6, 7.0], [-0.9, 6.8, 0.4, 7.0]].map(o2), // round the worst hole in the lane from the road to the office
  pump_side: [[-3.3, -1.75, -3.15, -3.8]].map(o2), // Suman, done with her work, out of the way of the handle
  pond_edge: [bank(9.9, -4.0), bank(9.9, -2.1), bank(9.0, -5.65), bank(7.5, -6.8), bank(5.75, -7.4)],
  pond_found: [bank(8.0, -5.0)], // where Mallika turns up, beside the water she then stands in: see INTO
  pond_in_girdhari: [bank(6.0, -6.4)], pond_in_shivnath: [bank(7.4, -5.5)], pond_in_gupta: [bank(8.2, -4.8)], pond_in_raju: [bank(8.75, -2.9)], pond_in: [bank(7.4, -5.5)], // the edge from which each of them steps into the pond
  pump_queue: [[-0.9, -2.3, -3.1, -2.7], [-0.55, -1.45, -0.9, -2.3], [-0.4, -0.6, -0.55, -1.45]].map(o2), // a line for water, not a quarrel: everyone looks at the pump. It stands a good step east of the platform, to leave the way round to the handle open: people come from the south now
  office_line: [[-5.35, -1.15, -5.4, -2.3], [-5.25, -0.35, -5.35, -1.15], [-5.1, 0.45, -5.25, -0.35], [-4.9, 1.25, -5.1, 0.45]].map(o2), office_side: [[-6.3, -1.6, -5.2, -0.6]].map(o2), // a line in front of the office, and whoever keeps an eye on it
  office_give_savitri: [[-5.4, -2.3, -6.4, -1.75]].map(o2), office_give_gupta: [[-6.4, -1.75, -5.4, -2.3]].map(o2), office_give: [[-5.4, -2.3, -6.4, -1.75]].map(o2), // money goes from one hand to the other
};
// From some of these spots people go on into the water, where nobody can walk: they are drawn there. [x, z, height of the feet, look at x, look at z]. You can wade in the shallows yourself now (kind 3 in world/nav.py); villagers still do not walk there on their own, so they are led in from these spots.
const wade = (dx, dz, feet) => [POND[0] + dx, POND[1] + dz, feet, ...MARKS.pond]; // knee deep, 1.2 m in from the edge, looking back at whoever stands on the bank
export const INTO = {
  pond_in_girdhari: wade(5.4, -5.3, -0.8), pond_in_shivnath: wade(6.5, -4.6, -0.75), pond_in_gupta: wade(7.0, -4.05, -0.75) /* these two hold hands */, pond_in_raju: wade(7.4, -2.6, -0.8), pond_found: wade(6.84, -4.27, -0.85),
};
// What a choice leaves lying in the village: where each thing is. Drawn by traces.js, and only while leftBy() says so.
export const THINGS = {
  holes: [[0.5, 6.85, 0.42], [0.9, 3.9, 0.30], [0.2, 9.9, 0.34], [0.7, 12.0, 0.36], [-0.1, 1.9, 0.28]].map(o1), mended: [2, 3], // x, z, radius. The first is the worst one, everything at road_work is about it. mended: the ones half of the money is enough for
  heap: O(-0.95, 3.3), halfpipe: o1([-3.5, -0.75, -0.1]), ring_road: o1([0.5, 6.85, 0.75]), ring_pump: o1([-3.1, -2.7, 0.95]), // a heap of earth and a basin where the work stopped; half a pipe; the chalk of the committee
  slate: [3.7, 1.5, 2.3, -2.2], notea: [4.465, 1.78, -2.53, -0.22], clock: [O.x(-5.19), 2.16, O.z(-4.03), 0.16], // on a stick in front of the tent house, on the middle post of the tea stall, on a pillar of the office: x, height, z, yaw
  chairs: [[-4.75, -2.95, 0.1], [-4.1, -2.85, -0.15]].map(o1), seat: 0.45, scraps: O(-4.6, -0.1), bag: [4.9, -52.3], busstop: [5.6, -52.0, 0], goats: O(-7.2, -1.2), // seat: how high the slips lie on the first chair. bag and busstop: beside the shelter on the road
};

export const choiceOf = (S, ep) => S?.choices?.[ep] ?? null;
const is = (choices, key) => { const [ep, id] = key.split(':'); return choices?.[ep] === id; };
export const holds = (choices, cond) => !cond || [].concat(cond).some(key => is(choices, key)); // cond: "ep2:pump", or a list of them of which one is enough
export const markAt = (ep, pal) => (Array.isArray(ep) ? ep : ep === 'pintu' ? [pal.x, pal.z] : MARKS[ep]);

// The first chapter without an answer, or null when the story has been told.
export const nextOf = choices => CHAPTERS.find(id => !choices[id]) || null;
export const dueNow = (ep, day, hour) => !!ep?.when && day >= ep.when.day && hour >= ep.when.hours[0] && hour < ep.when.hours[1];

// What Pintu says when he brings a chapter: the problem, the letter if there is one, and one line that remembers an earlier choice.
export const fileMark = file => { const n = m => file.filter(f => f.mark === m).length, best = ['good', 'mixed', 'bad'].sort((a, b) => n(b) - n(a)); return n(best[0]) > n(best[1]) ? best[0] : 'mixed'; }; // a tie is a mixed file
export const problemOf = (ep, S) => { const memory = Object.keys(ep.recall || {}).find(key => is(S.choices, key)); return [...ep.problem, ep.letter?.[fileMark(S.file)], memory && ep.recall[memory]].filter(Boolean); };

// ---- what a choice does later --------------------------------------------------------------------------------------------
// The handpump after chapter 2: a new pipe never fails, half a pipe never stops coughing. Without either, the water goes its own way (pumpAt in water.js).
export const pumpFor = choices => ({ pump: 'good', split: 'cough' })[choices?.ep2] || null;
// Which wedding the village gets. Money for the pump leaves the road to the rain; money for the road leaves the pots empty, unless people are on good enough terms to bring water from home; half and half splits the village too.
export function weddingFor(choices, peace, layout) {
  if (choices?.ep2) return { pump: 'wed_mud', split: 'wed_split', road: peace >= 50 ? 'wed_good' : 'wed_dry' }[choices.ep2];
  return { slept: 'wed_good', meeting: 'wed_dry' }[layout] || 'wed_split'; // before chapter 2 is answered, by the chairs
}
// The last scene. Tearing up the letter needs a village that wants you; leaving shows you whether it does.
export function endingFor(choice, { trust }, file) {
  if (choice === 'month') return 'end_split'; if (choice === 'tear') return trust >= 60 ? 'end_stay' : 'end_split';
  return trust < 45 ? 'end_alone' : fileMark(file) === 'good' ? 'end_city' : 'end_transfer';
}
export const sceneFor = (event, S) => (event === 'end' ? endingFor(S.choices.ep7, S.scores, S.file.slice(0, 6)) : event); // the letter was written before the last entry in the file

// The days after a choice: { choice: { story day: events } }. They come before the ordinary events of that day.
export const AFTER = {
  'ep3:girdhari': { 5: ['campaign'] }, 'ep3:gupta': { 5: ['no_seat'] }, 'ep3:search': { 5: ['register', 'two_thanks'] },
  'ep4:pay': { 6: ['no_credit'] }, 'ep4:own': { 6: ['lenders'] },
  'ep5:hide': { 7: ['truth_out'] }, 'ep5:show': { 7: ['committee'] }, 'ep5:savitri': { 7: ['queue'] },
  'ep6:pond': { 8: ['coin_found'] }, 'ep6:revote': { 8: ['sore_loser'] }, 'ep6:share': { 8: ['two_orders'] },
};
export const afterOn = (day, choices) => Object.entries(AFTER).filter(([key]) => is(choices, key)).flatMap(([, days]) => days[day] || []);
// What a choice takes away: with a complaint on paper nobody shares a plate that evening.
export const blocked = (name, day, choices) => name === 'pakora' && day === 4 && ['girdhari', 'gupta'].includes(choices?.ep3);
// Mallika is gone from the night of the wedding until she is found, or until she walks home by herself in the afternoon.
export const MISSING = 4, HOME_AGAIN = 16;
export const mallikaGone = (day, hour, choices) => day >= MISSING && !!choices?.ep2 && (!choices.ep3 || (day === MISSING && choices.ep3 !== 'search' && hour < HOME_AGAIN));
// Paid last, Pintu says only what he is paid for: for the rest of that day and all of the next he does not tell you what is going on.
export const pintuQuiet = (day, choices) => choices?.ep4 === 'bill' && (day === 5 || day === 6);

// You wrote down Gupta ji's complaint against Girdhari: he has no tea for you until that evening and the next day are over.
export const noTea = (day, choices) => choices?.ep3 === 'gupta' && day <= 5;

// What lies, stands or hangs in the village because of your choices. Worked out again from the save each time, so it is still there after a reload. story: the scene a chapter shows right now, said: its first word has been spoken
export function leftBy(choices = {}, { day = 1, hour = 12, story = null, said = false } = {}) {
  const c = key => is(choices, key), filled = k => (c('ep2:road') ? k > 0 || story !== 'fix_road' || said : c('ep2:split') && THINGS.mended.includes(k));
  return {
    ...Object.fromEntries(THINGS.holes.map((_, k) => [`hole${k}`, filled(k) ? 'filled' : 'open'])), heap: c('ep2:split') || story === 'fix_road', halfpipe: c('ep2:split'),
    garland: day === MISSING && !!choices.ep2, notea: noTea(day, choices), goats: (c('ep3:search') && (day === MISSING || (day === MISSING + 1 && hour < 9.3))) || c('ep7:tear'), // the goats come for page three of the register, and later for the letter
    slate: c('ep4:pay') && story !== 'paid' ? 'credit' : c('ep3:girdhari') && day > MISSING && !choices.ep6 ? 'vote' : null, /* the complaint made him stand for election, until there has been one */ clock: c('ep5:hide'), ring: c('ep5:show') && day >= 7 ? (c('ep2:road') ? 'pump' : 'road') : null,
    chairs: c('ep6:share') ? (story === 'two_chairs' ? 1 : 2) : c('ep6:revote') && day <= 8 ? 1 : 0, slips: c('ep6:revote') && day <= 8,
    bag: c('ep7:leave'), scraps: c('ep7:tear'), busstop: c('ep7:month') ? 'month' : 'any',
  };
}

// Lines that would be untrue after chapter 2 have a second version: 'mla_hide_pump' is played instead of 'mla_hide' when the pump was mended.
export const versionsOf = (name, choices) => [choices?.ep2 && `${name}_${choices.ep2}`, name].filter(Boolean);
