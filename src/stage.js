import * as T from 'three';
import { EffectComposer, RenderPass, EffectPass, SMAAEffect, SMAAPreset, BloomEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect, HueSaturationEffect, BrightnessContrastEffect, Effect } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import { skyMaterial, SUN_DIR, FOG, time } from './world.js';

// quality: 2 = everything, 1 = balanced, 0 = light
export function createStage({ quality = 2, studio = false } = {}) {
  const renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, quality > 0 ? 2 : 1.25));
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
    if (focus.distanceTo(p) < (studio ? 0.5 : 2.5)) return; focus.copy(p); const texel = (2 * R) / sun.shadow.mapSize.x, right = new T.Vector3(0, 1, 0).cross(SUN_DIR).normalize(), up = SUN_DIR.clone().cross(right); const u = Math.round(p.dot(right) / texel) * texel, v = Math.round(p.dot(up) / texel) * texel;
    sun.target.position.copy(right).multiplyScalar(u).addScaledVector(up, v).addScaledVector(SUN_DIR, p.dot(SUN_DIR)); sun.position.copy(sun.target.position).addScaledVector(SUN_DIR, 45); sun.target.updateMatrixWorld(); sun.updateMatrixWorld(); }
  aimSun(new T.Vector3());

  const composer = new EffectComposer(renderer, { frameBufferType: T.HalfFloatType, multisampling: quality > 0 ? 4 : 0 });
  composer.addPass(new RenderPass(scene, camera));
  const ao = new N8AOPostPass(scene, camera, 1, 1); Object.assign(ao.configuration, { aoRadius: studio ? 0.22 : 0.55, distanceFalloff: 0.6, intensity: 2.0, color: new T.Color('#24180f'), gammaCorrection: false, halfRes: false, accumulate: false }); ao.setQualityMode(quality === 2 ? 'High' : 'Medium'); composer.addPass(ao);
  const bc = new BrightnessContrastEffect({ brightness: 0.03, contrast: 0.205 }), tone = new ToneMappingEffect({ mode: ToneMappingMode.AGX });
  // Contrast and saturation push dark, coloured pixels below zero. Left alone they turn into white patches on real graphics cards, so they are stopped at black before the vignette.
  const black = new Effect('Black', 'void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) { outputColor = vec4(max(inputColor.rgb, 0.0), inputColor.a); }');
  composer.addPass(new EffectPass(camera, new BloomEffect({ intensity: 0.42, luminanceThreshold: 0.92, luminanceSmoothing: 0.25, mipmapBlur: true, radius: 0.68 }), tone, bc, new HueSaturationEffect({ saturation: 0.21 }), black, new VignetteEffect({ offset: 0.32, darkness: 0.42 })));
  composer.addPass(new EffectPass(camera, new SMAAEffect({ preset: SMAAPreset.HIGH })));
  const resize = () => { composer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }; addEventListener('resize', resize); resize();
  return { renderer, scene, camera, composer, sun, aimSun, sky, time, ao };
}
