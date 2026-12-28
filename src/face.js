import * as T from 'three';

// Living faces for one-piece character meshes.
// Every character has a "face card" (a flat, front-on picture of their own face). The shader slides that picture around
// the mouth, draws a real mouth interior behind the lips, and draws the eyes itself so they can look, blink and catch light.
// Measurements are centimetres in the character's modelling pose: x = their left, y = up, z = forward.

const vec = a => new T.Vector2(...a);

export function dressCharacter(mesh, headBone, card, L) {
  const src = mesh.material;
  const m = new T.MeshPhysicalMaterial({ map: src.map, normalMap: src.normalMap, normalScale: new T.Vector2(0.9, 0.9), roughnessMap: src.roughnessMap, roughness: 1, metalness: 0, specularIntensity: 0.6, side: T.DoubleSide, shadowSide: T.FrontSide });
  mesh.updateWorldMatrix(true, false); headBone.updateWorldMatrix(true, false);
  const rootInv = L.root.matrixWorld.clone().invert(), idx = mesh.skeleton.bones.indexOf(headBone);
  const bind = rootInv.clone().multiply(headBone.matrixWorld), deq = bind.clone().multiply(mesh.skeleton.boneInverses[idx]);
  const headBindRot = new T.Matrix3().setFromMatrix4(new T.Matrix4().extractRotation(bind));
  const u = {
    uDeq: { value: deq }, uDeqInv: { value: deq.clone().invert() }, uV2H: { value: new T.Matrix3() }, uH2V: { value: new T.Matrix3() },
    uCard: { value: card.tex }, uCardBox: { value: new T.Vector3(card.cx * 100, card.cy * 100, card.size * 100) },
    uEyeA: { value: L.eyes.map(e => vec(e.a)) }, uEyeB: { value: L.eyes.map(e => vec(e.b)) }, uEyeY: { value: L.eyes.map(e => vec([e.up, e.lo])) }, uIris: { value: L.eyes.map(e => new T.Vector3(...e.iris)) },
    uIrisCol: { value: new T.Color(L.irisColor || '#5a3421') },
    uLip: { value: new T.Vector4(L.mouth.x, L.mouth.y, L.mouth.corner, L.mouth.half) }, uChin: { value: L.chin },
    uBrow: { value: new T.Vector3(L.brow.y, L.brow.inner, L.brow.outer) },
    uBlink: { value: new T.Vector2() }, uGaze: { value: new T.Vector2() }, uMouth: { value: new T.Vector4() }, uBrowMove: { value: new T.Vector3() },
    uShirt: { value: new T.Color(L.clothes?.shirt || 0) }, uCheck: { value: new T.Color(L.clothes?.check || 0) }, uTrousers: { value: new T.Color(L.clothes?.trousers || 0) }, uDressed: { value: L.clothes ? 1 : 0 },
    uFaceZ: { value: L.faceZ }, uLidFrom: { value: L.lidFrom ?? 0.42 }, uHairTint: { value: new T.Color(L.hair || '#1b1512') }, uHairKeep: { value: L.hairKeep ?? 0.55 }, uFringe: { value: new T.Vector4(...(L.fringe || [9999, 9999, 0, 0])) },
  };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec2 _mat; varying vec3 vB; varying vec2 vMat;
uniform mat4 uDeq, uDeqInv; uniform vec4 uLip, uMouth; uniform vec3 uBrow, uBrowMove; uniform float uChin, uFaceZ;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{ vec3 b=(uDeq*vec4(position,1.)).xyz*100.; vB=b; vMat=_mat;
  float front=smoothstep(uFaceZ-9.,uFaceZ-4.,b.z);
  float jaw=smoothstep(uLip.y,uLip.y-2.4,b.y)*front*smoothstep(uChin-5.,uChin-1.,b.y);
  b.y-=uMouth.x*.62*jaw; b.z-=uMouth.x*.18*jaw;
  float ax=abs(b.x-uLip.x), wy=smoothstep(uBrow.x-1.7,uBrow.x-.5,b.y)*(1.-smoothstep(uBrow.x+1.1,uBrow.x+3.6,b.y)), wx=1.-smoothstep(uBrow.z-.6,uBrow.z+1.2,ax);
  float side=smoothstep(-1.,1.,b.x-uLip.x), inn=1.-smoothstep(uBrow.y,uBrow.y+3.6,ax);
  b.y+=front*wy*wx*(mix(uBrowMove.x,uBrowMove.y,side)*.62+uBrowMove.z*.5*inn);
  transformed=(uDeqInv*vec4(b*.01,1.)).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vB; varying vec2 vMat; float gSkin=0., gEye=0., gCav=0., gGlint=0., gHair=0., gLid=0.; vec3 gEyeN=vec3(0.,0.,1.);
uniform sampler2D uCard; uniform vec3 uCardBox, uIris[2], uIrisCol, uHairTint; uniform vec2 uEyeA[2], uEyeB[2], uEyeY[2], uBlink, uGaze; uniform vec4 uLip, uMouth; uniform mat3 uV2H, uH2V; uniform float uChin, uFaceZ, uHairKeep, uDressed, uLidFrom; uniform vec4 uFringe; uniform vec3 uShirt, uCheck, uTrousers;
// Other clothes on the same model: the rust shirt becomes a checked one, the blue jeans plain trousers. Skin and hair are left alone.
float thread(float x){ float w=fwidth(x)+1e-4, d=abs(fract(x)-.5); return (1.-smoothstep(.10,.10+w,d))*(1.-smoothstep(.35,.9,w)); }
void dress(inout vec3 c){
  float l=dot(c,vec3(.2126,.7152,.0722)), cloth=(1.-smoothstep(.15,.5,vMat.x))*(1.-smoothstep(.3,.7,vMat.y));
  float shirt=cloth*smoothstep(.42,.32,c.g/max(c.r,.004))*smoothstep(.03,.08,c.r), jeans=cloth*smoothstep(1.2,1.7,c.b/max(c.r,.004));
  shirt=max(shirt,smoothstep(.36,.29,c.g/max(c.r,.004))*smoothstep(.03,.08,c.r)*(1.-smoothstep(uChin-1.5,uChin-.5,vB.y))); // collar and cuffs, where the skin mask fades; never the lips
  float k=max(thread(vB.x/3.1),thread(vB.y/3.1)); c=mix(c,mix(uShirt,uCheck,k*.75)*l/.119,shirt); c=mix(c,uTrousers*(.25+.75*l/.087),jeans); }
vec2 gDx=vec2(0.), gDy=vec2(0.); float gFw=0.;
vec3 card(vec2 p){ vec2 q=(p-uCardBox.xy)/uCardBox.z+.5; return textureGrad(uCard,q,gDx/uCardBox.z,gDy/uCardBox.z).rgb; }
void mouth(vec2 p, vec3 vd, inout vec3 col){
  float o=uMouth.x, wide=uMouth.y, smile=uMouth.z, press=uMouth.w;
  float hw=uLip.w*(1.+.10*wide); vec2 c=vec2(uLip.x,uLip.y); vec2 q=p;
  if(p.x<c.x-uLip.w-4.||p.x>c.x+uLip.w+4.||p.y>c.y+3.4||p.y<uChin-.6) return;
  float sx=sign(p.x-c.x), ax=abs(p.x-c.x);
  float near=exp(-pow(max(0.,length((p-c)*vec2(.62,1.))-1.2)/2.2,2.));                       // widen / round the lips
  q.x=c.x+(p.x-c.x)/(1.+wide*.16*near);
  vec2 cr=vec2(uLip.w,uLip.z-uLip.y); vec2 dc=vec2(ax,p.y-c.y)-cr-vec2(.32,.38)*smile; float gw=exp(-dot(dc,dc)/2.6); // smile / frown at the corners
  q.x-=sx*.32*smile*gw; q.y-=.40*smile*gw;
  float qx=(q.x-c.x)/hw, base=c.y+(uLip.z-uLip.y)*qx*qx; float s=pow(max(0.,1.-qx*qx),.72);
  float up=o*.34*s, dn=o*1.55*s, U=base+up, D=base-dn, y=q.y;
  if(y>=U){ float t=clamp((y-U)/2.2,0.,1.); y-=up*(1.-t)*(1.-t); } else if(y<=D){ float t=clamp((D-y)/3.6,0.,1.); y+=dn*(1.-t)*(1.-t); }
  vec2 mv=vec2(q.x,y); float amt=smoothstep(.002,.03,length(mv-p)); vec3 warped=card(mv);
  col=mix(col,warped,amt);
  float aa=gFw+1e-4, inside=smoothstep(-aa,aa,min(U-q.y,q.y-D))*smoothstep(.03,.12,o*s);
  if(inside>0.){
    vec2 par=vd.xy/max(vd.z,.35); vec2 d=q-par*.55; float dx=(d.x-c.x)/hw;                    // look into the mouth, not at a sticker
    vec3 cav=mix(vec3(.11,.018,.016),vec3(.035,.006,.006),smoothstep(0.,1.6,U-q.y));
    vec2 tg=vec2((d.x-c.x)/(hw*.62),(d.y-(base-dn-.10))/(.62+.25*o)); float tn=smoothstep(1.05,.75,length(tg)); cav=mix(cav,vec3(.42,.115,.10)*(.6+.4*(1.-length(tg)*.5)),tn);
    float tl=base+.30-.92+.10*dx*dx, tooth=smoothstep(tl-aa,tl+aa,d.y)*smoothstep(.93,.80,abs(dx)); float gap=abs(fract((d.x-c.x)/.80+.5)-.5)*2.;
    vec3 tc=vec3(.80,.755,.675)*(1.-.42*dx*dx)*(1.-.07*smoothstep(.93,1.,gap));
    cav=mix(cav,tc,tooth); cav*=mix(.40,1.,smoothstep(0.,.42,U-q.y))*mix(.55,1.,smoothstep(0.,.3,q.y-D));
    col=mix(col,cav,inside); gCav=inside; }
}
void eye(int i, vec2 p, vec3 vd, inout vec3 col){
  vec2 A=i==0?uEyeA[0]:uEyeA[1], B=i==0?uEyeB[0]:uEyeB[1], Y=i==0?uEyeY[0]:uEyeY[1]; vec3 I=i==0?uIris[0]:uIris[1]; float bl=i==0?uBlink.x:uBlink.y;
  if(p.x<A.x-.4||p.x>B.x+.4||p.y>Y.x+1.||p.y<Y.y-.8) return;
  float t=clamp((p.x-A.x)/(B.x-A.x),0.,1.), y0=mix(A.y,B.y,t), arc=sin(3.14159*t);
  float up=y0+(Y.x-.5*(A.y+B.y))*pow(arc,.72), lo=y0-(.5*(A.y+B.y)-Y.y)*pow(arc,.92);
  float ul=mix(up,lo+.06,bl), aa=gFw*.9+.004, edge=smoothstep(-.05,.10,p.x-A.x)*smoothstep(-.05,.10,B.x-p.x);
  float lid=step(.004,bl)*edge*smoothstep(up+.26,up+.10,p.y)*smoothstep(lo-.06,lo+.0,p.y);
  vec3 sk=card(vec2(p.x,Y.x+uLidFrom)); sk*=mix(1.,.86,smoothstep(up-.1,ul,p.y)); col=mix(col,sk,lid); gLid=max(gLid,lid);
  float in_=smoothstep(-aa,aa,min(ul-p.y,p.y-lo))*step(A.x,p.x)*step(p.x,B.x);
  vec2 par=vd.xy/max(vd.z,.4); vec2 g=I.xy+uGaze*vec2(.62,.34); vec2 e=(p-g+par*.10)/I.z; float r=length(e);
  vec3 w=vec3(.78,.745,.71); w=mix(w,vec3(.66,.47,.42),.55*smoothstep(.62,1.,abs(t-.5)*2.));
  float ra=gFw/I.z+.01; vec3 ir=uIrisCol*mix(1.35,.55,smoothstep(.35,.95,r))*(1.+.75*smoothstep(.5,-.8,e.y)*smoothstep(.40,.65,r)); ir*=1.-.65*smoothstep(.80,1.,r);
  ir=mix(vec3(.012,.008,.007),ir,smoothstep(.40-ra,.44+ra,r)); vec3 ey=mix(ir,w,smoothstep(1.-ra*1.4,1.+ra*1.4,r));
  ey*=mix(.42,1.,smoothstep(0.,.50,ul-p.y))*mix(.80,1.,smoothstep(0.,.22,p.y-lo));
  col=mix(col,ey,in_); gEye=max(gEye,in_);
  vec2 h=(p-g-vec2(-.30,.34)*I.z)/I.z; gGlint+=in_*(smoothstep(.21,.14,length(h*vec2(1.,.9)))+.35*smoothstep(.13,.07,length((p-g-vec2(.34,-.36)*I.z)/I.z)));
  vec2 ec=vec2(.5*(A.x+B.x),y0); gEyeN=mix(gEyeN,normalize(vec3((p-ec)*vec2(.17,.30)*vec2(1.,1.)+vec2(0.,.05),1.)),max(in_,lid));
  float th=(.105+.035*bl)*pow(arc,.45)*(1.+.5*abs(t-.5)); float ln=edge*smoothstep(th+aa,th-aa,abs(p.y-ul)); col=mix(col,vec3(.035,.020,.016),ln*.92); gEye*=1.-ln;
}
void livingFace(inout vec3 col){
  gDx=dFdx(vB.xy); gDy=dFdy(vB.xy); gFw=min(abs(gDx.y)+abs(gDy.y),.5);
  if(vB.z<uFaceZ-8.5) return; vec3 vd=normalize(uV2H*normalize(vViewPosition)); mouth(vB.xy,vd,col); eye(0,vB.xy,vd,col); eye(1,vB.xy,vd,col); }`)
      .replace('#include <map_fragment>', `diffuseColor*=texture2D(map,vMapUv,-1.); // one step sharper, so neighbouring patches of the texture never blend together
{ gSkin=clamp(vMat.x,0.,1.); vec3 c=diffuseColor.rgb; if(uDressed>.5) dress(c); livingFace(c); float hr=clamp(vMat.y,0.,1.)*(1.-gEye), fr=step(uFringe.x,vB.y)*step(vB.y,uFringe.y)*smoothstep(0.,.25,vB.z-(uFringe.z-uFringe.w*vB.x*vB.x)); if(fr>0.){ c=mix(c,uHairTint,fr); hr=max(hr,fr); } gHair=hr; float lm=dot(c,vec3(.333)); c=mix(c,mix(uHairTint*(.75+lm*7.),c,uHairKeep),hr); gSkin*=(1.-gEye)*(1.-gCav)*(1.-hr); diffuseColor.rgb=c; }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
{ float hr=gHair; roughnessFactor=max(roughnessFactor,.42); roughnessFactor=mix(roughnessFactor,.58,gSkin); roughnessFactor=mix(roughnessFactor,.66,hr); roughnessFactor=mix(roughnessFactor,.10,gEye); roughnessFactor=mix(roughnessFactor,.42,gCav); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
normal=normalize(mix(normal,normalize(uH2V*gEyeN),max(gEye,gLid))); normal=normalize(mix(normal,normalize(uH2V*vec3(0.,.1,1.)),gCav));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.96,.9)*min(gGlint,1.)*1.1*(1.-0.);')
      .replace('#include <lights_physical_pars_fragment>', T.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;',
        `vec3 irradiance = dotNL * directLight.color;
        { float nl=dot(geometryNormal,directLight.direction); vec3 wr=vec3(.34,.13,.07)*gSkin; // light softly wraps and warms at the edge of shadow on skin only
          reflectedLight.directDiffuse+=(saturate((nl+wr)/(1.+wr))-dotNL)*directLight.color*BRDF_Lambert(material.diffuseContribution); }`));
  };
  mesh.material = m;
  const tmp = new T.Matrix3(), rot = new T.Matrix4();
  return {
    uniforms: u, material: m,
    sync(camera) { // camera direction as seen from inside the head, for parallax in eyes and mouth
      tmp.setFromMatrix4(rot.extractRotation(headBone.matrixWorld)).invert();
      u.uV2H.value.copy(headBindRot).multiply(tmp).multiply(new T.Matrix3().setFromMatrix4(rot.extractRotation(camera.matrixWorld)));
      u.uH2V.value.copy(u.uV2H.value).transpose();
    },
  };
}

// Moods are small on purpose: ordinary people, not masks.
export const MOODS = {
  calm: { brow: [0, 0], inner: 0, smile: 0, squint: 0 },
  warm: { brow: [0.15, 0.15], inner: 0.1, smile: 0.75, squint: 0.12 },
  worried: { brow: [0.1, 0.1], inner: 0.9, smile: -0.55, squint: 0.03 },
  doubtful: { brow: [-0.25, 0.75], inner: 0, smile: -0.2, squint: 0.1 },
  surprised: { brow: [1, 1], inner: 0.35, smile: 0, squint: -0.04 },
  annoyed: { brow: [-0.55, -0.55], inner: -0.7, smile: -0.35, squint: 0.14 },
};

export class Face {
  constructor(rig) {
    this.rig = rig; this.u = rig.uniforms; this.mood = 'calm'; this.cur = { b0: 0, b1: 0, inner: 0, smile: 0, squint: 0 };
    this.nextBlink = 1.4; this.blinkT = 9; this.gaze = new T.Vector2(); this.gazeGoal = new T.Vector2(); this.nextGlance = 2; this.open = 0; this.wide = 0; this.talking = false; this.voice = null;
  }
  update(t, dt) {
    const M = MOODS[this.mood], c = this.cur, k = 1 - Math.exp(-dt * 7);
    c.b0 += (M.brow[0] - c.b0) * k; c.b1 += (M.brow[1] - c.b1) * k; c.inner += (M.inner - c.inner) * k; c.smile += (M.smile - c.smile) * k; c.squint += (M.squint - c.squint) * k;
    if (t > this.nextBlink) { this.blinkT = 0; this.nextBlink = t + 2.2 + Math.random() * 3.2; }
    this.blinkT += dt; const x = this.blinkT, bl = x < 0.07 ? x / 0.07 : x < 0.11 ? 1 : x < 0.26 ? 1 - (x - 0.11) / 0.15 : 0;
    if (t > this.nextGlance) { this.gazeGoal.set((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.25); if (Math.random() < 0.5) this.gazeGoal.set(0, 0); this.nextGlance = t + 0.8 + Math.random() * 2.2; }
    this.gaze.lerp(this.gazeGoal, 1 - Math.exp(-dt * 22));
    let o = 0, w = 0;
    if (this.voice) ({ open: o, wide: w } = this.voice(t));
    else if (this.talking) { const syl = Math.max(0, Math.sin(t * 13.1) * 0.55 + Math.sin(t * 8.3 + 1) * 0.45); const phrase = Math.sin(t * 0.9) > -0.75 ? 1 : 0; o = phrase * (0.10 + 0.62 * syl); w = phrase * Math.sin(t * 5.2) * 0.7; }
    const kt = 1 - Math.exp(-dt * 26); this.open += (o - this.open) * kt; this.wide += (w - this.wide) * kt;
    this.write(Math.max(bl, 0));
  }
  write(bl) {
    const c = this.cur, u = this.u, sq = Math.min(1, Math.max(0, bl + c.squint * (1 - bl)));
    u.uBlink.value.set(sq, sq); u.uGaze.value.copy(this.gaze); u.uMouth.value.set(this.open, this.wide, c.smile, 0); u.uBrowMove.value.set(c.b0, c.b1, c.inner);
  }
}
