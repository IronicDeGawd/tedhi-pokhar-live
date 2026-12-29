// /api/tell: a villager's live line. Code decides what is true; 105B only words it, and every line it writes is checked.
import { readFileSync, existsSync } from 'node:fs';

const WORDS = JSON.parse(readFileSync(new URL('../village/words.json', import.meta.url), 'utf8'));
const EVENTS = new URL('../village/events/', import.meta.url);
export const KINDS = ['react', 'news', 'why', 'chat', 'verdict'];
const MOODS = ['calm', 'warm', 'worried', 'doubtful', 'surprised', 'annoyed'];
export const MAX_HEARD = 200, MAX_LINE = 160, MAX_FACTS = 12;

// One Bulbul voice per person, the same as in src/voices.js.
export const VOICES = { pintu: ['sunny', 1.1], shivnath: ['ratan', 0.95], girdhari: ['anand', 0.95], gupta: ['vijay', 1.0], savitri: ['roopa', 0.95], raju: ['mohit', 1.15] };
const PEOPLE = {
  pintu: 'cheerful and takes shortcuts, the office assistant, a man',
  shivnath: "proud, the pradhan's husband, a man",
  girdhari: 'soft-hearted and cries easily, the tea seller, a man',
  gupta: 'greedy but polite, owns the tent house, a man',
  savitri: 'quiet and notices everything, the pradhan, a woman',
  raju: 'hot-headed and always late, the cyclist who carries milk, a man',
};
const ASK = {
  react: 'React to what just happened, as you see it.',
  news: 'Tell Nikhil the news you heard.',
  why: 'Nikhil asks how the trouble began. Tell him the causes, in the order given.',
  chat: 'Answer what Nikhil said, only from what you know. If you do not know, say so.',
  verdict: "Give the village's verdict on Nikhil's nine days here, only from the facts.",
};

const id = v => typeof v === 'string' && /^[a-z][a-z0-9_]{0,40}$/.test(v);
// A fact id, or an event id (why() chains go through events), to the sentence behind it.
export const sentence = f => (Object.hasOwn(WORDS.facts, f) && WORDS.facts[f]) || (Object.hasOwn(WORDS.events, f) && WORDS.events[f]) || null;

// Checks the browser's request. Returns an error code, or null when it is fine.
export function badTell(b) {
  if (!b || typeof b !== 'object') return 'bad_json';
  if (typeof b.who !== 'string' || !Object.hasOwn(VOICES, b.who)) return 'bad_who';
  if (!KINDS.includes(b.kind)) return 'bad_kind';
  if (b.event != null && !(id(b.event) && Object.hasOwn(WORDS.events, b.event))) return 'bad_event';
  if (b.choice != null && !(id(b.choice) && Object.hasOwn(WORDS.choices, b.choice))) return 'bad_choice';
  if (b.heard != null && (typeof b.heard !== 'string' || b.heard.length > MAX_HEARD)) return 'bad_heard';
  if (b.facts != null && (!Array.isArray(b.facts) || b.facts.length > MAX_FACTS || !b.facts.every(f => id(f) && sentence(f)))) return 'bad_facts';
  if (b.mood != null && !MOODS.includes(b.mood)) return 'bad_mood';
  return null;
}

// At most two causes: where it began and what came just before. Longer chains came out as half a story.
export const causes = facts => !facts?.length ? [] : facts.length <= 2 ? [...facts] : [facts[0], facts[facts.length - 1]];

// Everything the line may draw on. Names and numbers in the line must come from here.
// A name the player said in English ("Raju") counts as said.
function material(b) {
  const heard = (b.heard || '').toLowerCase(), said = Object.entries(WORDS.names).filter(([k]) => heard.includes(k)).map(([, n]) => n);
  return [WORDS.names[b.who], WORDS.names.nikhil, b.event && WORDS.events[b.event], b.choice && WORDS.choices[b.choice], ...causes(b.facts).map(sentence), b.heard || '', ...said].filter(Boolean).join(' ');
}

export function lineRequest(b, model) {
  const names = Object.values(WORDS.names).join(', ');
  const system = [
    `You are ${WORDS.names[b.who]} in the village of टेढ़ी पोखर: ${PEOPLE[b.who]}. You speak to निखिल, the new secretary.`,
    ASK[b.kind],
    `Mood: ${b.mood || 'calm'}.`,
    'Reply with one or two short spoken Hindi sentences in Devanagari script only, under 100 characters in all. No English letters.',
    'Speak to Nikhil with respect, as आप.',
    'Use only the facts given below. Do not add anything that is not there.',
    `Name nobody who is not in the facts below or in what Nikhil said. Spell names exactly as in this list: ${names}.`,
    'Write no numbers unless they are in the facts.',
    b.kind === 'chat' ? 'Do not ask any question. Answer only what he asked, then stop.' : 'Do not ask any question.',
    'Reply with the line only, no quotes and no explanation.',
  ].join('\n');
  const known = causes(b.facts).map((f, i) => `${b.kind === 'why' ? `Cause ${i + 1}` : 'You know'}: ${sentence(f)}`);
  const user = [
    b.choice && `Nikhil's decision: ${WORDS.choices[b.choice]}`,
    ...(b.kind === 'why' ? known : []),
    b.event && b.kind !== 'why' && `What happened: ${WORDS.events[b.event]}`, // Nikhil has seen the result; why tells only the start
    ...(b.kind === 'why' ? [] : known),
    b.heard && `Nikhil said: ${JSON.stringify(b.heard)}`,
  ].filter(Boolean).join('\n') || 'Nothing has happened yet.';
  return { model, messages: [{ role: 'system', content: system }, { role: 'user', content: user }], max_tokens: 200, temperature: 0.5 };
}

const NAMES = Object.values(WORDS.names).map(n => n.split(' ')[0]);
const LINE_CHARS = /^[\u0900-\u097F\s.,!?'"\-–—…:;।॥0-9]+$/u;

// Null if the line can be voiced, otherwise why not. No kind may ask: in chat the questions were beside the point.
export function badLine(text, b) {
  if (typeof text !== 'string' || !text) return 'empty';
  if (text.length > MAX_LINE) return 'too_long';
  if (!LINE_CHARS.test(text) || !/[\u0900-\u097F]/u.test(text)) return 'not_devanagari';
  if (text.includes('?')) return 'question';
  const from = material(b);
  if (NAMES.some(n => text.includes(n) && !from.includes(n))) return 'new_name';
  if ((text.match(/[0-9०-९]+/gu) || []).some(n => !from.includes(n))) return 'new_number';
  return null;
}

export const clean = s => typeof s === 'string' ? s.trim().replace(/^["'“”‘’]+|["'“”‘’]+$/gu, '').trim() : '';

// The written line, used when 105B is off, slow or fails its check. True by construction.
export function writtenLine(b) {
  if (b.kind === 'react' && b.event) {
    const file = new URL(`${b.event}.json`, EVENTS);
    if (existsSync(file)) { const tell = JSON.parse(readFileSync(file, 'utf8')).tell; if (typeof tell === 'string' && tell) return tell; }
    return WORDS.events[b.event];
  }
  if ((b.kind === 'why' || b.kind === 'news') && b.facts?.length) return causes(b.facts).map(sentence).join(' ');
  return WORDS.fallback[b.kind];
}
