// A voiced line. Written lines are files, fetched before they are needed and unpacked when they are played.
// Only a line nobody wrote in advance goes to the server for Sarvam's Bulbul. `level()` is the loudness right now, for the lips.
import { voiceFile } from './voices.js';
let ctx; const after = ms => new Promise(ok => setTimeout(ok, ms)), kept = new Map();
export const wake = () => { ctx ||= new AudioContext(); ctx.resume().catch(() => {}); }; // called from a press: phones allow sound only then
export const audio = () => ctx; // for sounds that are not speech
const unpack = data => new OfflineAudioContext(1, 1, 48000).decodeAudioData(data); // works before the player has pressed anything
function packed(name) { // the file as it came, or null when there is no such file. Kept small: a recording is unpacked only when it is played, or hundreds of them fill a phone's memory
  if (!kept.has(name)) kept.set(name, (async () => {
    const r = await fetch(name, { signal: AbortSignal.timeout(15000) }); if (!r.ok || !(r.headers.get('content-type') || '').startsWith('audio/')) return null; // some servers answer a missing file with the page itself
    return r.arrayBuffer();
  })().catch(() => { kept.delete(name); return null; }));
  return kept.get(name);
}
const fromFile = async name => { const data = await packed(name); return data ? unpack(data.slice(0)) : null; }; // unpacking takes the bytes away, so it gets a copy
export const prepare = list => { for (const l of list) packed(voiceFile(...l)); };

async function fromServer(text, speaker, pace) {
  const r = await fetch('/api/speak', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, speaker, pace }), signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error('speak ' + r.status); return unpack(await r.arrayBuffer());
}

export async function speak(text, speaker, pace, stored = false) { // stored: only ever play the recording, never ask the server
  const sound = await Promise.race([fromFile(voiceFile(text, speaker, pace)), after(4000)]) || (stored ? null : await fromServer(text, speaker, pace)); if (!sound) throw new Error('no recording');
  return play(sound);
}
export async function speakThis(audio) { // a voice that came with its words from /api/tell, as base64
  if (!audio) throw new Error('no voice'); return play(await unpack(Uint8Array.from(atob(audio), c => c.charCodeAt(0)).buffer));
}
async function play(sound) {
  // The browser can take the sound away at any time, for example while the microphone closes. The story must never wait on it.
  ctx ||= new AudioContext(); if (ctx.state !== 'running') await Promise.race([ctx.resume(), after(1500)]); if (ctx.state !== 'running') { ctx.close().catch(() => {}); ctx = null; throw new Error('no sound'); }
  const src = ctx.createBufferSource(), an = ctx.createAnalyser(), d = new Uint8Array(512), wave = sound.getChannelData(0); an.fftSize = 512;
  src.buffer = sound; const vol = ctx.createGain(), side = ctx.createStereoPanner(); src.connect(an).connect(vol).connect(side).connect(ctx.destination); const from = Math.max(0, wave.findIndex(v => Math.abs(v) > 0.012) / sound.sampleRate - 0.04); // skip the silence recordings begin with
  const level = () => { an.getByteTimeDomainData(d); let s = 0; for (const v of d) s += (v - 128) ** 2; return Math.min(1, Math.sqrt(s / d.length) / 28); };
  const done = Promise.race([new Promise(ok => { src.onended = ok; }), after((sound.duration - from) * 1000 + 1500)]); src.start(0, from);
  return { level, done, place(loud, pan) { vol.gain.value = loud; side.pan.value = pan; }, horn() { const hi = ctx.createBiquadFilter(), lo = ctx.createBiquadFilter(), up = ctx.createGain(); hi.type = 'highpass'; hi.frequency.value = 620; lo.type = 'lowpass'; lo.frequency.value = 2700; lo.Q.value = 2.2; up.gain.value = 1.35; vol.disconnect(); vol.connect(hi).connect(lo).connect(up).connect(side); }, /* through a loudspeaker on a car's roof */ stop: () => { try { const t = ctx.currentTime; vol.gain.setTargetAtTime(0, t, 0.05); src.stop(t + 0.3); } catch { /* already over */ } } }; // a voice that is stopped fades: it is never chopped
}
