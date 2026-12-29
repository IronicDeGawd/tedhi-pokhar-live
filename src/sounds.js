// Rain, thunder and evening crickets. All of it is made here from noise and tones, so there is nothing to download.
import { audio } from './speak.js';

const _ = null, STEP = 0.175, TUNE = [0, _, 1, _, 4, _, 5, 4, 7, _, _, _, 8, 7, 5, _, 4, _, 5, 7, 5, 4, 1, _, 0, _, _, _, _, _, 4, 5, 7, _, 7, 8, 10, _, 8, 7, 8, _, _, _, 7, 5, 4, _, 5, 4, 1, _, 4, 1, 0, _, 0, _, _, _, _, _, _, _].map((v, i) => (i && i % 8 === 0 && v === null ? 0 : v)); // half tones above the key note; empty: the note before goes on

export function createSounds() {
  let fry = null, motor = null, band = null, beat = 0, step = 0, ctx = null, rain, roof, bugs, tap, noise, next = 0;
  function build(c) {
    ctx = c; noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const bed = (type, hz, q) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.frequency.value = hz; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(c.destination); s.start(0, Math.random() * 2); return g.gain; };
    rain = bed('highpass', 1900, 0.2); roof = bed('bandpass', 620, 0.6); tap = bed('bandpass', 1150, 0.9); bugs = c.createGain(); bugs.gain.value = 0; bugs.connect(c.destination);
  }
  function cry(loud, type, line, wait, long, hz, q, shake = 0) { // an animal's voice: a tone that slides along `line` ([seconds, Hz]) through one resonance. shake: trembles this many times a second
    if (!ctx || ctx.state !== 'running' || loud < 0.002) return; const t = ctx.currentTime + wait, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = type; line.forEach(([at, v], i) => (i ? o.frequency.linearRampToValueAtTime(v, t + at) : o.frequency.setValueAtTime(v, t + at)));
    f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.015); g.gain.setValueAtTime(loud, t + long * 0.6); g.gain.linearRampToValueAtTime(0, t + long); o.connect(f).connect(g).connect(ctx.destination); o.start(t); o.stop(t + long + 0.02);
    if (shake) { const w = ctx.createOscillator(), d = ctx.createGain(); w.frequency.value = shake; d.gain.value = loud * 0.45; w.connect(d).connect(g.gain); w.start(t); w.stop(t + long * 0.8); }
  }
  function hiss(loud, type, from, to, q, long, wait = 0) { // a breath of noise through one filter that slides from one pitch to another
    if (!ctx || ctx.state !== 'running' || loud < 0.002) return; const t = ctx.currentTime + wait, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + long * 0.3); g.gain.linearRampToValueAtTime(0, t + long); s.connect(f).connect(g).connect(ctx.destination); s.start(t, Math.random() * 2); s.stop(t + long + 0.02);
  }
  const ting = (loud, hz, long, wait = 0) => { if (!ctx || ctx.state !== 'running' || loud < 0.002) return; const t = ctx.currentTime + wait; for (const [m, l] of [[1, 1], [2.76, 0.5], [5.4, 0.25]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = hz * m; g.gain.setValueAtTime(loud * l, t); g.gain.exponentialRampToValueAtTime(0.0001, t + long / m ** 0.5); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + long); } }; // a small piece of metal
  return {
    // things people use, see interact.js. k: how loud, 0 to 1
    clink(k) { ting(0.05 * k, 1150 + 120 * Math.random(), 0.5); }, coins(k) { for (const [i, hz] of [2100, 2480, 1960].entries()) ting(0.035 * k, hz, 0.22, i * 0.07); }, sip(k) { hiss(0.05 * k, 'bandpass', 900, 2600, 2.5, 0.34); }, munch(k) { hiss(0.03 * k, 'lowpass', 900, 500, 0.7, 0.10); hiss(0.024 * k, 'lowpass', 800, 450, 0.7, 0.10, 0.22); },
    swish(k) { hiss(0.075 * k, 'bandpass', 1500, 3400, 0.8, 0.34); }, plop(k, high = 1) { cry(0.22 * k, 'sine', [[0, 210 * high], [0.09, 560 * high]], 0, 0.13, 420 * high, 0.7); hiss(0.05 * k, 'bandpass', 1400, 500, 0.8, 0.22, 0.02); }, rustle(k) { hiss(0.05 * k, 'highpass', 2600, 3800, 0.4, 0.22); }, set(k) { cry(0.16 * k, 'triangle', [[0, 170], [0.05, 95]], 0, 0.08, 180, 0.8); }, match(k) { hiss(0.09 * k, 'bandpass', 2500, 5200, 0.9, 0.42); },
    fry(k) { // a pan over a wood fire: a steady hiss, and now and then a crack. Called every frame
      if (!ctx || ctx.state !== 'running') return; if (!fry) { if (k < 0.01) return; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 4300; f.Q.value = 0.6; g.gain.value = 0; s.connect(f).connect(g).connect(ctx.destination); s.start(); fry = g.gain; } fry.setTargetAtTime(0.030 * k, ctx.currentTime, 0.2); if (k > 0.05 && Math.random() < 0.05) hiss(0.10 * k * Math.random(), 'bandpass', 1900, 1300, 1.5, 0.03);
    },
    update({ rain: k, night, covered }) { // covered: 1 under a roof, where the drops are duller and louder
      const c = audio(); if (!c || c.state !== 'running') return; if (c !== ctx) build(c); const t = c.currentTime;
      rain.setTargetAtTime(0.055 * k * (1 - 0.55 * covered), t, 0.3); roof.setTargetAtTime(k * (0.02 + 0.10 * covered), t, 0.3); bugs.gain.setTargetAtTime(0.014 * night * (1 - k), t, 0.8);
      if (night > 0.3 && t > next) { next = t + 0.55 + Math.random() * 0.9; const hz = 4100 + Math.random() * 500; for (let i = 0; i < 4; i++) { const o = c.createOscillator(), g = c.createGain(), at = t + 0.05 + i * 0.055; o.frequency.value = hz; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + 0.012); g.gain.linearRampToValueAtTime(0, at + 0.04); o.connect(g).connect(bugs); o.start(at); o.stop(at + 0.05); } }
    },
    bell(k) { // the temple bell: a few tones that are not quite in tune with each other, dying away at different speeds
      if (!ctx || ctx.state !== 'running' || k < 0.02) return; const t = ctx.currentTime; for (const [hz, loud, long] of [[620, 0.10, 3.2], [1246, 0.07, 2.2], [1710, 0.05, 1.5], [2590, 0.03, 0.8]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = hz; g.gain.setValueAtTime(loud * k, t); g.gain.exponentialRampToValueAtTime(0.0001, t + long); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + long); }
    },
    band(k) { // a wedding band: a dhol, and a reedy shehnai that goes round and round the same tune. Called every frame; it writes the notes a little ahead
      if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime; if (!band) { if (k < 0.01) return; band = ctx.createGain(); band.gain.value = 0; band.connect(ctx.destination); } band.gain.setTargetAtTime(0.5 * k, t, 0.25); if (k < 0.01) { beat = 0; return; } if (beat < t) { beat = t + 0.05; step = 0; }
      for (; beat < t + 0.25; beat += STEP, step++) {
        const n = step % 16, hit = (from, to, long, loud) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(from, beat); o.frequency.exponentialRampToValueAtTime(to, beat + long * 0.6); g.gain.setValueAtTime(loud, beat); g.gain.exponentialRampToValueAtTime(0.001, beat + long); o.connect(g).connect(band); o.start(beat); o.stop(beat + long); };
        if ('x..x..x.x..x.x..'[n] === 'x') hit(150, 62, 0.26, n % 8 ? 0.42 : 0.6); if ('..x.x..x..x.x.xx'[n] === 'x') hit(720, 390, 0.07, 0.16); const tune = TUNE[step % TUNE.length]; if (tune === null) continue;
        let long = 1; while (TUNE[(step + long) % TUNE.length] === null && long < 8) long++; const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), w = ctx.createOscillator(), d = ctx.createGain(), end = beat + long * STEP, hz = 466 * 2 ** (tune / 12); o.type = 'sawtooth'; o.frequency.setValueAtTime(hz * 0.965, beat); o.frequency.exponentialRampToValueAtTime(hz, beat + 0.05); w.frequency.value = 5.6; d.gain.value = hz * 0.011; w.connect(d).connect(o.frequency);
        f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 1.4; g.gain.setValueAtTime(0, beat); g.gain.linearRampToValueAtTime(0.15, beat + 0.03); g.gain.setValueAtTime(0.13, end - 0.05); g.gain.linearRampToValueAtTime(0, end); o.connect(f).connect(g).connect(band); o.start(beat); w.start(beat); o.stop(end); w.stop(end);
      }
    },
    engine(k, fast = 1) { // an old car that is never switched off. Called every frame
      if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime; if (!motor) { if (k < 0.01) return; const f = ctx.createBiquadFilter(), g = ctx.createGain(), a = ctx.createOscillator(), b = ctx.createOscillator(); f.type = 'lowpass'; f.frequency.value = 260; a.type = 'sawtooth'; b.type = 'square'; g.gain.value = 0; a.connect(f); b.connect(f); f.connect(g).connect(ctx.destination); a.start(); b.start(); motor = { a, b, g }; }
      motor.g.gain.setTargetAtTime(0.05 * k, t, 0.15); motor.a.frequency.setTargetAtTime(52 * fast, t, 0.2); motor.b.frequency.setTargetAtTime(26.5 * fast, t, 0.2);
    },
    horn(k) { for (const at of [0, 0.32]) for (const hz of [392, 494]) cry(k * 0.10, 'sawtooth', [[0, hz], [0.22, hz]], at, at ? 0.42 : 0.2, 900, 0.8); },
    thud(k) { cry(k * 0.45, 'triangle', [[0, 150], [0.12, 58]], 0, 0.15, 130, 0.7); cry(k * 0.05, 'square', [[0, 900], [0.02, 500]], 0, 0.03, 1100, 1); }, // a car door
    bark(k, high = 1) { for (const at of [0, 0.17]) cry(k * 0.16, 'sawtooth', [[0, 330 * high], [0.03, 560 * high], [0.11, 210 * high]], at, 0.12, 900 * high, 1.2); },
    bleat(k, small) { cry(k * 0.07, 'sawtooth', [[0, small ? 520 : 400], [0.6, small ? 470 : 340]], 0, 0.62, small ? 1500 : 1150, 2, 11); },
    cluck(k, fright) { const n = fright ? 4 : 2; for (let i = 0; i < n; i++) cry(k * 0.06, 'square', [[0, 620 + (i === n - 1 ? 330 : 0)], [0.07, 430 + (i === n - 1 ? 400 : 0)]], i * (fright ? 0.11 : 0.19), i === n - 1 ? 0.13 : 0.07, 1400, 3); },
    pour(k) { if (ctx && ctx.state === 'running') tap.setTargetAtTime(0.13 * k, ctx.currentTime, 0.05); }, // water falling into the bucket
    creak(k, hollow) { // one stroke of the pump handle; hollow: nothing is coming up
      if (!ctx || ctx.state !== 'running' || k < 0.02) return; const t = ctx.currentTime, tone = (type, from, to, at, long, loud) => { const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + long); f.type = 'bandpass'; f.frequency.value = from * 2.2; f.Q.value = 3; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud * k, at + long * 0.25); g.gain.linearRampToValueAtTime(0, at + long); o.connect(f).connect(g).connect(ctx.destination); o.start(at); o.stop(at + long + 0.02); };
      tone('sawtooth', 390 + Math.random() * 50, 510, t, 0.20, 0.05); tone('sawtooth', 300, 240, t + 0.42, 0.16, 0.035); if (hollow) tone('triangle', 120, 62, t + 0.30, 0.22, 0.30);
    },
    thunder() {
      if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime + 0.7 + Math.random() * 1.4, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(55, t + 3);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.08); g.gain.linearRampToValueAtTime(0.22, t + 0.5); g.gain.linearRampToValueAtTime(0.34, t + 0.8); g.gain.exponentialRampToValueAtTime(0.001, t + 3.6); s.connect(f).connect(g).connect(ctx.destination); s.start(t); s.stop(t + 3.8);
    },
  };
}
