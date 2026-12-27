// The player's microphone. It is opened on the first hold and closed once the answer is understood; sound is kept only between start and stop.
const TYPE = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find(t => globalThis.MediaRecorder?.isTypeSupported(t));

export function createMic() {
  let opening = null, stream = null, ctx = null, an = null, rec = null, chunks = []; const d = new Uint8Array(512);
  const free = () => { stream?.getTracks().forEach(t => t.stop()); ctx?.close(); stream = ctx = an = rec = null; opening = null; };
  return {
    open() { // asks for permission the first time; rejects if the player or the browser says no
      return opening ||= (async () => {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        ctx = new AudioContext(); an = ctx.createAnalyser(); an.fftSize = 512; ctx.createMediaStreamSource(stream).connect(an);
      })().catch(e => { free(); throw e; });
    },
    start() { chunks = []; rec = new MediaRecorder(stream, TYPE ? { mimeType: TYPE } : {}); rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); }; rec.start(); },
    stop() { return new Promise(ok => { const r = rec, done = () => ok(new Blob(chunks, { type: (r.mimeType || 'audio/webm').split(';')[0] })); if (r.state === 'inactive') return done(); r.onstop = done; r.stop(); }); },
    level() { if (!an) return 0; an.getByteTimeDomainData(d); let s = 0; for (const v of d) s += (v - 128) ** 2; return Math.min(1, Math.sqrt(s / d.length) / 28); },
    close: free,
  };
}

// Why speaking would not work here, or '' when all is well. Asked on the title screen, so nobody finds out in the middle of the story.
export async function trouble() {
  if (!navigator.mediaDevices?.getUserMedia || !globalThis.MediaRecorder) return 'यह ब्राउज़र यहाँ माइक नहीं दे रहा। इस खेल में बोलकर जवाब देना होता है, इसलिए https वाला लिंक किसी नए ब्राउज़र में खोलिए।';
  try { const r = await fetch('/api/health', { signal: AbortSignal.timeout(5000) }), h = await r.json(); if (r.ok && h.hear && h.match) return ''; } catch { /* no answer is the same as down */ }
  return 'आवाज़ समझने वाला सर्वर अभी बंद है। गाँव घूम सकते हैं, पर जवाब अभी नहीं पहुँचेगा।';
}

// The server turns the recording into words and picks a choice, or none. Shape: { text, choice }.
export async function answer(episode, blob) {
  const r = await fetch(`/api/answer?episode=${encodeURIComponent(episode)}&lang=hi-IN`, { method: 'POST', headers: { 'content-type': blob.type }, body: blob, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('answer ' + r.status);
  const { text, choice } = await r.json(); return { text: typeof text === 'string' ? text.trim() : '', choice };
}
