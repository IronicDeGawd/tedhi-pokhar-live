import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { dressCharacter, Face } from './face.js';
import { Actor } from './actor.js';

// Face measurements per character, in centimetres, read off their own face card.
export const CAST = {
  nikhil: {
    name: 'Nikhil', height: 1.79, irisColor: '#3f2618', hair: '#15110f', faceZ: 10, palm: [0.22, 0.14],
    eyes: [
      { a: [-5.62, 161.50], b: [-1.90, 161.55], up: 162.38, lo: 160.55, iris: [-3.35, 161.62, 0.95] },
      { a: [1.82, 161.48], b: [5.55, 161.50], up: 162.38, lo: 160.52, iris: [3.33, 161.62, 0.95] },
    ],
    mouth: { x: -0.03, y: 152.50, corner: 152.80, half: 3.2 }, chin: 146.6, brow: { y: 164.4, inner: 1.1, outer: 6.9 },
  },
  lallan: {
    name: 'Lallan', height: 1.74, mic: true, palm: [0.30, 0.22], irisColor: '#4a2a1a', hair: '#191310', faceZ: 11, fringe: [161.85, 164.6, 10.3, 0.055],
    eyes: [
      { a: [-5.78, 157.23], b: [-2.05, 157.10], up: 158.17, lo: 156.20, iris: [-3.80, 157.28, 0.90] },
      { a: [2.00, 157.10], b: [5.76, 157.23], up: 158.17, lo: 156.20, iris: [3.78, 157.28, 0.90] },
    ],
    mouth: { x: 0, y: 149.38, corner: 149.88, half: 3.9 }, chin: 145.4, brow: { y: 160, inner: 1.2, outer: 7.2 },
  },
  shivnath: {
    name: 'Shivnath', height: 1.72, palm: [0.26, 0.18], irisColor: '#3a241a', hair: '#85888a', hairKeep: 0.85, faceZ: 11, lidFrom: -2.2, // his brows sit right on his eyes, so the eyelids take their colour from below
    eyes: [
      { a: [-5.15, 157.72], b: [-1.76, 157.62], up: 158.46, lo: 156.68, iris: [-3.24, 157.70, 0.80] },
      { a: [1.73, 157.62], b: [5.18, 157.72], up: 158.46, lo: 156.68, iris: [3.20, 157.70, 0.80] },
    ],
    mouth: { x: 0, y: 148.85, corner: 148.15, half: 3.9 }, chin: 144.2, brow: { y: 159.4, inner: 0.9, outer: 6.3 },
  },
  girdhari: {
    name: 'Girdhari', height: 1.76, palm: [0.30, 0.22], irisColor: '#2f1d16', hair: '#15110f', faceZ: 12.5,
    eyes: [
      { a: [-5.55, 159.66], b: [-1.94, 159.70], up: 160.73, lo: 158.82, iris: [-3.32, 159.80, 0.90] },
      { a: [1.85, 159.70], b: [5.58, 159.66], up: 160.73, lo: 158.82, iris: [3.32, 159.80, 0.90] },
    ],
    mouth: { x: 0, y: 151.75, corner: 152.2, half: 3.9 }, chin: 147.2, brow: { y: 163.3, inner: 1.2, outer: 7.2 },
  },
  gupta: {
    name: 'Gupta ji', height: 1.70, palm: [0.24, 0.16], irisColor: '#1d1512', hair: '#15110f', faceZ: 8,
    eyes: [
      { a: [-5.55, 154.94], b: [-1.12, 155.08], up: 155.30, lo: 153.42, iris: [-3.00, 154.75, 0.85] },
      { a: [1.30, 155.10], b: [5.70, 154.95], up: 155.30, lo: 153.42, iris: [3.24, 154.75, 0.85] },
    ],
    mouth: { x: 0.25, y: 146.05, corner: 144.7, half: 3.6 }, chin: 141.4, brow: { y: 158, inner: 0.8, outer: 6.6 },
  },
  savitri: {
    name: 'Savitri Devi', height: 1.58, palm: [0.26, 0.18], irisColor: '#3a261c', hair: '#1b1716', faceZ: 12.5,
    eyes: [
      { a: [-6.58, 141.88], b: [-2.08, 141.68], up: 143.32, lo: 140.40, iris: [-3.93, 141.97, 1.08] },
      { a: [2.08, 141.68], b: [6.58, 141.88], up: 143.32, lo: 140.40, iris: [3.85, 141.97, 1.08] },
    ],
    mouth: { x: 0, y: 134.0, corner: 134.55, half: 3.8 }, chin: 130.6, brow: { y: 145.6, inner: 1.5, outer: 7.3 },
  },
  pintu: {
    name: 'Pintu', height: 1.70, palm: [0.24, 0.16], irisColor: '#3f241b', hair: '#15110f', faceZ: 7,
    eyes: [
      { a: [-5.20, 154.50], b: [-1.50, 154.50], up: 155.88, lo: 153.05, iris: [-2.92, 154.50, 1.00] },
      { a: [1.35, 154.50], b: [5.10, 154.45], up: 155.88, lo: 153.05, iris: [2.83, 154.53, 1.00] },
    ],
    mouth: { x: 0, y: 147.0, corner: 147.2, half: 3.2 }, chin: 142.3, brow: { y: 158.35, inner: 1.0, outer: 6.2 },
  },
  raju: {
    name: 'Raju', height: 1.68, palm: [0.24, 0.16], irisColor: '#241814', hair: '#15110f', faceZ: 10, lidFrom: -1.9,
    eyes: [
      { a: [-5.20, 153.60], b: [-2.10, 153.46], up: 154.18, lo: 152.79, iris: [-3.32, 153.60, 0.84] },
      { a: [1.88, 153.46], b: [4.97, 153.60], up: 154.18, lo: 152.79, iris: [3.18, 153.60, 0.84] },
    ],
    mouth: { x: 0, y: 145.28, corner: 144.5, half: 3.7 }, chin: 140.2, brow: { y: 155.3, inner: 0.7, outer: 6.4 },
  },
  kiran: {
    name: 'Kiran', height: 1.60, palm: [0.26, 0.18], irisColor: '#3f2a20', hair: '#15110f', faceZ: 11.2,
    eyes: [
      { a: [-6.60, 142.10], b: [-2.20, 141.20], up: 143.75, lo: 140.40, iris: [-3.86, 142.14, 1.22] },
      { a: [2.20, 141.20], b: [6.60, 142.10], up: 143.75, lo: 140.40, iris: [3.86, 142.14, 1.22] },
    ],
    mouth: { x: 0, y: 134.2, corner: 135.6, half: 3.8 }, chin: 131, brow: { y: 145.8, inner: 1.5, outer: 7.3 },
  },
  suman: {
    name: 'Suman', height: 1.63, palm: [0.26, 0.18], irisColor: '#46261f', hair: '#15110f', faceZ: 13,
    eyes: [
      { a: [-6.79, 146.05], b: [-2.33, 145.40], up: 147.05, lo: 144.30, iris: [-4.00, 145.86, 1.12] },
      { a: [2.25, 145.40], b: [6.70, 146.05], up: 147.05, lo: 144.30, iris: [3.90, 145.86, 1.12] },
    ],
    mouth: { x: 0, y: 137.4, corner: 138.3, half: 3.7 }, chin: 133.2, brow: { y: 149, inner: 1.3, outer: 7.2 },
  },
  mla: {
    name: 'Vidhayak ji', height: 1.70, palm: [0.30, 0.22], irisColor: '#33211b', hair: '#15110f', faceZ: 12.4,
    eyes: [
      { a: [-5.05, 155.48], b: [-1.72, 155.62], up: 156.38, lo: 154.74, iris: [-2.71, 155.61, 0.86] },
      { a: [1.68, 155.62], b: [5.00, 155.48], up: 156.38, lo: 154.74, iris: [2.71, 155.61, 0.86] },
    ],
    mouth: { x: 0, y: 147.75, corner: 149.1, half: 4.6 }, chin: 143.6, brow: { y: 159.2, inner: 1.1, outer: 6.1 },
  },
};
// DISABLED (2026-12-27): Lallan himself, with the news channel. The owner wants problems to come from someone who works for the secretary.
// DISABLED (2026-12-28): Pintu as Lallan's model in other clothes. He has his own body now.
// CAST.pintu ={ ...CAST.lallan, name: 'Pintu', model: 'lallan', mic: false, clothes: { shirt: '#a9c39a', check: '#3f6b52', trousers: '#6b5a49' } };
CAST.phool = { ...CAST.lallan, name: 'Phoolchand', model: 'lallan', mic: false, clothes: { shirt: '#c9b98a', check: '#7a5a34', trousers: '#5a5148' } }; // the vegetable seller: Lallan's body, which nobody else uses, in his own clothes

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), tl = new T.TextureLoader();

// A picture unpacked in the background, because villagers arrive while the game is already running.
async function picture(url) {
  try {
    const r = await fetch(url); if (!r.ok) throw new Error(`${url} ${r.status}`);
    const t = new T.Texture(await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })); t.flipY = false; t.needsUpdate = true; return t;
  } catch { return tl.loadAsync(url); } // older browsers
}

// The channel's handheld mic, held in the right hand.
export function makeMic() {
  const g = new T.Group(), dark = new T.MeshStandardMaterial({ color: '#1c1d20', roughness: 0.42 }), foam = new T.MeshStandardMaterial({ color: '#b3261e', roughness: 1 });
  g.add(new T.Mesh(new T.LatheGeometry([[0, 0], [0.0105, 0.001], [0.0125, 0.01], [0.0145, 0.12], [0.017, 0.15], [0.017, 0.158], [0, 0.158]].map(p => new T.Vector2(...p)), 24), dark));
  const ball = new T.SphereGeometry(0.029, 28, 20); ball.scale(1, 1.18, 1); const h = new T.Mesh(ball, foam); h.position.y = 0.188; g.add(h);
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#f3ede0'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#c4161c'; x.fillRect(0, 0, 256, 150); x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '700 84px Khand, Mukta, sans-serif'; x.fillText('कसम से', 128, 104); x.fillStyle = '#17150f'; x.fillText('न्यूज़', 128, 230);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const cube = new T.Mesh(new T.BoxGeometry(0.052, 0.046, 0.052), new T.MeshStandardMaterial({ map: t, roughness: 0.5 })); cube.position.y = 0.128; g.add(cube);
  g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return g;
}

export async function loadCharacter(id, onBytes) {
  const L = CAST[id], file = L.model || id;
  const [gltf, meta, tex] = await Promise.all([loader.loadAsync(`models/${file}.glb`, onBytes), fetch(`models/${file}_card.json`).then(r => r.json()), picture(`models/${file}_face.webp`)]);
  tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 16;
  const root = new T.Group(); root.add(gltf.scene); root.updateMatrixWorld(true);
  let mesh, head; root.traverse(o => { if (o.isSkinnedMesh) mesh = o; if (o.isBone && o.name === 'Head') head = o; });
  for (const k of ['map', 'normalMap', 'roughnessMap']) if (mesh.material[k]) mesh.material[k].anisotropy = 16;
  mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  const rig = dressCharacter(mesh, head, { ...meta, tex }, { ...L, root });
  const actor = new Actor(root, { id, palm: L.palm }), face = new Face(rig);
  if (meta.grip) { // the hand knows where a held thing sits and which way it points
    const H = actor.b.rH, i = mesh.skeleton.bones.indexOf(H), toBone = mesh.skeleton.boneInverses[i].clone().multiply(rig.uniforms.uDeqInv.value); const at = new T.Vector3(...meta.grip.at).applyMatrix4(toBone), axis = new T.Vector3(...meta.grip.axis).transformDirection(toBone), s = new T.Vector3().setFromMatrixScale(toBone).x; actor.palm = { at, axis };
    if (L.mic) { const mic = makeMic(), holder = new T.Group(); mic.position.y = -0.062; holder.add(mic); holder.position.copy(at); holder.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis); holder.scale.setScalar(s); H.add(holder); holder.visible = false; actor.held = { axis, holder }; }
  }
  const gi = mesh.morphTargetDictionary?.grip; const grip = () => { if (gi !== undefined) mesh.morphTargetInfluences[gi] = Math.min(1, Math.max(actor.hold * 1.6, actor.fist)); if (actor.held) actor.held.holder.visible = actor.hold > 0.35; };
  return { grip, id, root, mesh, head, rig, actor, face, info: L, update(t, dt, camera) { face.update(t, dt); actor.update(t, dt); root.updateMatrixWorld(true); grip(); rig.sync(camera); } };
}
