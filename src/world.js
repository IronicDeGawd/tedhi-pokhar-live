import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export const SUN_DIR = new T.Vector3(-3.6, 3.35, 4.0).normalize(); // late winter afternoon, south-west
const SKY_LOW = '.62,.55,.42', SKY_HIGH = '.30,.44,.60';
export const time = { value: 0 };

// ---- haze: thicker with distance, gold towards the sun, cool away from it ------------------------------------------
T.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogW;\n#endif';
T.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vFogDepth=-mvPosition.z; vFogW=(inverse(viewMatrix)*mvPosition).xyz;\n#endif';
T.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor; uniform float fogDensity; varying float vFogDepth; varying vec3 vFogW;\n#endif';
T.ShaderChunk.fog_fragment = `#ifdef USE_FOG
 { vec3 fv=vFogW-cameraPosition; float fl=length(fv); vec3 fd=fv/max(fl,.001); float low=mix(1.,.55,clamp(vFogW.y/14.,0.,1.));
   float ff=1.-exp(-pow(fl*fogDensity*low,1.6)); float sg=max(dot(fd,normalize(vec3(${SUN_DIR.toArray().map(v => v.toFixed(4)).join(',')}))),0.);
   vec3 fc=mix(fogColor,fogColor*vec3(1.545,1.333,1.031),pow(sg,4.)*.65*clamp((.0175-fogDensity)*160.,0.,1.)); gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,ff); }
#endif`;
export const FOG = new T.FogExp2(new T.Color(0.66, 0.60, 0.485), 0.0112);
// What the hour and the weather change, shared by everything drawn here. These are the daytime values; src/sky.js moves them.
const rgb = (...c) => ({ value: new T.Color().setRGB(...c) }), dry = new T.DataTexture(new Uint8Array(4), 1, 1); dry.needsUpdate = true;
export const LOOK = { uAmb: { value: new T.Vector3(1, 1, 1) }, uWet: { value: 0 }, uRoof: { value: dry }, uFog: rgb(0.66, 0.60, 0.485), uFogD: { value: 0.0112 }, uLow: rgb(0.62, 0.55, 0.42), uHigh: rgb(0.30, 0.44, 0.60), uZen: rgb(0.27, 0.43, 0.62), uDisc: { value: 1 }, uStars: { value: 0 }, uCloud: { value: 0 } };
export const ROOFS = { x: -18, z: -6, half: 80 }; // the square the roof map covers: the same 160 m as the walk map
export const NOISE_RAIN = `uniform sampler2D uRoof; float roofAt(vec2 p){ return texture2D(uRoof,vec2(p.x-(${ROOFS.x - ROOFS.half}.),${ROOFS.z + ROOFS.half}.-p.y)/${ROOFS.half * 2}.).r; }`; // height of the first roof, or the ground, at x and z
const wetness = s => { for (const k of ['uAmb', 'uWet', 'uRoof']) s.uniforms[k] = LOOK[k]; }, WETTING = `uniform vec3 uAmb; uniform float uWet; ${NOISE_RAIN}`;

// Random values on a 128 x 128 x 128 grid, worked out once by the same formula as h13 below. Reading them back costs one lookup; working out eight per octave per pixel was a large part of the frame on a laptop.
// The grid is centred on the village, and big enough that the large patches of wear come out where the formula puts them. Only the finest grain repeats.
const noise = { value: (() => {
  const N = 128, D = new Uint8Array(N ** 3), fr = v => v - Math.floor(v), c = k => fr((k < N / 2 ? k : k - N) * 0.1031);
  for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const a = c(x), b = c(y), d = c(z), s = a * (d + 31.32) + b * (b + 31.32) + d * (a + 31.32); D[i] = Math.round(fr((a + s + b + s) * (d + s)) * 255); }
  const t = new T.Data3DTexture(D, N, N, N); t.format = T.RedFormat; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
})() };
const NOISE = `
uniform highp sampler3D uNoise;
float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return texture(uNoise,(i+f+.5)/128.).r; }
float fb(vec3 p){ return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1+3.7)*.15+vn(p*8.3+1.9)*.08; }`;

// The drawn sky, shared by the visible dome and by reflections.
export function skyMaterial(forLight = false) {
  return new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: { time, uNoise: noise, sun: { value: SUN_DIR }, ...(forLight ? {} : LOOK) },
    vertexShader: 'varying vec3 d; void main(){ d=(modelMatrix*vec4(position,0.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 sun; uniform float time; ${forLight ? '' : 'uniform vec3 uFog,uLow,uHigh,uZen; uniform float uDisc,uStars,uCloud;'} ${NOISE}
    void main(){ vec3 n=normalize(d); float h=n.y; vec3 c=mix(${forLight ? `vec3(${SKY_LOW}),vec3(${SKY_HIGH})` : 'uLow,uHigh'},smoothstep(0.,.75,h));
      ${forLight ? 'c=mix(vec3(.34,.265,.17),c,smoothstep(-.10,.015,h));' : 'c=mix(uFog,mix(c,uZen,.35),smoothstep(-.02,.20,h));'}
      float s=max(dot(n,sun),0.); c+=vec3(1.,.72,.40)*(pow(s,5.)*.30+pow(s,40.)*.45+pow(s,900.)*${forLight ? '0.' : '14.'})${forLight ? '' : '*uDisc'};
      ${forLight ? '' : `if(h>.01){ vec2 q=n.xz/(h+.18)*vec2(1.1,2.1); float k=smoothstep(.50-.22*uCloud,.80,fb(vec3(q*1.25+time*(.004+.012*uCloud),2.)))*smoothstep(.03,.28,h); vec3 cl=mix(vec3(.86,.77,.66)+vec3(.25,.16,.06)*pow(s,3.)*uDisc,uFog*vec3(.62,.64,.70),uCloud)*mix(1.,.10,uStars*(1.-uCloud)); c=mix(c,cl,k*mix(.42,.8,uCloud));
        if(uStars>.01){ vec3 g=n*150.; float st=h13(floor(g)); c+=vec3(.8,.88,1.)*step(.9965,st)*smoothstep(.45,.0,length(fract(g)-.5))*(.6+.4*sin(time*2.+st*900.))*uStars*(1.-k)*smoothstep(.05,.3,h)*1.3; } }`}
      gl_FragColor=vec4(c,1.); }`,
  });
}

const TL = new T.TextureLoader(); let aniso = 16;
export function tex(name, srgb = true, repeat = true) { const t = TL.load(`textures/${name}.webp`); if (srgb) t.colorSpace = T.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping; else t.flipY = name.startsWith('sign_') ? false : true; t.anisotropy = aniso; return t; }

// ---- surfaces -------------------------------------------------------------------------------------------------------
// kind: which weathering story the surface tells.
const PLASTER = 'vec3(.47,.38,.275)';
const SURF = {
  lime: { t: 'lime', s: 0.55, n: 0.55, r: 0.92, age: 1 }, limeA: { t: 'lime', s: 0.5, n: 0.6, r: 0.92, age: 1, dado: [1.52, '.075,.205,.46', '.42,.07,.045'] }, limeB: { t: 'lime', s: 0.55, n: 0.6, r: 0.9, age: 1 },
  limeC: { t: 'lime', s: 0.5, n: 0.6, r: 0.92, age: 1.1, dado: [1.22, '.10,.30,.25', '.75,.66,.45'] }, limeD: { t: 'lime', s: 0.6, n: 0.7, r: 0.9, age: 1.1 }, limeE: { t: 'mud', s: 0.5, n: 0.75, r: 0.95, age: 1.25 },
  limeF: { t: 'lime', s: 0.5, n: 0.6, r: 0.92, age: 1.05, dado: [1.28, '.40,.125,.07', '.80,.70,.50'] }, limeR: { t: 'lime', s: 0.6, n: 0.7, r: 0.9, age: 0.9, bands: 1 },
  mud: { t: 'mud', s: 0.6, n: 0.9, r: 0.97 }, mudwall: { t: 'mud', s: 0.5, n: 1, r: 0.97 }, brick: { t: 'brick', s: [1 / 1.92, 1 / 1.2], n: 1.1, r: 0.93, age: 0.25 },
  concrete: { t: 'stone', s: 0.75, n: 0.45, r: 0.95, stain: 1 }, stone: { t: 'stone', s: 0.8, n: 0.8, r: 0.88 }, clay: { t: 'stone', s: 0.9, n: 0.5, r: 0.96, dust: 1 }, tile: { t: 'stone', s: 0.7, n: 0.55, r: 0.88, moss: 1 },
  wood: { t: 'wood', s: 0.9, n: 0.7, r: 0.78, swap: 1 }, bark: { t: 'wood', s: 0.8, n: 1.6, r: 0.95, swap: 1 }, bamboo: { t: 'wood', s: 0.5, n: 0.3, r: 0.8, swap: 1 }, tin: { t: 'tin', s: 0.45, n: 0.4, r: 0.55, m: 0.35 },
  metal: { r: 0.5, m: 0.35 }, steel: { r: 0.26, m: 0.9 }, plastic: { r: 0.42 }, cloth: { t: 'cloth', s: 3, n: 0.4, r: 0.95 }, cloth2: { t: 'cloth', s: 3, n: 0.3, r: 0.95, thin: 1 }, hay: { t: 'mud', s: 1.6, n: 1.6, r: 1 }, dung: { t: 'mud', s: 2.2, n: 1.2, r: 1 },
  weave: { t: 'weave', s: [5, 2.6], r: 0.9, cut: 1 }, weave2: { t: 'cloth', s: 5, n: 1.5, r: 0.95 }, veg: { r: 0.42 }, kiln: { t: 'brick', s: 0.4, n: 0.4, r: 1 },
};
export function surface(name, cls, lm) {
  const S = SURF[name] || {}, m = new T.MeshStandardMaterial({ vertexColors: true, roughness: S.r ?? 0.8, metalness: S.m ?? 0, side: ['cloth2', 'weave', 'plastic', 'tin', 'tile'].includes(name) ? T.DoubleSide : T.FrontSide });
  if (S.t) { const sc = Array.isArray(S.s) ? S.s : [S.s, S.s]; m.map = tex(S.t); m.map.repeat.set(sc[0], sc[1]); if (S.swap) { m.map.center.set(0, 0); m.map.rotation = Math.PI / 2; } if (S.n) { m.normalMap = tex(S.t + '_n', false); m.normalMap.repeat.copy(m.map.repeat); m.normalMap.rotation = m.map.rotation; m.normalScale.setScalar(S.n); } }
  if (S.cut) { m.alphaTest = 0.5; }
  if (cls === 'L') { m.lightMap = lm; m.lightMapIntensity = 2.5 * Math.PI; }
  patch(m, S, cls); return m;
}
export function patch(m, S, cls) {
  m.onBeforeCompile = s => {
    s.uniforms.uTime = time; s.uniforms.uNoise = noise; wetness(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vWN; ${cls === 'V' ? 'attribute vec3 _light; varying vec3 vL;' : ''}`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz; vWN=normalize(mat3(modelMatrix)*objectNormal); ${cls === 'V' ? 'vL=_light;' : ''}`);
    let f = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vWN; float gShade=1.; float gRain=0.; ${cls === 'V' ? 'varying vec3 vL;' : ''} ${NOISE} ${WETTING}`);
    let c = '', rain = '{ gRain=uWet*smoothstep(.45,.08,roofAt(vW.xz+vWN.xz*.14)-vW.y)*(.3+.7*max(vWN.y,0.)); diffuseColor.rgb*=1.-.42*gRain; }';
    if (S.dado) c += `{ float e=vW.y+.02*vn(vW*3.)-${S.dado[0].toFixed(2)}; float d=smoothstep(.012,-.012,e); vec3 b=vec3(${S.dado[1]}); float ln=smoothstep(.05,.035,abs(e)); vec3 tx=diffuseColor.rgb/max(vColor.rgb,vec3(.02)); diffuseColor.rgb=mix(diffuseColor.rgb,b*tx*1.05,d); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${S.dado[2]})*tx,ln); }`;
    if (S.bands) c += '{ float a=smoothstep(.30,.28,vW.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.075,.045),a*step(abs(vWN.y),.6)); }';
    if (S.age) c += `{ float A=${S.age.toFixed(2)}, up=step(abs(vWN.y),.6), base=exp(-max(vW.y-.30,0.)/.42); vec3 q=vW*1.25; float n=fb(q+11.), n2=fb(vW*4.6);
      float peel=smoothstep(.60,.645,n*.62+n2*.26+base*.26*A+.02)*up*min(A,1.); float rim=smoothstep(.555,.60,n*.62+n2*.26+base*.26*A+.02)*up*min(A,1.)-peel;
      diffuseColor.rgb=mix(diffuseColor.rgb,${PLASTER}*(.72+.6*n2),peel*.94); diffuseColor.rgb*=1.-.20*rim;
      float st=fb(vec3(vW.x*5.,vW.y*.45,vW.z*5.)); diffuseColor.rgb*=1.-.34*smoothstep(.52,.76,st)*up*smoothstep(.6,2.6,vW.y)*A;          // rain streaks
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.245,.155)*(.7+.6*n2),up*smoothstep(.25,.95,base*(.55+.9*n2))*.62*min(A,1.)); diffuseColor.rgb*=.93+.16*fb(vW*.55); }`;
    if (S.stain) c += '{ float n=fb(vW*.9+3.), n2=fb(vec3(vW.x*4.,vW.y*.6,vW.z*4.)); diffuseColor.rgb*=.74+.36*n+.22*n2; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.33,.22),smoothstep(.55,.1,vW.y)*.45); }';
    if (S.dust) c += '{ float tp=smoothstep(.5,.9,vWN.y)*smoothstep(.5,.25,vW.y); float n=fb(vW*vec3(.9,1.,.9)+2.), n2=fb(vW*vec3(5.,5.,5.)); float d=clamp(.30+1.5*(n-.38)+.7*(n2-.45),.08,.92)*tp; diffuseColor.rgb=mix(diffuseColor.rgb*.92,vec3(.56,.43,.285)*(.8+.4*n2),d); }';
    if (S.moss) c += '{ float n=fb(vW*1.4); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.095,.06),smoothstep(.52,.74,n)*.6); diffuseColor.rgb*=.80+.4*fb(vW*.8+4.); }';
    f = f.replace('#include <color_fragment>', `#include <color_fragment>\n${c}\nif(uWet>.003) ${rain}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.30,gRain*.75);');
    // soft light comes from the bake, not from the environment map; reflections are dimmed where the bake is dark
    f = f.replace('#include <lights_fragment_maps>', T.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', cls === 'V' ? 'irradiance+=vL*12.566371; gShade=clamp(dot(vL,vec3(5.2)),.03,1.);' : 'gShade=clamp(dot(lightMapIrradiance,vec3(.42)),.03,1.);').replace('radiance += iblRadiance;', 'radiance += iblRadiance*gShade;') + '\n#if defined( RE_IndirectDiffuse )\nirradiance*=uAmb;\n#endif\n');
    if (S.thin) f = f.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS>0\n{ float b=max(-dot(normal,directionalLights[0].direction),0.); reflectedLight.directDiffuse+=b*.30*directionalLights[0].color*diffuseColor.rgb*diffuseColor.rgb*gShade; }\n#endif');
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => JSON.stringify(S) + cls;
}

function groundMaterial() {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.97, map: tex('earth'), normalMap: tex('earth_n', false) }); m.map.repeat.setScalar(0.42); m.normalMap.repeat.setScalar(0.42); m.normalScale.setScalar(0.85);
  m.onBeforeCompile = s => {
    s.uniforms.uNoise = noise; wetness(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; attribute vec3 _light; varying vec3 vL;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz; vL=_light;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vL; float gShade=1.; float gWet=0.; float gPool=0.; ${NOISE} ${WETTING}`)
      .replace('#include <color_fragment>', `{ vec3 M=vColor.rgb; vec2 uv2=vMapUv*.23+.37; vec3 t2=texture2D(map,uv2).rgb; vec3 tx=diffuseColor.rgb*.62+t2*.45; float n=fb(vW*.5), n2=fb(vW*3.1);
        vec3 earth=mix(vec3(.60,.445,.275),vec3(.50,.355,.215),smoothstep(.35,.65,n)); vec3 dust=vec3(.66,.515,.345), turf=mix(vec3(.33,.315,.135),vec3(.42,.36,.18),n2);
        vec3 c=mix(earth,dust,clamp(M.r*.9,0.,1.)); float g=smoothstep(.42,.62,M.g*.75+n2*.42); c=mix(c,turf,g*.72);
        float tr=min(abs(abs(vW.z-(-.5*sin(vW.x*.13+.6)+.3))-.72),1.); c*=1.-.20*smoothstep(.24,.05,tr+.12*n2)*step(1.9,abs(vW.x))*step(-16.,vW.x)*step(vW.x,40.);      // cart ruts
        gWet=M.b; if(uWet>.003){ float open=uWet*smoothstep(.6,.2,roofAt(vW.xz+(n2-.45)*.5)-vW.y); gWet=max(gWet,open*(.42+.25*n2)); gPool=open*smoothstep(.55,.61,fb(vW*vec3(.55,1.,.55)+9.)+.05*smoothstep(.24,.05,tr)*step(1.9,abs(vW.x))*step(-16.,vW.x)*step(vW.x,40.)+.07*(uWet-1.)); } c=mix(c,vec3(.17,.125,.08),smoothstep(.15,.8,gWet)*.85); c*=.84+.32*fb(vW*1.1+5.); diffuseColor.rgb=tx*c*1.12; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.42,smoothstep(.45,.95,gWet)),.06,gPool); diffuseColor.rgb*=1.-.45*gPool;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,gPool*.97));')
      .replace('#include <lights_fragment_maps>', T.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', 'irradiance+=vL*12.566371*uAmb; gShade=clamp(dot(vL,vec3(4.)),.03,1.);').replace('radiance += iblRadiance;', 'radiance += iblRadiance*gShade;'));
  };
  return m;
}

// ---- leaves, grass and crops ------------------------------------------------------------------------------------------
function foliage(name, { wind = 0.05, trans = 0.55, tint = '#ffffff', stiff = 0 } = {}) {
  const m = new T.MeshStandardMaterial({ map: tex(name, true, false), alphaTest: 0.42, side: T.DoubleSide, roughness: 0.78, color: tint });
  m.onBeforeCompile = s => {
    s.uniforms.uTime = time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; attribute vec4 aN; varying float vAO; varying vec3 vPuff;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);').replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal=normalize((viewMatrix*vec4(aN.xyz,0.)).xyz);')
      .replace('#include <project_vertex>', `vec4 wp=modelMatrix*instanceMatrix*vec4(transformed,1.); float hh=${stiff ? 'uv.y*uv.y' : '1.'}; float ph=wp.x*.6+wp.z*.5; wp.xyz+=vec3(sin(uTime*1.25+ph)+.5*sin(uTime*2.9+ph*2.3),.25*sin(uTime*1.9+ph*1.7),cos(uTime*1.05+ph*1.2))*${wind.toFixed(3)}*hh; vAO=aN.w*${stiff ? 'mix(.38,1.,uv.y)' : '1.'}; vPuff=aN.xyz; vec4 mvPosition=viewMatrix*wp; gl_Position=projectionMatrix*mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAO; varying vec3 vPuff;')
      .replace('#include <alphatest_fragment>', '{ vec2 du=dFdx(vMapUv)*512., dv=dFdy(vMapUv)*512.; float lod=max(0.,.5*log2(max(dot(du,du),dot(dv,dv)))); diffuseColor.a*=1.+lod*.28; } if(diffuseColor.a<.42) discard;')
      .replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace(/float faceDirection = [^;]+;/, 'float faceDirection=1.;'))
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.indirectDiffuse*=vAO; reflectedLight.indirectSpecular*=vAO*.5; reflectedLight.directSpecular*=.5;
        #if NUM_DIR_LIGHTS>0
        { vec3 L=directionalLights[0].direction; float back=pow(max(dot(normalize(-vViewPosition),L),0.),3.); reflectedLight.directDiffuse*=mix(.55,1.,vAO); reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*vec3(1.05,1.15,.42)*(.10+.75*back)*vAO*${trans.toFixed(2)}*.32; }
        #endif`);
  };
  m.customProgramCacheKey = () => name + wind + trans + stiff; return m;
}
function rnd(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const dummy = new T.Object3D();
function cards(items, mat, geo, cast, cell = 0) { // items: {p, s:[w,h], rot:[x,y,z], n:[x,y,z], ao, tint}. cell: metres; the cards are then kept in squares of that size, and a square the camera cannot see is not drawn
  if (cell) { const by = new Map(), g = new T.Group(); for (const it of items) { const k = `${Math.floor(it.p.x / cell)},${Math.floor(it.p.z / cell)}`; (by.get(k) || by.set(k, []).get(k)).push(it); } for (const list of by.values()) { const m = cards(list, mat, geo, cast); m.computeBoundingSphere(); m.boundingSphere.radius += 1.5; m.frustumCulled = true; g.add(m); } return g; }
  const g = geo.clone(), im = new T.InstancedMesh(g, mat, items.length), N = new Float32Array(items.length * 4); const col = new T.Color();
  items.forEach((it, i) => { dummy.position.copy(it.p); dummy.rotation.set(...it.rot); dummy.scale.set(it.s[0], it.s[1], it.s[0]); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); N.set([...it.n, it.ao], i * 4); im.setColorAt(i, col.setRGB(...(it.tint || [1, 1, 1]))); });
  g.setAttribute('aN', new T.InstancedBufferAttribute(N, 4)); im.castShadow = !!cast; im.receiveShadow = true; im.frustumCulled = false;
  if (cast) im.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: mat.map, alphaTest: 0.5, side: T.DoubleSide });
  return im;
}
const PLANE = new T.PlaneGeometry(1, 1), CROSS = (() => { // three crossed blades standing on the ground
  const g = new T.BufferGeometry(), P = [], U = [], I = []; for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3, c = Math.cos(a) / 2, s = Math.sin(a) / 2, b = k * 4; P.push(-c, 0, -s, c, 0, s, c, 1, s, -c, 1, -s); U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(I); return g; })();

const laneX = y => 0.55 * Math.sin(y * 0.16) + 0.003 * y * Math.abs(y), laneY = x => 0.5 * Math.sin(x * 0.13 + 0.6) - 0.3;
export { laneX, laneY };

export async function buildWorld(scene, renderer, quality = 1, onBytes) {
  aniso = renderer.capabilities.getMaxAnisotropy();
  const lm = tex('lightmap', true, false); lm.channel = 1; lm.flipY = false;
  const [gltf, info] = await Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('models/village.glb', onBytes), fetch('models/village.json').then(r => r.json())]);
  const W = new T.Group(); W.name = 'village'; const V3 = p => new T.Vector3(p[0], p[2], -p[1]);
  // The village's plan, from world/layout.py: lanes, yards, houses, trees, fields and the pond, in the game's x and z
  const L = info.layout, [PX, PZ] = L.pond, EDGE = [L.core[0] - L.skirt, L.core[1] + L.skirt, L.core[2] - L.skirt, L.core[3] + L.skirt], MID = [(EDGE[0] + EDGE[1]) / 2, (EDGE[2] + EDGE[3]) / 2];
  const segs = L.lanes.flatMap(l => l.pts.slice(1).map((b, i) => [...l.pts[i], ...b, l.hw])), toLane = (x, z) => { let best = 1e9; for (const [ax, az, bx, bz, hw] of segs) { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - ax - t * dx, z - az - t * dz) - hw; if (d < best) best = d; } return best; }; // metres to the edge of the nearest lane, below 0 on it
  const G = 1, GX = Math.ceil((EDGE[1] - EDGE[0]) / G), GZ = Math.ceil((EDGE[3] - EDGE[2]) / G), away = new Float32Array(GX * GZ); for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) away[j * GX + i] = toLane(EDGE[0] + (i + 0.5) * G, EDGE[2] + (j + 0.5) * G); // worked out once on a 1 m grid
  const lane = (x, z) => { const i = Math.floor((x - EDGE[0]) / G), j = Math.floor((z - EDGE[2]) / G); return i < 0 || j < 0 || i >= GX || j >= GZ ? 99 : away[j * GX + i]; };
  const pondD = (x, y) => { const dx = x - PX, dy = y + PZ, a = Math.atan2(dy, dx); return Math.hypot(dx * 0.82, dy) - (5.6 + 1.5 * Math.sin(a * 2 + 0.6) + 0.9 * Math.sin(a * 3 - 1.1) + 0.35 * Math.sin(a * 5)); }; // metres to the pond's bank, below 0 in the water. y is north, as in world/layout.py
  const LANDCUT = `if(abs(vW.x-(${MID[0].toFixed(2)}))<${((EDGE[1] - EDGE[0]) / 2 - 0.8).toFixed(2)}&&abs(vW.z-(${MID[1].toFixed(2)}))<${((EDGE[3] - EDGE[2]) / 2 - 0.8).toFixed(2)}) discard; `; // the far land leaves a hole where the village's own ground lies
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(o => {
    if (!o.isMesh) return; const base = (o.material.name || o.name), [name, cls0] = base.split('__'), cls = name === 'ground' ? 'V' : (cls0 || 'V').slice(0, 1);
    o.castShadow = !/^(sign_|dark|glass|glow|ember|tvscreen|water2|ground)/.test(name); o.receiveShadow = true; o.name = name;
    if (name === 'ground') o.material = groundMaterial();
    else if (name.startsWith('sign_')) { o.material = new T.MeshStandardMaterial({ map: tex(name, true, false), roughness: 0.85, vertexColors: true }); patch(o.material, {}, 'V'); if (name === 'sign_panchayat') { o.material.transparent = true; } o.material.polygonOffset = true; o.material.polygonOffsetFactor = -2; }
    else if (name === 'dark') o.material = new T.MeshBasicMaterial({ color: '#0d0a07', side: T.DoubleSide });
    else if (name === 'glow') o.material = new T.MeshBasicMaterial({ color: new T.Color(3.2, 2.0, 0.95) });
    else if (name === 'ember') o.material = new T.MeshBasicMaterial({ color: new T.Color(2.4, 0.62, 0.12) });
    // DISABLED (2026-12-27): no news channel in the story, so the TV is off. To bring it back, use the next line and set NEWS in game.js.
    // else if (name === 'tvscreen') { o.material = new T.MeshBasicMaterial({ map: tex('sign_tv', true, false) }); o.material.color.setScalar(1.15); W.userData.tv = o; }
    else if (name === 'tvscreen') { o.material = new T.MeshStandardMaterial({ color: '#0c1013', roughness: 0.16 }); W.userData.tv = o; }
    else if (name === 'glass') { o.material = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.08, transparent: true, opacity: 0.16, side: T.DoubleSide, depthWrite: false, specularIntensity: 1 }); }
    else if (name === 'water2') o.material = new T.MeshStandardMaterial({ color: '#4d5a55', roughness: 0.08 });
    else o.material = surface(name, cls, lm);
  });
  W.add(gltf.scene);

  const r = rnd(12), sph = () => { const z = r() * 2 - 1, a = r() * 6.283, k = Math.sqrt(1 - z * z); return new T.Vector3(k * Math.cos(a), z, k * Math.sin(a)); };
  // the peepal
  const tips = info.tree.map(V3), centre = tips.reduce((a, b) => a.add(b), new T.Vector3()).divideScalar(tips.length); centre.y -= 0.6; const leaves = [];
  for (const tip of tips) for (let i = 0; i < 30 * quality; i++) {
    const d = sph(), p = tip.clone().addScaledVector(d, 0.30 + 0.62 * Math.cbrt(r())), out = p.clone().sub(centre), ol = out.length(); out.divideScalar(ol).lerp(d, 0.38).normalize(); if (p.y < 2.75) continue;
    const s = 0.62 + r() * 0.42, k = 0.82 + r() * 0.3; leaves.push({ p, s: [s, s], rot: [r() * 6.28, r() * 6.28, r() * 6.28], n: out.toArray(), ao: T.MathUtils.clamp(0.30 + (ol - 0.8) * 0.26 + out.y * 0.16, 0.22, 1), tint: [k * (0.92 + r() * 0.22), k, k * 0.9] });
  }
  W.add(cards(leaves, foliage('leaf', { wind: 0.035, trans: 0.8 }), PLANE, true));

  // trees beyond the houses, and hedges
  // the far ring is always outside the shadow box, so only the near trees are asked for shadows
  const near = [], far = [], trunks = [], cores = []; const bushMat = foliage('bush', { wind: 0.05, trans: 0.6 });
  const tree = (x, z, h, w, solid) => { const c = new T.Vector3(x, h * 0.62, z), n = Math.round((solid ? 140 : 300) * quality); trunks.push([x, z, h]); const lobes = Array.from({ length: 7 }, () => sph().multiply(new T.Vector3(w * 0.55, h * 0.22, w * 0.55)).add(c)); if (solid) for (const L of lobes) cores.push([L.clone(), w * 0.25, w * 0.20]); const hue = [0.8 + r() * 0.35, 0.86 + r() * 0.25, 0.75 + r() * 0.35];
    for (let i = 0; i < n; i++) { const L = lobes[i % 7], d = sph(), p = L.clone().add(d.clone().multiplyScalar(w * 0.40)); const o = p.clone().sub(c).normalize().lerp(d, 0.45).normalize(), s = w * (0.30 + r() * 0.18), k = 0.78 + r() * 0.3; (solid ? far : near).push({ p, s: [s, s], rot: [r() * 6.28, r() * 6.28, r() * 6.28], n: o.toArray(), ao: T.MathUtils.clamp(0.58 + 0.42 * d.y + 0.12 * o.y, 0.24, 1), tint: hue.map(v => v * k) }); } };
  for (const [x, z, h, w] of L.trees) tree(x, z, h, w); // the same list keeps feet off their trunks: world/layout.py
  for (let i = 0; i < 120; i++) { const a = (i / 120) * 6.283 + r() * 0.04, R = 128 + r() * 44; tree(MID[0] + Math.cos(a) * R, MID[1] + Math.sin(a) * R * 1.08, 8 + r() * 6, 6 + r() * 5, true); }
  W.add(cards(near, bushMat, PLANE, true, 40), cards(far, bushMat, PLANE, false, 80));
  const cg = new T.IcosahedronGeometry(1, 2), cm = new T.InstancedMesh(cg, new T.MeshStandardMaterial({ color: '#2f3d1a', roughness: 1, envMapIntensity: 0.7 }), cores.length); cores.forEach(([c, a, b2], i) => { dummy.position.copy(c); dummy.rotation.set(0, i, 0); dummy.scale.set(a, b2, a); dummy.updateMatrix(); cm.setMatrixAt(i, dummy.matrix); }); cm.frustumCulled = false; W.add(cm);
  const tg = new T.CylinderGeometry(0.11, 0.2, 1, 9).translate(0, 0.5, 0), tm = new T.InstancedMesh(tg, new T.MeshStandardMaterial({ color: '#5b4a39', roughness: 1 }), trunks.length); trunks.forEach(([x, z, h], i) => { dummy.position.set(x, -0.2, z); dummy.rotation.set(0.05 * r(), r() * 6, 0.06 * r()); dummy.scale.set(h * 0.17, h * 0.6, h * 0.17); dummy.updateMatrix(); tm.setMatrixAt(i, dummy.matrix); }); tm.castShadow = true; tm.frustumCulled = false; W.add(tm);
  const pots = []; for (const p of info.plants) for (let i = 0; i < 40; i++) { const d = sph(); d.y = Math.abs(d.y); const q = V3(p).add(d.clone().multiplyScalar(0.30 * Math.cbrt(r()))); pots.push({ p: q.setY(q.y + 0.12), s: [0.26, 0.26], rot: [r() * 6, r() * 6, r() * 6], n: d.toArray(), ao: 0.55 + 0.45 * d.y, tint: [0.85, 1, 0.8] }); }
  W.add(cards(pots, bushMat, PLANE, true));

  // grass on the verges
  const bare = [...L.yards, ...L.houses.map(h => [h[1], h[2], Math.max(h[4], h[5]) * 0.5 + 1.1]), [...L.school, 9.5], [...L.tank, 3.6], [...L.bus_stop, 2.6]], toHouse = (x, z) => Math.min(...bare.map(([bx, bz, br]) => Math.hypot(x - bx, z - bz) - br)), inField = (x, z) => L.fields.some(f => x > f[1] && x < f[2] && z > f[3] && z < f[4]);
  const clear = (x, z) => lane(x, z) > 0.05 && bare.every(([bx, bz, br]) => Math.hypot(x - bx, z - bz) > br) && pondD(x, -z) > 0.4 && !inField(x, z);
  const up = [0, 1, 0], tuft = [], TW = L.core[1] - L.core[0], TH = L.core[3] - L.core[2]; for (let i = 0; i < 3.9 * TW * TH * quality; i++) { const x = L.core[0] + r() * TW, z = L.core[2] + r() * TH; if (!clear(x, z) || r() > Math.min(1, 1.25 - lane(x, z) / 34)) continue; /* thick along the lanes, thinning out towards the fields */ const f = Math.sin(x * 0.7 + 1.3) * Math.cos(z * 0.6) + Math.sin(x * 0.23 - z * 0.31); if (f + r() * 1.4 < 0.6) continue; const h = 0.13 + r() * 0.24, k = 0.72 + r() * 0.38; tuft.push({ p: new T.Vector3(x, 0.07, z), s: [h * 1.5, h], rot: [0, r() * 6.28, 0], n: up, ao: 0.95, tint: [k * 0.88, k * 0.84, k * 0.74] }); }
  W.add(cards(tuft, foliage('grass', { wind: 0.02, stiff: 1, trans: 0.6 }), CROSS, false, 32));
  // fields: mustard, young wheat, sugarcane. Planted thick where the village looks at them, and thinner, with bigger plants, further in
  const CROP = { mustard: [1.1, 0.95, 5.6], wheat: [0.55, 0.9, 5.4], cane: [2.7, 1.5, 3.2] }, grown = { mustard: [], wheat: [], cane: [] }; // height, width, plants to the square metre
  for (const [kind, x0, x1, z0, z1] of L.fields) { const [h, w, per] = CROP[kind]; for (let i = 0; i < (x1 - x0) * (z1 - z0) * per * quality; i++) { const x = T.MathUtils.lerp(x0, x1, r()), z = T.MathUtils.lerp(z0, z1, r()), d = lane(x, z), thin = d < 14 ? 1 : d < 30 ? 0.42 : 0.2; if (r() > thin || toHouse(x, z) < 1.5) continue; const k = 0.84 + r() * 0.26, big = 1 / Math.sqrt(thin); grown[kind].push({ p: new T.Vector3(x, 0, z), s: [w * (0.8 + r() * 0.5) * big, h * (0.85 + r() * 0.3)], rot: [0, r() * 6.28, 0], n: up, ao: 0.95, tint: [k, k, k] }); } }
  W.add(cards(grown.mustard, foliage('mustard', { wind: 0.05, stiff: 1, trans: 0.7 }), CROSS, false, 32), cards(grown.wheat, foliage('wheat', { wind: 0.04, stiff: 1, trans: 0.7 }), CROSS, false, 32), cards(grown.cane, foliage('cane', { wind: 0.09, stiff: 1, trans: 0.7 }), CROSS, true, 32));

  // land past the village edge: a patchwork of crops fading into haze
  const land = new T.Mesh(new T.PlaneGeometry(600, 600, 1, 1).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ roughness: 1, color: '#ffffff' }));
  land.material.onBeforeCompile = s => { s.uniforms.uNoise = noise; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; ${NOISE}`).replace('#include <map_fragment>', LANDCUT + 'vec2 q=mat2(.96,-.28,.28,.96)*vW.xz/vec2(27.,17.); vec2 c=floor(q), e=abs(fract(q)-.5); float k=h13(vec3(c,1.)); vec3 col=k<.36?vec3(.46,.40,.09):k<.68?vec3(.25,.32,.11):k<.84?vec3(.40,.31,.19):vec3(.30,.33,.14); col=mix(col,vec3(.40,.33,.20),smoothstep(.470,.488,max(e.x,e.y))); diffuseColor.rgb=col*(.75+.5*fb(vec3(vW.xz*.6,1.)));'); };
  land.position.y = -0.32; land.receiveShadow = false; W.add(land);

  // the crooked pond: true reflections, murky green depth, lily pads and reeds
  const sd = SUN_DIR.toArray().map(v => v.toFixed(4)).join(',');
  const water = new Reflector(new T.CircleGeometry(9.6, 72), { textureWidth: 768, textureHeight: 768, clipBias: 0.002, multisample: 0, shader: {
    name: 'Pond', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uTime: { value: 0 }, uNoise: { value: null }, uFog: { value: null }, uFogD: { value: 0 }, uDisc: { value: 1 }, uAmb: { value: null } },
    vertexShader: 'uniform mat4 textureMatrix; varying vec4 vR; varying vec3 vW; void main(){ vR=textureMatrix*vec4(position,1.); vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 uFog,uAmb; uniform float uTime,uFogD,uDisc; varying vec4 vR; varying vec3 vW; ${NOISE}
      float pd(vec2 p){ vec2 d=p-vec2(${PX.toFixed(2)},${(-PZ).toFixed(2)}); float a=atan(d.y,d.x); return length(d*vec2(.82,1.))-(5.6+1.5*sin(a*2.+.6)+.9*sin(a*3.-1.1)+.35*sin(a*5.)); }
      float hgt(vec2 p){ return vn(vec3(p*1.7+uTime*vec2(.10,.06),uTime*.12))+.5*vn(vec3(p*4.3-uTime*vec2(.12,.16),uTime*.2)); }
      void main(){ vec2 q=vW.xz; float e=.06, h0=hgt(q); vec2 g=vec2(hgt(q+vec2(e,0.))-h0,hgt(q+vec2(0.,e))-h0)/e; vec3 n=normalize(vec3(-g.x*.030,1.,-g.y*.030)); vec3 v=normalize(cameraPosition-vW);
        float bank=pd(vec2(vW.x,-vW.z)); vec4 r=vR; r.xy+=n.xz*vec2(.9,1.6)*r.w*.55; vec3 refl=texture2DProj(tDiffuse,r).rgb; float fr=.07+.90*pow(1.-max(dot(n,v),0.),2.4);
        vec3 deep=vec3(.020,.030,.014), shallow=vec3(.115,.085,.042); vec3 c=mix(shallow,deep,smoothstep(-.1,-1.9,bank)); float alg=smoothstep(.62,.80,fb(vec3(q*.55,2.))+.16*smoothstep(-2.6,-.3,bank)); c=mix(c,vec3(.055,.090,.020),alg*.6)*uAmb; shallow*=uAmb;
        vec3 col=mix(c,refl,fr*(1.-.55*alg)); vec3 h=normalize(v+vec3(${sd})); col+=vec3(1.,.74,.47)*pow(max(dot(n,h),0.),420.)*2.2*uDisc; col=mix(col,shallow*.55,smoothstep(-.22,.02,bank)*.55);
        vec3 fv=vW-cameraPosition; float fl=length(fv), ff=1.-exp(-pow(fl*uFogD,1.6)); col=mix(col,mix(uFog,uFog*vec3(1.545,1.333,1.031),pow(max(dot(normalize(fv),vec3(${sd})),0.),4.)*.65*uDisc),ff); gl_FragColor=vec4(col,1.); }` } });
  water.material.uniforms.uTime = time; water.material.uniforms.uNoise = noise; for (const k of ['uFog', 'uFogD', 'uDisc', 'uAmb']) water.material.uniforms[k] = LOOK[k]; water.rotation.x = -Math.PI / 2; water.position.set(PX, -0.34, PZ); W.add(water); W.userData.water = water;
  // The reflection draws the whole village again, so it is only refreshed when it would look different: every second frame beside the pond, and further off only once the camera has moved or turned.
  const mirror = water.onBeforeRender, was = { p: new T.Vector3(1e9, 0, 0), q: new T.Quaternion(), n: 1e9 }; water.userData.every = 0; // every: 1 = each frame, for comparing
  water.onBeforeRender = (rd, sc, cam) => {
    was.n++; const d = cam.position.distanceTo(water.position), moved = was.p.distanceTo(cam.position) > d * 0.012 || was.q.angleTo(cam.quaternion) > 0.02;
    const jumped = was.p.distanceTo(cam.position) > 2 || was.q.angleTo(cam.quaternion) > 0.4; // a cut, or the pond coming back into view
    if (water.userData.every !== 1 && !jumped && (d < 17 ? was.n < 2 : was.n < (moved ? 3 : 45))) return;
    was.n = 0; was.p.copy(cam.position); was.q.copy(cam.quaternion); mirror.call(water, rd, sc, cam);
  };
  const padG = new T.CircleGeometry(1, 22, 0.25, Math.PI * 2 - 0.5).rotateX(-Math.PI / 2), pads = []; for (let i = 0; i < 900 && pads.length < 120; i++) { const x = PX + (r() * 2 - 1) * 8, y = -PZ + (r() * 2 - 1) * 8, d = pondD(x, y); if (d > -0.5 || d < -3.2 || Math.sin(x * 0.9) + Math.cos(y * 1.1) < 0.35) continue; pads.push([x, -y]); }
  const pm = new T.InstancedMesh(padG, new T.MeshStandardMaterial({ roughness: 0.5, side: T.DoubleSide }), pads.length); const pc = new T.Color(); pads.forEach(([x, z], i) => { dummy.position.set(x, -0.325 + r() * 0.006, z); dummy.rotation.set((r() - 0.5) * 0.07, r() * 6.3, (r() - 0.5) * 0.07); dummy.scale.setScalar(0.10 + r() * 0.15); dummy.updateMatrix(); pm.setMatrixAt(i, dummy.matrix); pm.setColorAt(i, pc.setRGB(0.12 + r() * 0.10, 0.23 + r() * 0.12, 0.06)); }); pm.receiveShadow = true; W.add(pm);
  const reeds = []; for (let i = 0; i < 2600 && reeds.length < 260; i++) { const x = PX + (r() * 2 - 1) * 10, y = -PZ + (r() * 2 - 1) * 10, d = pondD(x, y); if (d < -0.35 || d > 0.5 || (x > PX + 3.7 && y < -PZ + 2)) continue; /* none where the steps go down */ if (Math.sin(x * 1.3 + y) < -0.1) continue; const k = 0.75 + r() * 0.3; reeds.push({ p: new T.Vector3(x, -0.36, -y), s: [0.7 + r() * 0.4, 0.8 + r() * 0.8], rot: [0, r() * 6.3, 0], n: up, ao: 0.9, tint: [k * 0.9, k, k * 0.8] }); }
  W.add(cards(reeds, foliage('cane', { wind: 0.05, stiff: 1, trans: 0.6 }), CROSS, true));

  // dry leaves under the peepal
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 0.34, 0.05, 0.34, 0.62, 0.02, 0.22, 1.25, 0.03, 0, 0.62, 0.02, -0.22, 0.34, 0.05, -0.34], 3)); lg.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]); lg.computeVertexNormals();
  const dl = new T.InstancedMesh(lg, new T.MeshStandardMaterial({ roughness: 0.9, side: T.DoubleSide }), 620); for (let i = 0; i < 620; i++) { const a = r() * 6.28, q = i < 170 ? 1.2 + r() * 1.05 : 2.6 + Math.pow(r(), 1.6) * 5.5; dummy.position.set(L.chunks.office[0] + 0.9 + Math.cos(a) * q, i < 170 ? 0.79 : 0.155, L.chunks.office[1] - 9.9 + Math.sin(a) * q); dummy.rotation.set((r() - 0.5) * 0.6, r() * 6.28, (r() - 0.5) * 0.6); dummy.scale.setScalar(0.055 + r() * 0.045); dummy.updateMatrix(); dl.setMatrixAt(i, dummy.matrix); const k = 0.6 + r() * 0.6; dl.setColorAt(i, r() < 0.3 ? pc.setRGB(0.52 * k, 0.40 * k, 0.09 * k) : pc.setRGB(0.34 * k, 0.19 * k, 0.085 * k)); } dl.receiveShadow = true; W.add(dl);

  // steam from the kettle, dust hanging in the light
  const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(0.4, 'rgba(255,255,255,.35)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const n = 420, P = new Float32Array(n * 3); for (let i = 0; i < n; i++) P.set([(r() * 2 - 1) * 13, r() * 4.2, (r() * 2 - 1) * 13], i * 3); const mg = new T.BufferGeometry(); mg.setAttribute('position', new T.BufferAttribute(P, 3));
  const motes = new T.Points(mg, new T.PointsMaterial({ map: soft, size: 0.012, transparent: true, opacity: 0.28, depthWrite: false, color: new T.Color(1, 0.82, 0.55), blending: T.AdditiveBlending })); motes.material.onBeforeCompile = s => { s.uniforms.uTime = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=vec3(sin(uTime*.21+position.z*3.),sin(uTime*.17+position.x*2.)*.5,cos(uTime*.19+position.y*4.))*.35;'); }; W.add(motes);
  // kitchen smoke and kettle steam: soft puffs that rise, widen and thin out
  const puff = (at, count, h, size, tone, alpha, drift) => { const g = new T.BufferGeometry(), q = new Float32Array(count * 3), s = new Float32Array(count); for (let i = 0; i < count; i++) { s[i] = i / count; } g.setAttribute('position', new T.BufferAttribute(q, 3)); g.setAttribute('seed', new T.BufferAttribute(s, 1)); const pts = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: time, uAmb: LOOK.uAmb, map: { value: soft }, tone: { value: new T.Color(...tone) } },
    vertexShader: `attribute float seed; uniform float uTime; varying float a; void main(){ float l=fract(seed+uTime*${(0.16 / h).toFixed(4)}); vec3 p=vec3(sin(seed*40.+l*4.)*.05+l*l*${drift.toFixed(2)},l*${h.toFixed(2)},cos(seed*31.+l*3.)*.05-l*l*${(drift * 0.35).toFixed(2)}); a=smoothstep(0.,.12,l)*pow(1.-l,1.6); vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=${size.toFixed(3)}*(.35+1.9*l)*projectionMatrix[1][1]*${(600).toFixed(1)}/max(-mv.z,.2); }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 tone,uAmb; varying float a; void main(){ gl_FragColor=vec4(tone*uAmb,texture2D(map,gl_PointCoord).a*a*${alpha.toFixed(3)}); }` })); pts.position.copy(at); pts.frustumCulled = false; W.add(pts); };
  puff(new T.Vector3(6.72, 1.28, -4.0), 14, 0.7, 0.09, [0.9, 0.86, 0.8], 0.20, 0.10); puff(new T.Vector3(L.chunks.home[0] - 8.6, 4.35, L.chunks.home[1] + 6.2), 26, 4.5, 0.42, [0.74, 0.69, 0.6], 0.16, 1.9); puff(new T.Vector3(L.kiln[0], 19.6, L.kiln[1]), 24, 22, 3.6, [0.55, 0.50, 0.43], 0.26, 12);
  for (const [i, h] of L.houses.entries()) if (i % 4 === 1) puff(new T.Vector3(h[1] + 1.2, 4.1, h[2] + 0.6), 22, 4.2, 0.4, [0.74, 0.69, 0.6], 0.14, 1.7); // a few more kitchens are cooking
  scene.add(W); return { group: W, info, V3 };
}
