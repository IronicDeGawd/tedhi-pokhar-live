// Stands in for Sarvam: no network, no credits. Load it before the server: node --import ./server/test/fake-sarvam.js server/index.js
// It hears a recording that is really just text, and matches only the replies in replies.json. So it proves the way
// from the recording to the choice, for every chapter. How well the real Prism understands people is match.js.
import { readFileSync } from 'node:fs';

const { _note, ...REPLIES } = JSON.parse(readFileSync(new URL('./replies.json', import.meta.url), 'utf8'));
const EPISODES = Object.fromEntries(Object.keys(REPLIES).map(id => [id, JSON.parse(readFileSync(new URL(`../../public/episodes/${id}.json`, import.meta.url), 'utf8'))]));
const json = body => new Response(JSON.stringify(body), { status: 200 });

function match({ state, questions: { decision: { criteria } } }) {
  const [id, ep] = Object.entries(EPISODES).find(([, e]) => state.startsWith(e.context)); // the server must have asked about the right chapter
  const said = JSON.parse(state.slice(state.lastIndexOf('eplied: ') + 8)), sure = 'confirm_yes' in criteria;
  let best = Object.entries(REPLIES[id]).find(([, list]) => list.includes(said))?.[0] ?? 'null', p = 0.9;
  if (said.startsWith('शायद ')) { best = said.slice(5); p = 0.5; } // "maybe <id>": half sure
  if (sure && said === 'हाँ') best = 'confirm_yes';
  if (sure && said === 'नहीं') best = 'confirm_no';
  if (best === 'null') best = 'unclear';
  if (!(best in criteria) || Object.keys(ep.choices).some(c => !sure && !(c in criteria))) return {}; // never asked for: no answer
  const rest = Object.keys(criteria).filter(k => k !== best);
  return { [best]: p, ...Object.fromEntries(rest.map(k => [k, (1 - p) / rest.length])) };
}

globalThis.fetch = async (url, { body }) => {
  const path = new URL(url).pathname;
  if (path === '/speech-to-text') return json({ transcript: await body.get('file').text() });
  if (path === '/v2/systemone') return json({ answers: { decision: { probabilities: match(JSON.parse(body)) } } });
  if (path === '/v2/chat/completions') return json({ choices: [{ finish_reason: 'stop', message: { content: 'सब ठीक है, सचिव जी।' } }] });
  return new Response('{}', { status: 400 }); // no voices
};
