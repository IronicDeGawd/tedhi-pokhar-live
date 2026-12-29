// Each villager's day in 2 to 4 versions. From this hour on: [hour, place, doing, mood?, with?]
// The PDF's cast table gives the anchors (Shivnath 7 washes Mallika, 10 panchayat, 5 tea stall, 8 home, and so on).
export const ROUTINES = {
  pintu: {
    normal: [[6, 'home_pintu', 'sleep'], [7, 'panchayat', 'walk', 'warm'], [11, 'stall', 'talk', 'warm'], [12, 'panchayat', 'walk', 'warm'], [17, 'stall', 'talk', 'warm'], [18, 'panchayat', 'stand'], [20, 'home_pintu', 'sleep']],
    rain: [[6, 'home_pintu', 'sleep'], [7, 'panchayat', 'sit'], [11, 'stall', 'talk', 'warm'], [13, 'panchayat', 'sit'], [17, 'stall', 'talk'], [19, 'home_pintu', 'sleep']],
    strike: [[6, 'home_pintu', 'sleep'], [8, 'panchayat', 'stand', 'annoyed'], [20, 'home_pintu', 'sleep']],
  },
  shivnath: {
    normal: [[6, 'home_shivnath', 'sleep'], [7, 'shed', 'wash_buffalo', 'calm', 'mallika'], [10, 'panchayat', 'stand'], [12, 'peepal', 'sit'], [17, 'stall', 'talk', 'warm'], [20, 'home_shivnath', 'sleep']],
    upset: [[6, 'home_shivnath', 'sleep'], [7, 'shed', 'wash_buffalo', 'annoyed', 'mallika'], [10, 'panchayat', 'argue', 'annoyed'], [12, 'home_shivnath', 'sit', 'annoyed'], [17, 'peepal', 'sit', 'annoyed'], [20, 'home_shivnath', 'sleep']],
    rain: [[6, 'home_shivnath', 'sleep'], [7, 'shed', 'wash_buffalo', 'calm', 'mallika'], [10, 'panchayat', 'sit'], [13, 'home_shivnath', 'sit'], [17, 'stall', 'sit'], [20, 'home_shivnath', 'sleep']],
    waiting: [[6, 'home_shivnath', 'sleep'], [7, 'shed', 'stand', 'worried'], [20, 'home_shivnath', 'sleep']], // beside the empty post
  },
  girdhari: {
    normal: [[6, 'stall', 'make_tea', 'warm'], [21, 'home_girdhari', 'sleep']],
    upset: [[6, 'stall', 'make_tea', 'worried'], [14, 'stall', 'sweep', 'worried'], [15, 'stall', 'make_tea', 'worried'], [21, 'home_girdhari', 'sleep']],
    rain: [[6, 'stall', 'make_tea', 'worried'], [21, 'home_girdhari', 'sleep']],
  },
  gupta: {
    normal: [[6, 'home_gupta', 'sleep'], [9, 'tent_house', 'stand'], [13, 'tent_house', 'count_chairs', 'doubtful'], [14, 'tent_house', 'stand'], [18, 'stall', 'talk', 'warm'], [20, 'home_gupta', 'sleep']],
    upset: [[6, 'home_gupta', 'sleep'], [9, 'tent_house', 'stand', 'annoyed'], [11, 'panchayat', 'stand', 'annoyed'], [13, 'tent_house', 'count_chairs', 'annoyed'], [14, 'tent_house', 'stand', 'annoyed'], [18, 'stall', 'talk', 'doubtful'], [20, 'home_gupta', 'sleep']],
    rain: [[6, 'home_gupta', 'sleep'], [9, 'tent_house', 'stand', 'worried'], [13, 'tent_house', 'count_chairs', 'worried'], [14, 'tent_house', 'sit'], [18, 'stall', 'talk'], [20, 'home_gupta', 'sleep']],
  },
  savitri: {
    normal: [[6, 'home_savitri', 'sleep'], [7, 'pump', 'pump_water'], [8, 'home_savitri', 'sweep'], [10, 'panchayat', 'sit'], [16, 'mandir', 'pray'], [17, 'home_savitri', 'sit'], [20, 'home_savitri', 'sleep']],
    upset: [[6, 'home_savitri', 'sleep'], [7, 'pump', 'pump_water', 'annoyed'], [8, 'home_savitri', 'sweep', 'annoyed'], [10, 'panchayat', 'sit', 'annoyed'], [16, 'mandir', 'pray'], [17, 'home_savitri', 'sit'], [20, 'home_savitri', 'sleep']],
    rain: [[6, 'home_savitri', 'sleep'], [7, 'pump', 'pump_water', 'worried'], [8, 'home_savitri', 'sit'], [10, 'panchayat', 'sit'], [16, 'home_savitri', 'sit'], [20, 'home_savitri', 'sleep']],
  },
  raju: {
    normal: [[6, 'home_raju', 'sleep'], [8, 'lane', 'cycle', 'worried'], [9, 'fields', 'stand'], [17, 'lane', 'cycle', 'worried'], [18, 'stall', 'talk', 'warm'], [20, 'home_raju', 'sleep']],
    upset: [[6, 'home_raju', 'sleep'], [8, 'lane', 'cycle', 'annoyed'], [9, 'fields', 'stand', 'annoyed'], [17, 'lane', 'cycle', 'annoyed'], [18, 'home_raju', 'sit', 'annoyed'], [20, 'home_raju', 'sleep']],
    rain: [[6, 'home_raju', 'sleep'], [8, 'lane', 'cycle', 'worried'], [9, 'fields', 'stand', 'worried'], [17, 'lane', 'cycle', 'worried'], [18, 'home_raju', 'sit'], [20, 'home_raju', 'sleep']], // the stall is full in the rain
  },
  mallika: {
    normal: [[6, 'shed', 'stand'], [7, 'shed', 'stand', 'calm', 'shivnath'], [9, 'pond', 'graze'], [17, 'shed', 'stand']],
    upset: [[6, 'shed', 'stand'], [7, 'shed', 'stand', 'annoyed', 'shivnath'], [8, 'lane', 'charge', 'annoyed'], [9, 'pond', 'graze', 'annoyed'], [17, 'shed', 'stand']],
    rain: [[6, 'shed', 'stand'], [7, 'shed', 'stand', 'calm', 'shivnath'], [10, 'pond', 'graze'], [15, 'shed', 'stand']],
    gone: [[6, 'pond', 'graze']],
  },
  dog: {
    normal: [[6, 'stall', 'sleep'], [8, 'lane', 'walk'], [10, 'stall', 'sleep'], [17, 'lane', 'walk'], [18, 'stall', 'sleep']],
    fed: [[6, 'stall', 'sleep'], [7, 'panchayat', 'walk', 'warm'], [8, 'lane', 'walk', 'warm'], [9, 'panchayat', 'sit', 'warm'], [17, 'lane', 'walk', 'warm'], [18, 'panchayat', 'sit', 'warm'], [20, 'stall', 'sleep']],
    rain: [[6, 'stall', 'sleep']],
  },
  goats: {
    normal: [[6, 'home_gupta', 'graze'], [10, 'lane', 'graze'], [11, 'panchayat', 'graze'], [12, 'peepal', 'graze'], [16, 'home_gupta', 'graze']],
    rain: [[6, 'home_gupta', 'graze'], [11, 'panchayat', 'graze'], [12, 'home_gupta', 'graze']],
  },
  hens: {
    normal: [[6, 'home_girdhari', 'graze'], [12, 'lane', 'graze'], [17, 'home_girdhari', 'graze']],
    rain: [[6, 'home_girdhari', 'graze']],
  },
};

export const PEOPLE = ['pintu', 'shivnath', 'girdhari', 'gupta', 'savitri', 'raju'];
export const ANIMALS = ['mallika', 'dog', 'goats', 'hens'];

// Facts pick the version: what a chapter does to someone's day first, then rain, then upset when anger is high (fed for the dog). Otherwise normal.
export function versionOf(id, facts, weather) {
  const r = ROUTINES[id];
  if (id === 'pintu' && facts.pintu_on_strike) return 'strike';
  if (id === 'mallika' && facts.mallika_gone) return 'gone';
  if (id === 'shivnath' && facts.mallika_gone) return 'waiting';
  if (id === 'dog' && facts.fed_dog && weather !== 'rain') return 'fed';
  if (weather === 'rain' && r.rain) return 'rain';
  if (r.upset && (facts[`${id}_anger`] || 0) >= 0.5) return 'upset';
  return 'normal';
}

export function orderAt(id, version, hour) {
  const list = ROUTINES[id][version];
  const [, place, doing, mood = 'calm', withId] = list.findLast(l => l[0] <= hour) || list[0];
  return withId ? { place, doing, mood, with: withId } : { place, doing, mood };
}
