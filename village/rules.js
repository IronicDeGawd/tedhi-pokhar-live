// "If these facts are true, change these facts." When several rules of one group fit, the most specific wins.
// when: { facts: { name: true | false | number (at least) | { below: n } }, knows: [[who, fact]], at: [[who, place]], doing: [[who, doing]], hour: [from, to], day: [from, to], weather }
// then: set (values), add (numbers, scaled by the villager's temper). once: 'game' (default) or 'day'. because: the facts that caused it (default: the true facts in when).

// Tempers. The same fact moves each villager differently: <id>_anger grows by the rule's amount times this.
export const TEMPER = { shivnath: 1.5, raju: 1.3, gupta: 1.0, girdhari: 0.7, savitri: 0.5, pintu: 0.4, mallika: 1.0 };
export const FADE = 0.6; // each morning anger keeps this much, unless something fed it the day before

// What each episode choice makes true, and who knows it at once (Pintu is always with you).
export const DECISIONS = {
  ep1: { meeting: 'chairs_outside', return: 'chairs_returned', keep: 'chairs_kept' },
};
export const WITNESS = ['pintu'];

export const RULES = [
  // The crash chain (PDF example): chairs outside -> Shivnath hears at the stall and feels insulted -> rough bath -> Mallika charges.
  { id: 'shivnath_hears_chairs', when: { knows: [['shivnath', 'chairs_outside']] }, set: { shivnath_insulted: true }, add: { shivnath_anger: 0.4 } },
  { id: 'rough_bath', when: { facts: { shivnath_insulted: true, shivnath_anger: 0.5 }, doing: [['shivnath', 'wash_buffalo']] }, set: { mallika_rough: true }, add: { mallika_anger: 0.8 } },

  // Chairs kept in the room past day 2 are returned late; Gupta ji minds.
  { id: 'chairs_late', when: { facts: { chairs_kept: true }, day: [3, 7] }, set: { chairs_late: true }, add: { gupta_anger: 0.6 } },
  // The handpump: nobody decided to fix it, so by day 4 the repair has been put off. (No episode decides this yet.)
  { id: 'pump_put_off', when: { facts: { pump_fixed: false }, day: [4, 7] }, set: { pump_put_off: true }, because: [] },
  // Pintu slips off for tea at 11 and leaves the panchayat door open. He shuts it when he comes back.
  { id: 'door_left_open', group: 'door', once: 'day', when: { at: [['pintu', 'stall']], hour: [11, 11] }, set: { door_open: true }, because: [] },
  { id: 'door_shut', group: 'door', once: 'day', when: { at: [['pintu', 'panchayat']], facts: { door_open: true }, hour: [12, 21] }, set: { door_open: false } },
  // In the rain Shivnath hurries out of the shed and leaves it open.
  { id: 'shed_left_open', once: 'day', when: { weather: 'rain', at: [['shivnath', 'shed']] }, set: { shed_open: true }, because: ['rain'] },
  { id: 'shed_shut', once: 'day', when: { facts: { shed_open: true }, at: [['shivnath', 'home_shivnath']], hour: [20, 21] }, set: { shed_open: false } },
];
