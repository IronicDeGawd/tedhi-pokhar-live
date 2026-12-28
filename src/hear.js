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

// The player's turn to speak: hold the button (or Space), talk, let go. The story and the villagers share this one button and one microphone.
export function createTurns({ note, keys = () => null }) { // keys: ?dev only, an answer for a key press
  const mic = createMic(), talk = document.getElementById('talk'), meter = document.getElementById('level'), label = talk.querySelector('.idle').firstChild, usual = label.data; let turn = null, recording = false;
  talk.addEventListener('pointerdown', ev => { ev.preventDefault(); talk.setPointerCapture(ev.pointerId); turn?.hold(); });
  for (const type of ['pointerup', 'pointercancel']) talk.addEventListener(type, () => turn?.release());
  talk.addEventListener('contextmenu', ev => ev.preventDefault()); // a long press on a phone is a hold, not a menu
  addEventListener('keydown', ev => { if (!turn) return; if (ev.code === 'Space') { ev.preventDefault(); if (!ev.repeat) turn.hold(); } else { const r = keys(ev); if (r) turn.end(r); } });
  addEventListener('keyup', ev => { if (ev.code === 'Space') turn?.release(); }); addEventListener('blur', () => turn?.release());
  return {
    close: () => mic.close(), drop() { if (!recording) turn?.end(null); }, // drop: nobody is listening any more
    get recording() { return recording; },
    update() { if (recording) meter.style.transform = `scaleX(${mic.level().toFixed(2)})`; },
    ask(on = () => {}, words = usual) { // resolves with { blob }, or null when dropped. on: 'ASK' or 'LISTEN'
      turn?.end(null); talk.hidden = false; label.data = words; on('ASK');
      return new Promise(ok => {
        let held = false, busy = false, from = 0, timer = 0; const mine = {};
        const end = r => { clearTimeout(timer); turn = null; recording = false; talk.hidden = true; talk.classList.remove('on'); ok(r); };
        const release = async () => {
          held = false; if (!recording) return; recording = false; busy = true; clearTimeout(timer); talk.classList.remove('on');
          const long = performance.now() - from >= 400, blob = await mic.stop(); busy = false; if (turn !== mine) return;
          if (long && blob.size) end({ blob }); else { on('ASK'); note('बटन दबाकर रखिए और बोलिए'); }
        };
        const hold = async () => {
          if (held || busy) return; held = true;
          try { await mic.open(); } catch { held = false; note('माइक नहीं मिला। ब्राउज़र में माइक की अनुमति दीजिए, फिर दबाकर बोलिए।'); return; }
          if (recording || turn !== mine) return; if (!held) return note('माइक तैयार है। दबाकर रखिए और बोलिए'); // they let go to press "Allow"
          mic.start(); recording = true; from = performance.now(); note(''); talk.classList.add('on'); on('LISTEN'); timer = setTimeout(release, 12000);
        };
        turn = Object.assign(mine, { hold, release, end });
      });
    },
  };
}

// Why speaking would not work here, or '' when all is well. Asked on the title screen, so nobody finds out in the middle of the story.
export async function trouble() {
  if (!navigator.mediaDevices?.getUserMedia || !globalThis.MediaRecorder) return 'यह ब्राउज़र यहाँ माइक नहीं दे रहा। इस खेल में बोलकर जवाब देना होता है, इसलिए https वाला लिंक किसी नए ब्राउज़र में खोलिए।';
  try { const r = await fetch('/api/health', { signal: AbortSignal.timeout(5000) }), h = await r.json(); if (r.ok && h.hear && h.match) return ''; } catch { /* no answer is the same as down */ }
  return 'आवाज़ समझने वाला सर्वर अभी बंद है। गाँव घूम सकते हैं, पर जवाब अभी नहीं पहुँचेगा।';
}

// The server turns the recording into words and picks a choice, or none. Shape: { text, choice, maybe }. maybe: a choice it is only half sure of.
// confirm: the choice Pintu has just asked about, when this recording is the reply to that.
export async function answer(episode, blob, confirm = null) {
  const r = await fetch(`/api/answer?episode=${encodeURIComponent(episode)}&lang=hi-IN${confirm ? `&confirm=${encodeURIComponent(confirm)}` : ''}`, { method: 'POST', headers: { 'content-type': blob.type }, body: blob, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('answer ' + r.status);
  const { text, choice, maybe } = await r.json(); return { text: typeof text === 'string' ? text.trim() : '', choice, maybe };
}

// A villager's reply to what you said: the words and the voice together. Only ids go up, and the player's own words. Shape: { text, audio (mp3 in base64, or null), live }.
export async function tell(ask) {
  const r = await fetch('/api/tell', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(ask), signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error('tell ' + r.status);
  const { text, audio } = await r.json(); if (typeof text !== 'string' || !text) throw new Error('tell: no words'); return { text, audio: typeof audio === 'string' ? audio : null };
}
