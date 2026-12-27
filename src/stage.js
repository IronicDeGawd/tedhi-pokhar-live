import * as T from 'three';
import { EffectComposer, RenderPass, EffectPass, SMAAEffect, SMAAPreset, BloomEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect, HueSaturationEffect, BrightnessContrastEffect, Effect } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import { skyMaterial, SUN_DIR, FOG, time } from './world.js';

// Picture levels, cheapest first: how many pixels are drawn per screen point, and how contact shading (N8AO) is done. src/speed.js picks one to suit the machine.
// Nearly all the time on a laptop goes on pixels, so these two matter more than anything else. Contact shading is always worked out at half size.
export const LEVELS = [{ ratio: 0.85, ao: null }, { ratio: 1, ao: 'Performance' }, { ratio: 1.25, ao: 'Low' }, { ratio: 1.5, ao: 'Low' }, { ratio: 2, ao: 'Medium' }];

// quality: 2 = everything, 1 = balanced, 0 = light
export function createStage({ quality = 2, studio = false } = {}) {
  const renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.NoToneMapping; // tone mapping happens once, in the effects chain
  document.body.prepend(renderer.domElement);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(studio ? 26 : 38, 1, 0.08, 420);
  scene.fog = FOG; const env = new T.Scene(); env.add(new T.Mesh(new T.SphereGeometry(50, 48, 32), skyMaterial(true)));
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, 0.015).texture; scene.environmentIntensity = 1;
  const sky = new T.Mesh(new T.SphereGeometry(300, 64, 40), skyMaterial(false)); sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);

  const sun = new T.DirectionalLight(new T.Color().setRGB(1, 0.74, 0.47), 4.7); sun.castShadow = true; const R = studio ? 2.4 : 21; sun.shadow.mapSize.setScalar(quality > 0 ? 4096 : 2048);
  Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 90 }); sun.shadow.radius = studio ? 4 : 2.2; sun.shadow.bias = -0.0004; sun.shadow.normalBias = studio ? 0.012 : quality > 0 ? 0.04 : 0.07; scene.add(sun, sun.target);
  const focus = new T.Vector3(1e9, 0, 0);
  function aimSun(p) { // keep the shadow box around the player, moving in whole texels so edges never crawl
    if (focus.distanceTo(p) < (studio ? 0.5 : 3.5)) return; focus.copy(p); shade.stale = true; const texel = (2 * R) / sun.shadow.mapSize.x, right = new T.Vector3(0, 1, 0).cross(SUN_DIR).normalize(), up = SUN_DIR.clone().cross(right); const u = Math.round(p.dot(right) / texel) * texel, v = Math.round(p.dot(up) / texel) * texel;
    sun.target.position.copy(right).multiplyScalar(u).addScaledVector(up, v).addScaledVector(SUN_DIR, p.dot(SUN_DIR)); sun.position.copy(sun.target.position).addScaledVector(SUN_DIR, 45); sun.target.updateMatrixWorld(); sun.updateMatrixWorld(); }
  // Nothing in the village moves its shadow, only people do. So the village's shadows are drawn once and kept, and each frame starts from that copy and adds the people.
  // Call still() after anything in the village moves. aimSun does it when the shadow box follows the player.
  const shade = { live: false, stale: true, kept: null, every: 2, n: 0 }, // people's shadows are renewed every second frame
    folk = new T.Scene(), sm = renderer.shadowMap, draw = sm.render.bind(sm);
  folk.matrixWorldAutoUpdate = false; folk.overrideMaterial = new T.MeshDepthMaterial({ side: T.FrontSide }); sm.autoUpdate = false; // front faces, the same as the characters' own shadowSide in face.js
  sm.render = (lights, sc, cam) => {
    if (sc !== scene || cam !== camera || !lights.length) return; // the pond's mirror view uses the same shadows
    if (shade.live || !folk.children.length) { sm.needsUpdate = true; draw(lights, sc, cam); shade.stale = true; return; }
    if (shade.stale) {
      const seen = folk.children.map(o => o.visible); folk.children.forEach(o => { o.visible = false; }); sm.needsUpdate = true; draw(lights, sc, cam); folk.children.forEach((o, i) => { o.visible = seen[i]; }); shade.stale = false;
      const map = sun.shadow.map; if (shade.kept?.width !== map.width) { shade.kept?.dispose(); shade.kept = new T.WebGLRenderTarget(map.width, map.height); shade.kept.depthTexture = new T.DepthTexture(map.width, map.height, map.depthTexture.type); renderer.initRenderTarget(shade.kept); }
      renderer.copyTextureToTexture(map.depthTexture, shade.kept.depthTexture);
    } else if ((shade.n = (shade.n + 1) % shade.every) !== 0) return; else renderer.copyTextureToTexture(shade.kept.depthTexture, sun.shadow.map.depthTexture);
    const target = renderer.getRenderTarget(), clear = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(sun.shadow.map); renderer.render(folk, sun.shadow.camera); renderer.autoClear = clear; renderer.setRenderTarget(target);
  };
  const people = (...roots) => { folk.children = roots; }; // borrowed, not moved: they stay children of the real scene
  aimSun(new T.Vector3());

  const composer = new EffectComposer(renderer, { frameBufferType: T.HalfFloatType, multisampling: 0 }); // edges are smoothed once, by SMAA at the end
  composer.addPass(new RenderPass(scene, camera));
  const ao = new N8AOPostPass(scene, camera, 1, 1); Object.assign(ao.configuration, { aoRadius: studio ? 0.22 : 0.55, distanceFalloff: 0.6, intensity: 2.0, color: new T.Color('#24180f'), gammaCorrection: false, halfRes: true, accumulate: false }); ao.autoDetectTransparency = false; composer.addPass(ao); // that check redraws the glass and smoke twice a frame for a difference nobody can see
  const bc = new BrightnessContrastEffect({ brightness: 0.03, contrast: 0.205 }), tone = new ToneMappingEffect({ mode: ToneMappingMode.AGX });
  // Contrast and saturation push dark, coloured pixels below zero. Left alone they turn into white patches on real graphics cards, so they are stopped at black before the vignette.
  const black = new Effect('Black', 'void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) { outputColor = vec4(max(inputColor.rgb, 0.0), inputColor.a); }');
  composer.addPass(new EffectPass(camera, new BloomEffect({ intensity: 0.42, luminanceThreshold: 0.92, luminanceSmoothing: 0.25, mipmapBlur: true, radius: 0.68 }), tone, bc, new HueSaturationEffect({ saturation: 0.21 }), black, new VignetteEffect({ offset: 0.32, darkness: 0.42 })));
  composer.addPass(new EffectPass(camera, new SMAAEffect({ preset: SMAAPreset.MEDIUM })));
  const resize = () => { composer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }; addEventListener('resize', resize); resize();
  const setRatio = r => { if (r === renderer.getPixelRatio()) return; renderer.setPixelRatio(r); composer.setSize(innerWidth, innerHeight); };
  let shading; const setAO = mode => { if (mode === shading) return; shading = mode; ao.enabled = !!mode; if (mode) ao.setQualityMode(mode); };
  let level = -1; const setLevel = i => { level = i; setRatio(Math.min(devicePixelRatio, LEVELS[i].ratio)); setAO(LEVELS[i].ao); };
  const top = Math.max(1, LEVELS.findLastIndex((l, i) => !i || LEVELS[i - 1].ratio < devicePixelRatio)); setLevel(Math.min(top, quality > 1 ? 2 : 1)); // levels sharper than the screen are pointless
  return { renderer, scene, camera, composer, sun, aimSun, sky, time, ao, people, shade, still: () => { shade.stale = true; }, setLevel, setRatio, setAO, top, get level() { return level; }, get shading() { return shading; } };
}
