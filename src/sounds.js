// Rain, thunder and evening crickets. All of it is made here from noise and tones, so there is nothing to download.
import { audio } from './speak.js';

export function createSounds() {
  let ctx = null, rain, roof, bugs, noise, next = 0;
  function build(c) {
    ctx = c; noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const bed = (type, hz, q) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.frequency.value = hz; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(c.destination); s.start(0, Math.random() * 2); return g.gain; };
    rain = bed('highpass', 1900, 0.2); roof = bed('bandpass', 620, 0.6); bugs = c.createGain(); bugs.gain.value = 0; bugs.connect(c.destination);
  }
  return {
    update({ rain: k, night, covered }) { // covered: 1 under a roof, where the drops are duller and louder
      const c = audio(); if (!c || c.state !== 'running') return; if (c !== ctx) build(c); const t = c.currentTime;
      rain.setTargetAtTime(0.055 * k * (1 - 0.55 * covered), t, 0.3); roof.setTargetAtTime(k * (0.02 + 0.10 * covered), t, 0.3); bugs.gain.setTargetAtTime(0.014 * night * (1 - k), t, 0.8);
      if (night > 0.3 && t > next) { next = t + 0.55 + Math.random() * 0.9; const hz = 4100 + Math.random() * 500; for (let i = 0; i < 4; i++) { const o = c.createOscillator(), g = c.createGain(), at = t + 0.05 + i * 0.055; o.frequency.value = hz; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + 0.012); g.gain.linearRampToValueAtTime(0, at + 0.04); o.connect(g).connect(bugs); o.start(at); o.stop(at + 0.05); } }
    },
    thunder() {
      if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime + 0.7 + Math.random() * 1.4, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(55, t + 3);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.08); g.gain.linearRampToValueAtTime(0.22, t + 0.5); g.gain.linearRampToValueAtTime(0.34, t + 0.8); g.gain.exponentialRampToValueAtTime(0.001, t + 3.6); s.connect(f).connect(g).connect(ctx.destination); s.start(t); s.stop(t + 3.8);
    },
  };
}
