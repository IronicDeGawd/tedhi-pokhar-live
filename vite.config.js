import { defineConfig, loadEnv } from 'vite';

// The browser never sees the Sarvam key. It asks this small server, which holds SARVAM_API_KEY from .env.
const sarvam = env => ({
  name: 'sarvam',
  configureServer(server) {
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

export default defineConfig(({ mode }) => ({ base: './', build: { target: 'es2022', chunkSizeWarningLimit: 3000 }, plugins: [sarvam(loadEnv(mode, process.cwd(), ''))] }));
