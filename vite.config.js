import { readFile } from 'node:fs/promises';
import { defineConfig, loadEnv } from 'vite';

// The browser never sees the Sarvam key. It asks this small server, which holds SARVAM_API_KEY from .env.
const sarvam = env => ({
  name: 'sarvam',
  configureServer(server) {
    server.middlewares.use('/api/health', (req, res) => { const hear = env.PRETEND_ANSWER === '1'; res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ hear, match: hear, speak: !!env.SARVAM_API_KEY })); });
    server.middlewares.use('/api/speak', async (req, res) => {
      const send = (code, body, type = 'application/json') => { res.writeHead(code, { 'content-type': type }); res.end(body); };
      try {
        if (req.method !== 'POST') return send(405, '{"error":"POST only"}');
        if (!env.SARVAM_API_KEY) return send(503, '{"error":"no key on the server"}');
        let raw = ''; for await (const c of req) { raw += c; if (raw.length > 8000) return send(413, '{"error":"too long"}'); }
        const { text, speaker = 'rahul', pace = 1 } = JSON.parse(raw);
        if (typeof text !== 'string' || !text.trim() || text.length > 2500) return send(400, '{"error":"bad text"}');
        const r = await fetch('https://api.sarvam.ai/text-to-speech', {
          method: 'POST', headers: { 'content-type': 'application/json', 'api-subscription-key': env.SARVAM_API_KEY },
          body: JSON.stringify({ text, language_code: 'hi-IN', speaker, pace, model: env.TTS_MODEL || 'bulbul:v3', output_audio_codec: 'mp3' }),
        });
        if (!r.ok) { console.log('[sarvam] text-to-speech', r.status, (await r.text()).slice(0, 300)); return send(502, '{"error":"voice failed"}'); }
        send(200, Buffer.from((await r.json()).audios.join(''), 'base64'), 'audio/mpeg');
      } catch (e) { console.log('[sarvam]', e.message); send(500, '{"error":"voice failed"}'); }
    });
  },
});

// Stands in for the speech server until it exists: it takes the recording, ignores what was said and gives each choice in turn.
// Dev server only, and only with PRETEND_ANSWER=1, so it never hides the real /api/answer.
const pretend = () => { let turn = 0; return {
  name: 'pretend-answer',
  configureServer(server) {
    server.middlewares.use('/api/answer', async (req, res) => {
      const send = (code, body) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
      try {
        if (req.method !== 'POST') return send(405, { error: 'POST only' });
        let size = 0; for await (const c of req) if ((size += c.length) > 2e6) return send(413, { error: 'too long' });
        if (!size) return send(200, { text: '', choice: null });
        const id = new URL(req.url, 'http://x').searchParams.get('episode'); if (!/^ep\d+$/.test(id)) return send(400, { error: 'bad episode' });
        const { choices } = JSON.parse(await readFile(new URL(`./public/episodes/${id}.json`, import.meta.url), 'utf8')), ids = Object.keys(choices), choice = ids[turn++ % ids.length];
        console.log('[pretend] heard', size, 'bytes, answering', choice); send(200, { text: `${choices[choice].label} (नकली जवाब)`, choice });
      } catch (e) { console.log('[pretend]', e.message); send(500, { error: 'answer failed' }); }
    });
  },
}; };

export default defineConfig(({ mode }) => { const env = loadEnv(mode, process.cwd(), ''); return { base: './', build: { target: 'es2022', chunkSizeWarningLimit: 3000 }, plugins: [sarvam(env), env.PRETEND_ANSWER === '1' && pretend()] }; });
