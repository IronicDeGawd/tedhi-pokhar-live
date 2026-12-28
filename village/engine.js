// The village brain. Plain JS: no three.js, no browser APIs. The game calls step() once a village hour and moves people to the `who` orders.
// Stage 1: the agreed shape with made-up answers, so the game can be wired before the real rules land.

const FIRST_HOUR = 6, LAST_HOUR = 21, LAST_DAY = 7;

// From this hour on: [hour, place, doing, mood]
const DAY = {
  pintu: [[6, 'home_pintu', 'sleep'], [7, 'lane', 'walk'], [11, 'stall', 'make_tea', 'warm'], [12, 'panchayat', 'stand'], [17, 'stall', 'make_tea', 'warm'], [18, 'lane', 'walk'], [21, 'home_pintu', 'sleep']],
  shivnath: [[6, 'home_shivnath', 'sleep'], [7, 'shed', 'wash_buffalo'], [10, 'panchayat', 'stand'], [17, 'stall', 'talk', 'warm'], [20, 'home_shivnath', 'sleep']],
  girdhari: [[6, 'stall', 'make_tea', 'warm'], [21, 'home_girdhari', 'sleep']],
  gupta: [[6, 'home_gupta', 'sleep'], [9, 'tent_house', 'stand'], [13, 'tent_house', 'count_chairs', 'doubtful'], [14, 'tent_house', 'stand'], [18, 'stall', 'talk', 'warm'], [20, 'home_gupta', 'sleep']],
  savitri: [[6, 'home_savitri', 'sleep'], [7, 'pump', 'pump_water'], [10, 'panchayat', 'sit'], [16, 'mandir', 'pray'], [18, 'home_savitri', 'sleep']],
  raju: [[6, 'home_raju', 'sleep'], [8, 'lane', 'cycle', 'worried'], [9, 'fields', 'stand'], [17, 'lane', 'cycle', 'worried'], [18, 'stall', 'talk', 'warm'], [20, 'home_raju', 'sleep']],
  mallika: [[6, 'home_mallika', 'stand'], [7, 'shed', 'stand'], [9, 'pond', 'graze'], [17, 'shed', 'stand']],
  dog: [[6, 'stall', 'sleep'], [8, 'lane', 'walk'], [10, 'stall', 'sleep']],
  goats: [[6, 'home_gupta', 'graze'], [10, 'lane', 'graze'], [16, 'home_gupta', 'graze']],
  hens: [[6, 'home_girdhari', 'graze'], [12, 'lane', 'graze'], [17, 'home_girdhari', 'graze']],
};

const ordersAt = hour => Object.fromEntries(Object.entries(DAY).map(([id, list]) => {
  const [, place, doing, mood = 'calm'] = list.findLast(l => l[0] <= hour) || list[0];
  return [id, { place, doing, mood }];
}));

export function createVillage({ seed = 1, saved } = {}) {
  const s = saved ? JSON.parse(JSON.stringify(saved)) : { seed, day: 1, hour: FIRST_HOUR - 1, weather: 'clear', facts: {}, happened: [] };
  return {
    decide(ep, choice) { s.facts[`${ep}_${choice}`] = true; },
    saw(who, fact) { s.facts[fact] = true; },
    step() {
      if (s.day <= LAST_DAY) { s.hour++; if (s.hour > LAST_HOUR) { s.hour = FIRST_HOUR; s.day++; } }
      const over = s.day > LAST_DAY;
      return { day: Math.min(s.day, LAST_DAY), hour: over ? LAST_HOUR : s.hour, weather: s.weather, over, who: ordersAt(s.hour), possible: [], pick: null, news: [] };
    },
    happen(event) { s.happened.push(event); },
    why(event) { return event === 'crash' ? ['chairs_outside', 'shivnath_insulted', 'mallika_rough'] : []; },
    save() { return JSON.parse(JSON.stringify(s)); },
  };
}
