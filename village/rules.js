// "If these facts are true, change these facts." When several rules of one group fit, the most specific wins.
// when: { facts: { name: true | false | number (at least) | { below: n } }, knows: [[who, fact]], at: [[who, place]], doing: [[who, doing]], hour: [from, to], day: [from, to], weather }
// then: set (values), add (numbers, scaled by the villager's temper). once: 'game' (default) or 'day'. because: the facts that caused it (default: the true facts in when).

import { PEOPLE } from './routines.js';

// Tempers. The same fact moves each villager differently: <id>_anger grows by the rule's amount times this.
export const TEMPER = { shivnath: 1.5, raju: 1.3, gupta: 1.0, girdhari: 0.7, savitri: 0.5, pintu: 0.4, mallika: 1.0 };
export const FADE = 0.6; // each morning anger keeps this much, unless something fed it the day before

export const LAST_DAY = 9; // the letter comes on the ninth day. These are the story's days: a chapter kept waiting holds them up (src/story.js)

// What each episode choice makes true, and who knows it at once (Pintu is always with you).
// From chapter 2 on the fact is called what the episode file calls the choice's `layout`.
export const DECISIONS = {
  ep1: { meeting: 'chairs_outside', return: 'chairs_returned', keep: 'chairs_kept' },
  ep2: { pump: 'pump_fixed', road: 'road_fixed', split: 'half_done' },
  ep3: { girdhari: 'complaint_girdhari', gupta: 'complaint_gupta', search: 'mallika_found' },
  ep4: { pay: 'pintu_paid', bill: 'bill_paid', own: 'own_pocket' },
  ep5: { hide: 'visit_praise', show: 'visit_truth', savitri: 'visit_pradhan' },
  ep6: { pond: 'pond_searched', revote: 'revoted', share: 'two_pradhans' },
  ep7: { leave: 'letter_signed', tear: 'letter_torn', month: 'letter_answered' },
};
export const WITNESS = ['pintu'];
// From chapter 2 on you go and see at once what your answer has done. These people are there (the event of the choice's `then`, in src/events.js).
// Nobody is listed for the letter: who comes to that depends on the ending.
export const PRESENT = {
  ep2: { pump: ['girdhari', 'savitri', 'gupta', 'raju'], road: ['raju', 'shivnath', 'girdhari'], split: ['raju'] },
  ep3: { girdhari: ['gupta', 'girdhari', 'shivnath'], gupta: ['girdhari', 'gupta', 'shivnath'], search: ['shivnath', 'raju'] },
  ep4: { pay: ['gupta', 'savitri', 'shivnath'], bill: ['gupta', 'savitri', 'shivnath'], own: ['girdhari', 'savitri', 'raju', 'shivnath'] },
  ep5: { hide: ['shivnath', 'gupta', 'savitri', 'raju', 'girdhari'], show: ['raju', 'savitri', 'shivnath', 'girdhari'], savitri: ['savitri', 'girdhari', 'raju', 'shivnath'] },
  ep6: { pond: ['gupta', 'raju', 'shivnath', 'savitri', 'girdhari'], revote: ['savitri', 'gupta', 'shivnath', 'girdhari', 'raju'], share: ['savitri', 'gupta', 'shivnath', 'raju'] },
};

const ALL_AT_WEDDING = PEOPLE.map(id => [id, 'home_shivnath']); // so everyone knows how it went

export const RULES = [
  // The crash chain (PDF example): chairs outside -> Shivnath hears at the stall and feels insulted -> rough bath -> Mallika charges.
  { id: 'shivnath_hears_chairs', when: { knows: [['shivnath', 'chairs_outside']] }, set: { shivnath_insulted: true }, add: { shivnath_anger: 0.4 } },
  { id: 'rough_bath', when: { facts: { shivnath_insulted: true, shivnath_anger: 0.5 }, doing: [['shivnath', 'wash_buffalo']] }, set: { mallika_rough: true }, add: { mallika_anger: 0.8 } },

  // Chairs kept in the room past day 2 are returned late; Gupta ji minds.
  { id: 'chairs_late', when: { facts: { chairs_kept: true }, day: [3, LAST_DAY] }, set: { chairs_late: true }, add: { gupta_anger: 0.6 } },
  // The handpump. Money for the road puts the repair off at once. If nobody has decided anything by day 4, it has been put off as well.
  // Half a pipe coughs but does not run dry (pumpFor in src/story.js).
  { id: 'pump_passed_over', when: { facts: { road_fixed: true } }, set: { pump_put_off: true } },
  { id: 'pump_put_off', when: { facts: { pump_fixed: false, half_done: false, road_fixed: false }, day: [4, LAST_DAY] }, set: { pump_put_off: true }, because: [] },
  // Pintu slips off for tea at 11 and leaves the panchayat door open. He shuts it when he comes back.
  { id: 'door_left_open', group: 'door', once: 'day', when: { at: [['pintu', 'stall']], hour: [11, 11] }, set: { door_open: true }, because: [] },
  { id: 'door_shut', group: 'door', once: 'day', when: { at: [['pintu', 'panchayat']], facts: { door_open: true }, hour: [12, 21] }, set: { door_open: false } },
  // In the rain Shivnath hurries out of the shed and leaves it open.
  { id: 'shed_left_open', once: 'day', when: { weather: 'rain', at: [['shivnath', 'shed']] }, set: { shed_open: true }, because: ['rain'] },
  { id: 'shed_shut', once: 'day', when: { facts: { shed_open: true }, at: [['shivnath', 'home_shivnath']], hour: [20, 21] }, set: { shed_open: false } },

  // Chapter 2, the last fifty thousand: who feels passed over.
  { id: 'raju_no_road', when: { knows: [['raju', 'pump_fixed']] }, add: { raju_anger: 0.3 } },
  { id: 'savitri_no_water', when: { knows: [['savitri', 'road_fixed']] }, add: { savitri_anger: 0.4 } },
  // Which wedding it was depends on the money (weddingFor in src/story.js). With the road mended there is no water; people bring some
  // from home if the camps are on fair terms, and after the first two chapters they are not only when the chairs were sent back.
  { id: 'wed_mud', when: { facts: { wedding_held: true, pump_fixed: true }, at: ALL_AT_WEDDING }, set: { wed_mud: true } },
  { id: 'wed_split', when: { facts: { wedding_held: true, half_done: true }, at: ALL_AT_WEDDING }, set: { wed_split: true } },
  { id: 'wed_dry', when: { facts: { wedding_held: true, road_fixed: true, chairs_returned: true }, at: ALL_AT_WEDDING }, set: { wed_dry: true } },
  { id: 'wed_good', when: { facts: { wedding_held: true, road_fixed: true, chairs_returned: false }, at: ALL_AT_WEDDING }, set: { wed_good: true } },

  // Chapter 3, Mallika is missing: gone from the night of the wedding until you find her, or until she walks home by herself at four.
  { id: 'mallika_slips_away', when: { facts: { wedding_held: true, ep3_choice: false }, day: [4, LAST_DAY] }, set: { mallika_gone: true } },
  { id: 'post_found_empty', when: { facts: { mallika_gone: true }, at: [['shivnath', 'shed']] }, set: { mallika_gone: true } }, // nothing new, except that Shivnath knows it now
  { id: 'mallika_brought_home', when: { facts: { mallika_gone: true, mallika_found: true } }, set: { mallika_gone: false } },
  { id: 'mallika_walks_home', when: { facts: { mallika_gone: true, ep3_choice: true }, hour: [16, 21] }, set: { mallika_gone: false } },
  { id: 'gupta_accused', when: { knows: [['gupta', 'complaint_girdhari']] }, add: { gupta_anger: 0.6 } },
  { id: 'girdhari_accused', when: { knows: [['girdhari', 'complaint_gupta']] }, add: { girdhari_anger: 0.8 } },
  { id: 'shivnath_grateful', when: { knows: [['shivnath', 'mallika_found']] }, add: { shivnath_anger: -1 } },
  // You went to look for her and left the office open all day.
  { id: 'office_left_empty', when: { knows: [['pintu', 'mallika_found']] }, set: { register_eaten: true } },

  // Chapter 4, Pintu's strike: he sits down at the panchayat until he has your answer. Paid last, he keeps what he hears to himself for that day and the next.
  { id: 'strike_begins', when: { facts: { ep3_choice: true, ep4_choice: false }, at: [['pintu', 'panchayat']], day: [5, LAST_DAY], hour: [10, 19] }, set: { pintu_on_strike: true }, because: [] },
  { id: 'strike_over', when: { facts: { pintu_on_strike: true, ep4_choice: true } }, set: { pintu_on_strike: false } },
  { id: 'pintu_says_little', when: { facts: { bill_paid: true }, day: [5, 6] }, set: { pintu_quiet: true } },
  { id: 'pintu_speaks_again', when: { facts: { pintu_quiet: true }, day: [7, LAST_DAY] }, set: { pintu_quiet: false } },
  // Paid last, he minds it: with his easy temper (0.4) that is 0.6, enough to look annoyed for a day or two before it fades.
  { id: 'pintu_unpaid', when: { knows: [['pintu', 'bill_paid']] }, add: { pintu_anger: 1.5 } },
  { id: 'gupta_unpaid', when: { knows: [['gupta', 'pintu_paid']] }, add: { gupta_anger: 0.5 } },
  { id: 'gupta_content', when: { knows: [['gupta', 'bill_paid']] }, add: { gupta_anger: -1 } },

  // Chapter 5, the MLA: Shivnath minds the truth, Savitri Devi minds not being asked. (That all was called well comes out a day later: truth_out.)
  { id: 'shivnath_ashamed', when: { knows: [['shivnath', 'visit_truth']] }, add: { shivnath_anger: 0.4 } },
  { id: 'savitri_heard', when: { knows: [['savitri', 'visit_pradhan']] }, add: { savitri_anger: -1 } },

  // Chapter 6, the coin: enemies who have been wet together, and a sore loser.
  { id: 'wet_together', when: { knows: [['shivnath', 'pond_searched'], ['gupta', 'pond_searched']] }, add: { shivnath_anger: -0.5, gupta_anger: -0.5 } },
  { id: 'gupta_beaten', when: { knows: [['gupta', 'revoted']] }, add: { gupta_anger: 0.5 } },
];
