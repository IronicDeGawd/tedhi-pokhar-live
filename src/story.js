// How the chapters hang together: when each one starts, where its marker stands, and what an earlier choice does to later days.
// Everything here is plain rules over the save ({ choices, scores, file }), so tools/storytest.mjs can check it without a browser.
import { O, H, POND } from './layout.js';
export const CHAPTERS = ['ep1', 'ep2', 'ep3', 'ep4', 'ep5', 'ep6', 'ep7']; // in this order, one at a time

// Where the story's markers stand, by name. An episode file says "marker": "pump", never coordinates. When the village moves, only this table and SPOTS below move with it.
// What stands at the office or in the pradhan's street is written as measured inside that group and moved with it (O and H, src/layout.js); the bazaar and the pond are where they stand.
export const MARKS = {
  pump: O(-1.0, -1.7), road: O(0.3, 5.0), shed: H(-6.6, -0.6), tent: [2.4, 1.9], stall: [4.4, 0.1], pond: [POND[0] + 11.2, POND[1] - 3.4], office: O(-4.8, 0.7),
  visit: O(-2.6, 1.7), // beside the lane the MLA's car comes up, never in it
}; // "pintu" is not a place: that marker stands where he does

// Standing spots the chapters need beside the ones in folk.js: [x, z, look at x, look at z]
const bank = (dx, dz) => [POND[0] + dx, POND[1] + dz, ...POND]; // on the pond's east bank, facing the water
export const SPOTS = {
  road_work: [[0.3, 7.6, 0.5, 6.6], [1.3, 6.4, 0.6, 7.0], [-0.9, 6.8, 0.4, 7.0]].map(s => [...O(s[0], s[1]), ...O(s[2], s[3])]), // round the worst hole in the lane from the road to the office
  pump_side: [[...O(-3.3, -1.75), ...O(-3.15, -3.8)]], // Suman, done with her work, out of the way of the handle
  pond_edge: [bank(9.3, -5.4), bank(10.1, -2.7), bank(7.1, -7.1), bank(9.6, -0.4), bank(4.5, -7.8)],
  pond_found: [bank(8.0, -4.6)], // where Mallika turns up: at the water's edge, with her feet in it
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

// Lines that would be untrue after chapter 2 have a second version: 'mla_hide_pump' is played instead of 'mla_hide' when the pump was mended.
export const versionsOf = (name, choices) => [choices?.ep2 && `${name}_${choices.ep2}`, name].filter(Boolean);
