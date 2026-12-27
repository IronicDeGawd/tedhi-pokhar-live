// A line voiced by Sarvam's Bulbul through the game's own server. `level()` is the loudness right now, for the lips.
let ctx; const after = ms => new Promise(ok => setTimeout(ok, ms));
export const wake = () => { ctx ||= new AudioContext(); ctx.resume().catch(() => {}); }; // called from a press: phones allow sound only then
export async function speak(text, speaker, pace) {
  const r = await fetch('/api/speak', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, speaker, pace }), signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error('speak ' + r.status);
  // The browser can take the sound away at any time, for example while the microphone closes. The story must never wait on it.
  ctx ||= new AudioContext(); await Promise.race([ctx.resume(), after(1500)]); if (ctx.state !== 'running') { ctx.close().catch(() => {}); ctx = null; throw new Error('no sound'); }
  const src = ctx.createBufferSource(), an = ctx.createAnalyser(), d = new Uint8Array(512); an.fftSize = 512;
  src.buffer = await ctx.decodeAudioData(await r.arrayBuffer()); src.connect(an).connect(ctx.destination);
  const level = () => { an.getByteTimeDomainData(d); let s = 0; for (const v of d) s += (v - 128) ** 2; return Math.min(1, Math.sqrt(s / d.length) / 28); };
  const done = Promise.race([new Promise(ok => { src.onended = ok; }), after(src.buffer.duration * 1000 + 1500)]); src.start();
  return { level, done, stop: () => { try { src.stop(); } catch { /* already over */ } } };
}
