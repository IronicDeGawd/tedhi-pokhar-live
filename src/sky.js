// What the hour and the weather look like. The daytime look is the one the village was made in; dusk, night and rain are blended over it.
// The numbers live in LOOK (world.js), which every surface, the haze, the sky and the pond read.
import * as T from 'three';
import { LOOK, FOG, NOISE_RAIN, ROOFS, time } from './world.js';

export const LOOKS = {
  day: { sun: [1, 0.74, 0.47], power: 4.7, amb: [1, 1, 1], env: 1, fog: [0.66, 0.60, 0.485], thick: 0.0112, low: [0.62, 0.55, 0.42], high: [0.30, 0.44, 0.60], zen: [0.27, 0.43, 0.62], disc: 1, stars: 0, lamp: 0 },
  dusk: { sun: [1, 0.47, 0.20], power: 3.0, amb: [0.72, 0.56, 0.54], env: 0.62, fog: [0.60, 0.38, 0.27], thick: 0.0125, low: [0.70, 0.38, 0.20], high: [0.22, 0.24, 0.40], zen: [0.17, 0.21, 0.40], disc: 0.8, stars: 0.05, lamp: 0.55 },
  night: { sun: [0.45, 0.60, 1], power: 0.8, amb: [0.20, 0.27, 0.45], env: 0.25, fog: [0.040, 0.056, 0.095], thick: 0.0125, low: [0.045, 0.065, 0.11], high: [0.012, 0.020, 0.048], zen: [0.008, 0.014, 0.038], disc: 0, stars: 1, lamp: 1 },
};
const WET = { sun: [0.80, 0.90, 1], power: 0.16, amb: [0.62, 0.69, 0.76], env: 0.6, fog: [0.62, 0.72, 0.92], thick: 1.65, low: [0.62, 0.74, 0.98], high: [0.95, 0.74, 0.60], zen: [1, 0.72, 0.55], disc: 0, stars: 0, lamp: 0.35 }; // rain multiplies the look of the hour, except disc, stars and lamp

const mix = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k), ease = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const blend = (A, B, k) => Object.fromEntries(Object.keys(A).map(n => [n, mix(A[n], B[n], k)]));
export function lookAt(hour, rain = 0) { // the look of this hour, with this much rain (0 to 1)
  let L = LOOKS.day; if (hour < 7) L = blend(LOOKS.dusk, L, 0.45 + 0.55 * ease(6, 7, hour)); if (hour > 16.6) L = blend(L, LOOKS.dusk, ease(16.6, 18.4, hour)); if (hour > 18.4) L = blend(L, LOOKS.night, ease(18.4, 20, hour));
  if (!rain) return L; const wet = Object.fromEntries(Object.keys(L).map(n => [n, ['disc', 'stars'].includes(n) ? 0 : n === 'lamp' ? Math.max(L.lamp, WET.lamp) : Array.isArray(L[n]) ? L[n].map((v, i) => v * WET[n][i]) : L[n] * WET[n]])); return blend(L, wet, rain);
}

// When it rains: never on the first day, always on the second afternoon, then by chance, and more often after a wet day. The village brain can take this over.
const luck = n => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
export function shower(day) { // [from, to] in hours, or null
  if (day < 2) return null; if (day === 2) return [13.5, 17]; let wet = true; for (let d = 3; d <= day; d++) wet = luck(d) < (wet ? 0.55 : 0.3);
  if (!wet) return null; const from = 8.5 + 6 * luck(day + 0.5); return [from, from + 2 + 2 * luck(day + 0.25)];
}
export const rainAt = (day, hour) => { const s = shower(day); return s && hour >= s[0] && hour < s[1] ? 1 : 0; };

export function createSky({ stage, world, lamps, solid = [] }) { // lamps: where the bulbs hang. solid: more things that keep the rain off
  const { renderer, scene, sun } = stage, state = { hour: 12, rain: 0, wet: 0, look: null, flash: 0 };
  const bulbs = lamps.map(([x, y, z, power, reach]) => { const l = new T.PointLight(new T.Color(1, 0.62, 0.30), 0, reach, 1.7); l.position.set(x, y, z); l.userData.power = power; scene.add(l); return l; });
  const glow = []; world.traverse(o => { if (o.isMesh && o.name === 'glow') glow.push(o.material); });

  // How high the first roof is over every spot, seen once from above. It keeps the ground dry and the rain out under roofs.
  const R = ROOFS.half, map = new T.WebGLRenderTarget(1024, 1024, { type: T.HalfFloatType, magFilter: T.LinearFilter, minFilter: T.LinearFilter }), cam = new T.OrthographicCamera(-R, R, R, -R, 1, 60);
  function roofs() {
    cam.position.set(ROOFS.x, 40, ROOFS.z); cam.up.set(0, 0, -1); cam.lookAt(ROOFS.x, 0, ROOFS.z); cam.updateMatrixWorld(); const S = new T.Scene(), list = []; for (const g of [world.children[0], ...solid]) g.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !/^(glow|glass|sign_)/.test(o.name)) list.push(o); });
    S.children = list; S.matrixWorldAutoUpdate = false; S.overrideMaterial = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: 'varying float y; void main(){ vec4 w=modelMatrix*vec4(position,1.); y=w.y; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'varying float y; void main(){ gl_FragColor=vec4(y,0.,0.,1.); }' });
    const was = renderer.getRenderTarget(), sh = renderer.shadowMap.enabled; renderer.setRenderTarget(map); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(S, cam); renderer.setRenderTarget(was); renderer.shadowMap.enabled = sh; S.children = []; LOOK.uRoof.value = map.texture;
  }
  roofs();

  const rand = n => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = Math.random(); return a; }, COUNT = 1700, DROPS = 420;
  const rg = new T.BufferGeometry(), seeds = new Float32Array(COUNT * 6), ends = new Float32Array(COUNT * 2); for (let i = 0; i < COUNT; i++) { const s = [Math.random(), Math.random(), Math.random()]; seeds.set([...s, ...s], i * 6); ends[i * 2 + 1] = 1; }
  rg.setAttribute('position', new T.BufferAttribute(seeds, 3)); rg.setAttribute('tail', new T.BufferAttribute(ends, 1)); const uK = { value: 0 }, uTone = { value: new T.Color() }, U = { uTime: time, uK, uTone, uRoof: LOOK.uRoof };
  const streaks = new T.LineSegments(rg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, fragmentShader: 'uniform vec3 uTone; varying float a; void main(){ if(a<.004) discard; gl_FragColor=vec4(uTone,a); }',
    vertexShader: `attribute float tail; uniform float uTime,uK; varying float a; ${NOISE_RAIN} void main(){ vec3 B=vec3(17.,11.,17.), s=position*B; s.y-=uTime*(9.5+position.x*3.); s.x+=uTime*.8; vec3 c=cameraPosition-vec3(0.,.5,0.); vec3 w=c+mod(s-c+B*.5,B)-B*.5; float d=length(w.xz-c.xz);
      a=step(position.z*.98+.01,uK)*(1.-tail*.85)*.5*smoothstep(.5,1.6,d)*smoothstep(8.4,5.,d)*step(roofAt(w.xz)+.02,w.y); w+=vec3(-.028,.36,0.)*tail; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }` }));
  const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(rand(DROPS * 3), 3));
  const rings = new T.Points(dg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, fragmentShader: 'uniform vec3 uTone; varying float a; varying float l; void main(){ vec2 q=(gl_PointCoord-.5)*vec2(2.,4.2); float d=length(q); float r=smoothstep(.22,.0,abs(d-.35-.5*l)); if(r*a<.01) discard; gl_FragColor=vec4(uTone*1.25,r*a); }',
    vertexShader: `uniform float uTime,uK; varying float a; varying float l; ${NOISE_RAIN} float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } void main(){ float t=uTime*2.6+position.x*7., id=floor(t); l=fract(t); vec2 r=vec2(h1(position.yz+id*.137),h1(position.xz+id*.291)); vec2 o=(r-.5)*15.; vec2 q=cameraPosition.xz+o; float y=roofAt(q); vec4 v=viewMatrix*vec4(q.x,y+.015,q.y,1.);
      a=step(position.z*.98+.01,uK)*(1.-l)*.5*step(y,cameraPosition.y-.3)*smoothstep(7.5,3.5,length(o)); gl_Position=projectionMatrix*v; gl_PointSize=(.03+.09*l)*projectionMatrix[1][1]*520./max(-v.z,.4); }` }));
  for (const o of [streaks, rings]) { o.frustumCulled = false; o.visible = false; scene.add(o); }

  const target = { hour: 12, rain: 0 }; let first = true, strike = 9, gala = null, dark = null; // dark: the power is out, and a lantern stands here
  function paint() {
    const L = lookAt(state.hour, state.rain); state.look = L; const f = state.flash; sun.color.setRGB(...L.sun); sun.intensity = L.power + f * 2.5; LOOK.uAmb.value.set(...L.amb).addScalar(f * 0.6); scene.environmentIntensity = L.env + f * 0.4;
    FOG.color.setRGB(...L.fog); FOG.density = L.thick; LOOK.uFog.value.setRGB(...L.fog); LOOK.uFogD.value = L.thick; LOOK.uLow.value.setRGB(...L.low); LOOK.uHigh.value.setRGB(...L.high); LOOK.uZen.value.setRGB(...L.zen); LOOK.uDisc.value = L.disc; LOOK.uStars.value = L.stars; LOOK.uCloud.value = state.rain; LOOK.uWet.value = state.wet;
    for (const l of bulbs) l.intensity = l.userData.power * Math.max(0, L.lamp - 0.12) * (dark ? 0 : 1); for (const m of glow) { m.color.setRGB(3.2 + 2 * L.lamp, 2 + L.lamp, 0.95 + 0.3 * L.lamp); if (dark) m.color.setRGB(0.05, 0.045, 0.04); }
    if (dark) { bulbs[0].position.set(dark.x, dark.y + 0.75, dark.z); bulbs[0].intensity = 3.4 + 0.35 * Math.sin(state.hour * 900) + 0.2 * Math.sin(state.hour * 2300); } else if (gala && L.lamp > 0.12) { bulbs[0].position.set(gala.x, gala.y, gala.z); bulbs[0].intensity = 13 * (L.lamp - 0.12); } else bulbs[0].position.set(...lamps[0].slice(0, 3)); // a lantern borrows the first bulb: a new light would rebuild every shader
    uK.value = state.rain; uTone.value.setRGB(...L.fog).multiplyScalar(1.35); streaks.visible = rings.visible = state.rain > 0.02;
  }
  const sky = {
    state, target, roofs, lights: bulbs, streaks, rings, cut(at) { dark = at; }, party(at) { gala = at; }, // party: a wedding tent borrows the tea stall's bulb for the evening
    now(hour, rain = 0, wet = rain) { Object.assign(target, { hour, rain }); Object.assign(state, { hour, rain, wet }); paint(); }, // at once
    update(dt, hour, rain) { // slowly, so that a new day or a shower never jumps in
      target.hour = hour; target.rain = rain; if (first) { first = false; state.hour = hour; } const d = hour - state.hour; state.hour += Math.abs(d) < 0.6 ? d : Math.sign(d) * Math.min(Math.abs(d), dt * 5); state.rain += Math.sign(rain - state.rain) * Math.min(Math.abs(rain - state.rain), dt / 5);
      state.wet += Math.sign(state.rain - state.wet) * Math.min(Math.abs(state.rain - state.wet), dt / (state.rain > state.wet ? 7 : 60)); // the ground stays wet for a while
      if (state.rain > 0.8 && (strike -= dt) < 0) { strike = 14 + Math.random() * 16; state.flash = 1; sky.thunder?.(); } state.flash = Math.max(0, state.flash - dt * 3.2); paint();
    },
  };
  paint(); return sky;
}
