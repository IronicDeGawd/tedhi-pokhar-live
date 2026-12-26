// A line voiced by Sarvam's Bulbul through the game's own server. `level()` is the loudness right now, for the lips.
let ctx;
export async function speak(text, speaker, pace) {
  const r = await fetch('/api/speak', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, speaker, pace }), signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error('speak ' + r.status);
  ctx ||= new AudioContext(); await ctx.resume();
  const src = ctx.createBufferSource(), an = ctx.createAnalyser(), d = new Uint8Array(512); an.fftSize = 512;
  src.buffer = await ctx.decodeAudioData(await r.arrayBuffer()); src.connect(an).connect(ctx.destination);
  const level = () => { an.getByteTimeDomainData(d); let s = 0; for (const v of d) s += (v - 128) ** 2; return Math.min(1, Math.sqrt(s / d.length) / 28); };
  const done = new Promise(ok => { src.onended = ok; }); src.start();
  return { level, done, stop: () => { try { src.stop(); } catch { /* already over */ } } };
}
