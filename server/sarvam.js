// Calls to Sarvam. The key is read from the environment on each call and never leaves this file.
const BASE = 'https://api.sarvam.ai';
const RETRY = new Set([429, 500, 502, 503]);
const REQUEST_FAULT = new Set([400, 413, 415, 422]); // about this request only, so health stays as it was
const KEYTERMS = ['टेढ़ी पोखर', 'निखिल', 'शिवनाथ', 'गुप्ता जी', 'सावित्री देवी', 'गिरधारी', 'पिंटू', 'मल्लिका', 'राजू', 'सुमन', 'किरण', 'सीधी पोखर', 'विधायक जी', 'प्रधान जी', 'हैंडपंप', 'टेंट हाउस']; // at most 50, of up to 64 characters
const MIN_TRY_MS = 500; // no point retrying if this little time is left

export const hasKey = () => !!process.env.SARVAM_API_KEY;
export const models = () => ({
  stt: process.env.STT_MODEL || 'saaras:v4',
  match: process.env.MATCH_MODEL || 'sarvam-prism',
  tts: process.env.TTS_MODEL || 'bulbul:v3',
  line: process.env.LINE_MODEL || 'sarvam-105b-conversations', // LINE_MODEL=off: written lines only
});

// Whether the last real call to each service worked. Health reads this, so it never calls Sarvam itself.
const working = { hear: true, match: true, speak: true, tell: true };
export const health = () => hasKey() ? { ...working, tell: working.tell && models().line !== 'off' } : { hear: false, match: false, speak: false, tell: false };

export class SarvamError extends Error {
  constructor(code, status) { super(code); this.code = code; this.status = status; }
}

const sleep = ms => new Promise(ok => setTimeout(ok, ms));

async function call(service, path, body, deadline) {
  const headers = { 'api-subscription-key': process.env.SARVAM_API_KEY };
  if (!(body instanceof FormData)) { headers['content-type'] = 'application/json'; body = JSON.stringify(body); }
  for (let attempt = 0; ; attempt++) {
    const left = deadline - Date.now();
    if (left <= 0) throw new SarvamError('timeout', 504);
    let r, data;
    try {
      r = await fetch(BASE + path, { method: 'POST', headers, body, signal: AbortSignal.timeout(left) });
      if (r.ok) data = await r.json();
    } catch (e) {
      const timeout = e.name === 'TimeoutError', bad = e instanceof SyntaxError;
      console.error(`[sarvam] ${service} ${timeout ? 'timeout' : bad ? 'bad json' : 'unreachable'}`);
      working[service] = false;
      throw timeout ? new SarvamError('timeout', 504) : new SarvamError(bad ? 'bad_response' : 'unreachable', 502);
    }
    if (r.ok) { working[service] = true; return data; }
    await r.body?.cancel();
    console.error(`[sarvam] ${service} status ${r.status}`); // status only: error bodies can echo the request
    if (attempt === 0 && RETRY.has(r.status) && deadline - Date.now() > 1000 + MIN_TRY_MS) { await sleep(1000); continue; }
    if (!REQUEST_FAULT.has(r.status)) working[service] = false; // one player's broken recording is not an outage
    throw new SarvamError(r.status === 429 ? 'busy' : 'upstream_failed', 502);
  }
}

export async function transcribe(audio, type, lang, deadline) {
  const form = new FormData();
  form.append('file', new Blob([audio], { type }), type === 'audio/mp4' ? 'answer.mp4' : 'answer.webm');
  form.append('model', models().stt);
  form.append('mode', 'transcribe');
  form.append('language_code', lang);
  form.append('keyterms', JSON.stringify(KEYTERMS));
  const r = await call('hear', '/speech-to-text', form, deadline);
  if (typeof r?.transcript !== 'string') { console.error('[sarvam] hear reply has no transcript'); throw new SarvamError('bad_response', 502); }
  return r.transcript.trim();
}

export async function voice(text, speaker, pace, deadline) {
  const r = await call('speak', '/text-to-speech', { text, language_code: 'hi-IN', speaker, pace, model: models().tts, output_audio_codec: 'mp3' }, deadline);
  if (!Array.isArray(r?.audios) || !r.audios.length) { console.error('[sarvam] speak reply has no audio'); throw new SarvamError('no_audio', 502); }
  return Buffer.from(r.audios.join(''), 'base64');
}

// One reply from the chat model. Null when it was cut off, so the caller uses its written line.
export async function chat(request, deadline) {
  const r = await call('tell', '/v2/chat/completions', request, deadline);
  const c = r?.choices?.[0];
  if (typeof c?.message?.content !== 'string') { console.error('[sarvam] tell reply has no content'); throw new SarvamError('bad_response', 502); }
  return c.finish_reason === 'length' ? null : c.message.content;
}

export async function decide(request, deadline) {
  const r = await call('match', '/v2/systemone', request, deadline);
  const p = r?.answers?.decision?.probabilities;
  if (!p || typeof p !== 'object') { console.error('[sarvam] match reply has no probabilities'); throw new SarvamError('bad_response', 502); }
  return p;
}
