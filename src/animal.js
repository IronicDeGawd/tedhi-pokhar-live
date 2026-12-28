import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// Four-legged villagers. The skeleton comes from tools/prep_animal.py; every movement is worked out here, from the speed.
const X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), LEGS = ['BL', 'FL', 'BR', 'FR'], TAU = Math.PI * 2;
const mix = (a, b, k) => a + (b - a) * k, soft = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const ANIMALS = { mallika: { name: 'Mallika', leg: 0.785, reach: 0.36, tint: '#8d8a8c', shine: 0.35 } }; // leg: hip to ankle, metres

export async function loadAnimal(id, onBytes) {
  const A = ANIMALS[id], gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`models/${id}.glb`, onBytes), root = new T.Group();
  root.add(gltf.scene); root.updateMatrixWorld(true); const bones = {};
  root.traverse(o => {
    if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; const src = o.material; o.material = new T.MeshPhysicalMaterial({ map: src.map, normalMap: src.normalMap, roughnessMap: src.roughnessMap, roughness: 1, metalness: 0, specularIntensity: A.shine, color: A.tint }); for (const k of ['map', 'normalMap']) if (o.material[k]) o.material[k].anisotropy = 8; }
    if (o.isBone) { const q = o.getWorldQuaternion(new T.Quaternion()).invert(); bones[o.name] = { o, rest: o.quaternion.clone(), at: o.position.clone(), side: X.clone().applyQuaternion(q), up: Y.clone().applyQuaternion(q) }; }
  });
  const q = new T.Quaternion(), turn = (n, pitch, yaw = 0) => { const b = bones[n]; if (!b) return; b.o.quaternion.copy(b.rest).multiply(q.setFromAxisAngle(b.side, pitch)); if (yaw) b.o.quaternion.multiply(q.setFromAxisAngle(b.up, yaw)); };
  let phase = 0, go = 0;
  const me = {
    id, root, bones, info: A, speed: 0, head: 0, look: 0, rough: 0, // head: 1 = grazing or drinking; look: turns the head, radians; rough: 0 calm to 1 furious
    update(t, dt) {
      const v = me.speed, run = soft(1.6, 3.4, v); go += (Math.min(1, v / 0.5) - go) * Math.min(1, dt * 6);
      const swing = mix(A.reach * Math.min(1, 0.45 + v / 2.2), 0.62, run), hold = mix(0.64, 0.42, run); // hold: the part of a step when the hoof is on the ground
      phase += v * dt * hold / (2 * A.leg * Math.sin(swing));
      LEGS.forEach((n, i) => {
        const p = (phase + mix(i * 0.25, [0, 0.5, 0.1, 0.6][i], run)) % 1, down = p < hold, k = down ? p / hold : (p - hold) / (1 - hold), front = n[0] === 'F';
        const a = (down ? mix(-1, 1, k) : mix(1, -1, soft(0, 1, k))) * swing * go, lift = down ? 0 : Math.sin(Math.PI * k) * go * mix(0.75, 1.25, run); // + swings the leg backwards
        turn(n + '1', a - (front ? 0.30 : 0.42) * lift); turn(n + '2', (front ? 0.95 : 0.85) * lift); turn(n + '3', front ? 0.55 * lift - a * 0.35 * +down : 0.35 * lift - a * 0.35 * +down);
      });
      const nod = Math.sin(phase * TAU * 2) * 0.045 * go, breath = Math.sin(t * 1.5), graze = me.head, angry = me.rough, shake = angry * Math.sin(t * 9) * 0.10 * (1 - go);
      turn('Body', Math.sin(phase * TAU) * 0.05 * run * go); bones.Body.o.position.copy(bones.Body.at).addScaledVector(bones.Body.up, Math.abs(Math.sin(phase * TAU)) * mix(0.012, 0.07, run) * go + breath * 0.003);
      turn('Chest', -Math.sin(phase * TAU) * 0.04 * run * go); turn('Neck', 0.02 * breath + nod + 0.55 * graze + 0.32 * angry, me.look * 0.45 + shake); turn('Head', nod * 0.6 + 0.35 * graze - 0.05 * angry, me.look * 0.55 + shake);
      const flick = Math.max(0, Math.sin(t * 0.9) - 0.72) * 3.2; turn('Tail1', 0.06 * breath - 0.35 * run, Math.sin(t * 5.2) * 0.35 * flick + Math.sin(phase * TAU) * 0.10 * go); turn('Tail2', -0.25 * run, Math.sin(t * 5.2 - 0.9) * 0.55 * flick);
    },
  };
  return me;
}
