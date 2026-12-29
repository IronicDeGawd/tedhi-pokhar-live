// The village brain. Plain JS: no three.js, no browser APIs, so it runs in the game and in tests.
// The game calls step() once a village hour, walks people to the `who` orders, and calls happen() for the event it shows.
// Code decides what is true here; 105B only words it (server/tell.js).
import { ROUTINES, PEOPLE, versionOf, orderAt } from './routines.js';
import { RULES, TEMPER, FADE, DECISIONS, WITNESS, PRESENT, LAST_DAY } from './rules.js';
import { EVENTS, FIXED } from './events/index.js';
import { endingOf } from './endings.js';

const FIRST_HOUR = 6, LAST_HOUR = 21;
const IDS = Object.keys(ROUTINES);
const BUSY = new Set(['sleep', 'walk', 'cycle', 'wash_buffalo', 'pump_water', 'count_chairs', 'pray', 'charge']); // too busy to pass on news (making tea is not)

// mulberry32: small, seedable, and its whole state is one number, so it saves as JSON.
function nextRandom(s) {
  let t = (s.rng = (s.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const truthy = v => v === true || (typeof v === 'number' && v > 0) || (typeof v === 'string' && v !== '');

// Does one fact meet its condition? true: it holds. false: it does not. A number: at least that much. { below: n }: under n.
function factHolds(value, want) {
  if (want === true) return truthy(value);
  if (want === false) return !truthy(value);
  if (typeof want === 'number') return typeof value === 'number' && value >= want;
  if (want && typeof want.below === 'number') return (typeof value === 'number' ? value : 0) < want.below;
  return value === want;
}

// Does a whole `when` hold right now? ctx: { s, who }
export function holds(when = {}, { s, who }) {
  for (const [k, want] of Object.entries(when.facts || {})) if (!factHolds(s.facts[k], want)) return false;
  for (const [id, f] of when.knows || []) if (!s.known[id]?.includes(f)) return false;
  for (const [id, place] of when.at || []) if (who[id]?.place !== place) return false;
  for (const [id, doing] of when.doing || []) if (who[id]?.doing !== doing) return false;
  if (when.hour && (s.hour < when.hour[0] || s.hour > when.hour[1])) return false;
  if (when.day && (s.day < when.day[0] || s.day > when.day[1])) return false;
  if (when.weather && s.weather !== when.weather) return false;
  return true;
}

export const specificity = (when = {}) => Object.keys(when.facts || {}).length + (when.knows || []).length + (when.at || []).length + (when.doing || []).length + ['hour', 'day', 'weather'].filter(k => when[k]).length;

// The true facts a `when` rests on: what why() walks back through.
const causesOf = (when = {}, s) => [...Object.entries(when.facts || {}).filter(([k, w]) => (w === true || typeof w === 'string') && typeof s.facts[k] === 'boolean').map(([k]) => k), ...(when.knows || []).map(([, f]) => f)];

// Of the rules that fit now, each group keeps only its most specific one (ties: the first listed).
export function chooseRules(rules, ctx, done = () => false) {
  const best = new Map();
  rules.forEach((r, i) => {
    if (done(r) || !holds(r.when, ctx)) return;
    const g = r.group || `#${i}`, n = specificity(r.when), had = best.get(g);
    if (!had || n > had.n) best.set(g, { r, n });
  });
  return [...best.values()].map(b => b.r);
}

export function createVillage({ seed = 1, saved } = {}) {
  const s = saved ? JSON.parse(JSON.stringify(saved)) : {
    seed, rng: seed >>> 0, day: 1, hour: FIRST_HOUR - 1, weather: 'clear', started: false,
    facts: {}, log: [], known: Object.fromEntries(IDS.map(id => [id, []])),
    fired: {}, fed: {}, happened: [], chances: {}, saw: {}, who: {},
  };

  function know(id, fact) { if (s.known[id] && !s.known[id].includes(fact)) s.known[id].push(fact); }

  // Every change goes in the log with what caused it, so why() can follow it back.
  function setFact(fact, value, because = []) {
    if (s.facts[fact] === value) return;
    s.facts[fact] = value;
    s.log.push({ fact, value, day: s.day, hour: s.hour, because: [...new Set(because)] });
  }

  // Numbers in sets/add are anger and the like: they grow by the amount times the villager's temper.
  function addFact(fact, amount, because) {
    const id = fact.split('_')[0], scaled = amount * (TEMPER[id] ?? 1);
    setFact(fact, Math.max(0, Math.min(1, Math.round(((s.facts[fact] || 0) + scaled) * 100) / 100)), because); // a negative amount calms them down
    if (scaled > 0) s.fed[fact] = s.day;
  }

  function apply(changes, because) {
    for (const [k, v] of Object.entries(changes || {})) typeof v === 'number' ? addFact(k, v, because) : setFact(k, v, because);
  }

  function morning() {
    const r = nextRandom(s);
    s.weather = r < 0.2 ? 'rain' : r < 0.5 ? 'cloudy' : 'clear';
    setFact('rain', s.weather === 'rain');
    for (const [k, v] of Object.entries(s.facts)) { // feelings fade unless something fed them yesterday or today
      if (!k.endsWith('_anger') || typeof v !== 'number' || (s.fed[k] ?? -9) >= s.day - 1) continue;
      setFact(k, Math.round(v * FADE * 100) / 100 < 0.05 ? 0 : Math.round(v * FADE * 100) / 100);
    }
  }

  // What is fixed for this hour: a big day, or what an earlier choice brings back. Its people come to its place for its hours: everyone on a big day, otherwise its `who`.
  // A fixed event's needs today, or null if it is not fixed for today. One with `days` comes on each of those days, with that day's facts added.
  const fixedToday = e => e.days ? (e.days[s.day] ? { ...e.needs, facts: { ...e.needs?.facts, ...e.days[s.day].facts } } : null) : e.day === s.day ? (e.needs || {}) : null;
  const fixedNow = () => FIXED.find(e => s.hour >= e.hour && s.hour < e.hour + e.lasts && fixedToday(e) && holds(fixedToday(e), { s, who: {} }));
  const gathering = () => !!fixedNow()?.big;

  function orders() {
    const who = {}, fixed = fixedNow();
    for (const id of IDS) {
      const called = fixed && (fixed.big ? PEOPLE.includes(id) : fixed.who.includes(id));
      const o = called ? { place: fixed.place, doing: !fixed.big ? 'talk' : s.hour === fixed.hour ? 'walk' : 'sit', mood: 'calm' } : orderAt(id, versionOf(id, s.facts, s.weather), s.hour);
      if (s.facts[`${id}_anger`] >= 0.5 && o.doing !== 'sleep') o.mood = 'annoyed';
      if (s.saw[id] === `${s.day}:${s.hour - 1}` && o.doing !== 'sleep') o.mood = 'surprised';
      who[id] = o;
    }
    return who;
  }

  // Rules run until nothing changes (a few passes at most), so a chain can move on within the hour.
  function runRules(who) {
    for (let pass = 0; pass < 4; pass++) {
      const key = r => r.once === 'day' ? `${r.id}@${s.day}` : r.id;
      const fit = chooseRules(RULES, { s, who }, r => s.fired[key(r)]);
      if (!fit.length) return;
      for (const r of fit) {
        s.fired[key(r)] = true;
        const because = r.because ?? causesOf(r.when, s);
        apply(r.set, because); apply(r.add, because);
        for (const [id] of [...(r.when.knows || []), ...(r.when.at || []), ...(r.when.doing || [])]) for (const f of Object.keys(r.set || {})) know(id, f);
      }
    }
  }

  // News passes when two people meet at one place with time to talk: each tells the other the newest thing they know that the other does not.
  function gossip(who) {
    const news = [], awake = PEOPLE.filter(id => !BUSY.has(who[id].doing));
    for (const a of awake) for (const b of awake) {
      if (a === b || who[a].place !== who[b].place || s.facts[`${a}_quiet`]) continue; // someone who has gone quiet listens, but tells nobody
      const fact = s.known[a].findLast(f => truthy(s.facts[f]) && !s.known[b].includes(f));
      if (fact) news.push({ from: a, to: b, fact });
    }
    for (const n of news) know(n.to, n.fact);
    return news;
  }

  // Events come from routines meeting: its people are at its place this hour, its needs hold, and its chance is above 0.
  function chanceOf(e, ctx) {
    let best = { chance: e.chance?.base ?? 0, because: [], n: -1 };
    for (const w of e.chance?.when || []) if (holds(w, ctx) && specificity(w) > best.n) best = { chance: w.chance, because: causesOf(w, s), n: specificity(w) };
    return best;
  }

  function possibleNow(who) {
    const ctx = { s, who }, out = [];
    s.chances = {};
    for (const e of Object.values(EVENTS)) {
      if (s.happened.some(h => h.event === e.id) && !e.repeat) continue;
      if (!(e.who || []).every(id => who[id]?.place === e.place && who[id].doing !== 'sleep')) continue;
      if (e.hours && (s.hour < e.hours[0] || s.hour > e.hours[1])) continue;
      const fixed = FIXED.includes(e), needs = fixed ? fixedToday(e) : e.needs;
      if (fixed && (!needs || s.hour !== e.hour)) continue;
      if (!e.big && gathering()) continue; // nothing else happens while the village is gathered
      if (!holds(needs, ctx)) continue;
      const c = chanceOf(e, ctx);
      if (c.chance <= 0) continue;
      s.chances[e.id] = { chance: c.chance, because: [...causesOf(needs, s), ...c.because] };
      out.push(e.id);
    }
    return out.sort();
  }

  function roll(possible) {
    const fixed = possible.find(id => FIXED.includes(EVENTS[id]));
    if (fixed) return fixed;
    const r = nextRandom(s), total = possible.reduce((t, id) => t + s.chances[id].chance, 0), scale = Math.max(1, total);
    let at = 0;
    for (const id of possible) if (r < (at += s.chances[id].chance / scale)) return id;
    return null;
  }

  // The verdict (skeleton, content to be agreed): each villager is for Nikhil unless still angry. The balance is for minus against.
  function giveVerdict() {
    const against = PEOPLE.filter(id => (s.facts[`${id}_anger`] || 0) >= 0.5), votes = PEOPLE.length - 2 * against.length;
    setFact('verdict_balance', votes, ['verdict']);
    setFact('verdict_against', against.join(' '), ['verdict']);
    setFact('verdict_outcome', votes >= 4 ? 'good' : votes >= 0 ? 'mixed' : 'bad', ['verdict']);
  }

  function result(news = []) {
    const over = s.day > LAST_DAY;
    return {
      day: Math.min(s.day, LAST_DAY), hour: over ? LAST_HOUR : s.hour, weather: s.weather, over,
      who: JSON.parse(JSON.stringify(s.who)), possible: over ? [] : [...(s.possible || [])], pick: over ? null : s.pick ?? null, news,
      ending: s.facts.ending ?? null, // set once the letter is answered (chapter 7); the game shows this ending
    };
  }

  return {
    // The player's choice in an episode. Pintu is with you, so he knows it at once, and so does whoever is there when it shows.
    decide(ep, choice) {
      const fact = DECISIONS[ep]?.[choice];
      if (!fact) return;
      setFact(fact, true); setFact(`${ep}_choice`, choice);
      for (const id of [...WITNESS, ...(PRESENT[ep]?.[choice] || [])]) know(id, fact);
      // Answering the letter settles the ending, from every choice made (endings.js, the same rule as the game's).
      const made = Object.fromEntries(Object.keys(DECISIONS).map(e => [e, s.facts[`${e}_choice`]]).filter(([, c]) => c));
      const ending = endingOf(made);
      if (ending) setFact('ending', ending, Object.keys(made).map(e => DECISIONS[e][made[e]]));
    },
    // The player did something and this villager saw it.
    saw(id, fact) {
      if (typeof fact !== 'string' || !/^[a-z][a-z0-9_]*$/.test(fact)) return;
      setFact(fact, true); know(id, fact);
    },
    step() {
      if (s.day > LAST_DAY) return result();
      if (!s.started) { s.started = true; s.hour = FIRST_HOUR; morning(); }
      else if (++s.hour > LAST_HOUR) { s.hour = FIRST_HOUR; s.day++; if (s.day > LAST_DAY) return result(); morning(); }
      s.who = orders();
      runRules(s.who);
      s.who = orders(); // a rule can change moods and versions within the hour
      const news = gossip(s.who);
      runRules(s.who);
      s.possible = possibleNow(s.who);
      s.pick = roll(s.possible);
      return result(news);
    },
    // The event the game shows, picked from now.possible. Whoever is there sees it.
    happen(event) {
      const e = EVENTS[event];
      if (!e || !(s.possible || []).includes(event)) return false;
      s.happened.push({ event, day: s.day, hour: s.hour });
      setFact(event, true, s.chances[event]?.because || []);
      apply(e.sets, [event]);
      if (e.verdict) giveVerdict();
      for (const id of IDS) if (s.who[id]?.place === e.place || (e.who || []).includes(id)) {
        know(id, event); for (const f of Object.keys(e.sets || {})) if (typeof e.sets[f] === 'boolean') know(id, f);
        s.saw[id] = `${s.day}:${s.hour}`;
      }
      s.possible = s.possible.filter(id => id !== event); s.pick = null;
      return true;
    },
    // The facts that led to an event (or a fact), oldest first. The event itself is not in the list.
    why(event) {
      const first = new Map(); // fact -> index of the log entry that first made it true
      s.log.forEach((l, i) => { if (truthy(l.value) && !first.has(l.fact)) first.set(l.fact, i); });
      const seen = new Set(), walk = f => { const i = first.get(f); if (i === undefined) return; for (const c of s.log[i].because) if (!seen.has(c)) { seen.add(c); walk(c); } };
      walk(event);
      return [...seen].filter(f => first.has(f)).sort((a, b) => first.get(a) - first.get(b));
    },
    save() { return JSON.parse(JSON.stringify(s)); },
  };
}
