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
};
// Pintu, the office assistant: the same model without the mic, in his own clothes.
// DISABLED (2026-12-27): Lallan himself, with the news channel. The owner wants problems to come from someone who works for the secretary.
CAST.pintu = { ...CAST.lallan, name: 'Pintu', model: 'lallan', mic: false, clothes: { shirt: '#a9c39a', check: '#3f6b52', trousers: '#6b5a49' } };

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), tl = new T.TextureLoader();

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
  const [gltf, meta, tex] = await Promise.all([loader.loadAsync(`models/${file}.glb`, onBytes), fetch(`models/${file}_card.json`).then(r => r.json()), tl.loadAsync(`models/${file}_face.webp`)]);
  tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 16;
  const root = new T.Group(); root.add(gltf.scene); root.updateMatrixWorld(true);
  let mesh, head; root.traverse(o => { if (o.isSkinnedMesh) mesh = o; if (o.isBone && o.name === 'Head') head = o; });
  for (const k of ['map', 'normalMap', 'roughnessMap']) if (mesh.material[k]) mesh.material[k].anisotropy = 16;
  mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  const rig = dressCharacter(mesh, head, { ...meta, tex }, { ...L, root });
  const actor = new Actor(root, { palm: L.palm }), face = new Face(rig);
  if (meta.grip && L.mic) { // the hand knows where a held thing sits and which way it points
    const H = actor.b.rH, i = mesh.skeleton.bones.indexOf(H), toBone = mesh.skeleton.boneInverses[i].clone().multiply(rig.uniforms.uDeqInv.value); const at = new T.Vector3(...meta.grip.at).applyMatrix4(toBone), axis = new T.Vector3(...meta.grip.axis).transformDirection(toBone), s = new T.Vector3().setFromMatrixScale(toBone).x;
    const mic = makeMic(), holder = new T.Group(); mic.position.y = -0.062; holder.add(mic); holder.position.copy(at); holder.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis); holder.scale.setScalar(s); H.add(holder); holder.visible = false; actor.held = { axis, holder };
  }
  const gi = mesh.morphTargetDictionary?.grip; const grip = () => { if (gi !== undefined) mesh.morphTargetInfluences[gi] = Math.min(1, actor.hold * 1.6); if (actor.held) actor.held.holder.visible = actor.hold > 0.35; };
  return { grip, id, root, mesh, head, rig, actor, face, info: L, update(t, dt, camera) { face.update(t, dt); actor.update(t, dt); root.updateMatrixWorld(true); grip(); rig.sync(camera); } };
}
