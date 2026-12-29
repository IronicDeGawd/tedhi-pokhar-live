import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// Four-legged villagers. The skeleton comes from tools/prep_animal.py; every movement is worked out here, from the speed.
const X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), LEGS = ['BL', 'FL', 'BR', 'FR'], TAU = Math.PI * 2;
const mix = (a, b, k) => a + (b - a) * k, soft = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// leg: hip to ankle, metres. dip: how far neck and head bend down to eat, radians. bow: how far the whole body tips forward for it. fast: from and to which speed it breaks into a run. birds have two legs
export const ANIMALS = {
  // stray: points of the resting shape (as stored in the file) that move with the wrong bone and belong to the head: both horns and ears (she rests with her head turned to her left). horn: a ring round her left horn, where a garland hangs
  mallika: { name: 'Mallika', leg: 0.785, reach: 0.36, tint: '#8d8a8c', shine: 0.35, stray: p => p.z > 0.55 || (p.x > 0.14 && p.y > 0.47 && p.z > 0.36) || (p.x > 0.19 && p.y > 0.31 && p.z > 0.385), horn: p => p.x > 0.19 && p.y > 0.535 && p.y < 0.565 && p.z < 0.5 && p.z > 0.36 },
  dog: { name: 'Moti', leg: 0.27, reach: 0.42, tint: '#ffffff', shine: 0.25, fast: [1.6, 3] },
  goat: { name: 'Goat', leg: 0.35, reach: 0.38, tint: '#ffffff', shine: 0.25, dip: [1.75, -0.35], fast: [1.3, 2.4] },
  hen: { name: 'Hen', leg: 0.085, reach: 0.42, tint: '#ffffff', shine: 0.2, dip: [0.95, 0.2], bow: 0.55, fast: [0.9, 2], bird: true },
};

export async function loadAnimal(id, onBytes) {
  const A = ANIMALS[id], gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`models/${id}.glb`, onBytes), root = new T.Group();
  root.add(gltf.scene); root.updateMatrixWorld(true); const bones = {}; let horn = null;
  root.traverse(o => {
    if (o.isSkinnedMesh && A.stray) { const G = o.geometry.attributes, h = o.skeleton.bones.findIndex(b => b.name === 'Head'), p = new T.Vector3(), ring = new T.Vector3(); let n = 0; for (let i = 0; i < G.position.count; i++) { p.fromBufferAttribute(G.position, i).applyMatrix4(o.bindMatrix); if (A.stray(p)) { G.skinIndex.setXYZW(i, h, 0, 0, 0); G.skinWeight.setXYZW(i, 1, 0, 0, 0); } if (A.horn(p)) { ring.add(p); n++; } } if (n) horn = ring.divideScalar(n).applyMatrix4(o.skeleton.boneInverses[h]); }
    if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; const src = o.material; o.material = new T.MeshPhysicalMaterial({ map: src.map, normalMap: src.normalMap, roughnessMap: src.roughnessMap, roughness: 1, metalness: 0, specularIntensity: A.shine, color: A.tint }); for (const k of ['map', 'normalMap']) if (o.material[k]) o.material[k].anisotropy = 8; }
    if (o.isBone) { const q = o.getWorldQuaternion(new T.Quaternion()).invert(); bones[o.name] = { o, rest: o.quaternion.clone(), at: o.position.clone(), side: X.clone().applyQuaternion(q), up: Y.clone().applyQuaternion(q), lift: Y.clone().applyQuaternion(o.parent.getWorldQuaternion(new T.Quaternion()).invert()) }; } // lift: upwards as its parent sees it, for moving the bone; up: as it sees it itself, for turning it
  });
  const q = new T.Quaternion(), turn = (n, pitch, yaw = 0) => { const b = bones[n]; if (!b) return; b.o.quaternion.copy(b.rest).multiply(q.setFromAxisAngle(b.side, pitch)); if (yaw) b.o.quaternion.multiply(q.setFromAxisAngle(b.up, yaw)); };
  let phase = 0, go = 0;
  const me = {
    id, root, bones, horn, /* in the space of the Head bone */ info: A, speed: 0, head: 0, look: 0, rough: 0, rest: 0, happy: 0, // rest: 1 = lying down; happy: the tail wags; head: 1 = grazing or drinking; look: turns the head, radians; rough: 0 calm to 1 furious
    update(t, dt) {
      const v = me.speed, run = soft(...(A.fast || [1.6, 3.4]), v), lie = me.rest * me.rest * (3 - 2 * me.rest); go += (Math.min(1, v / 0.5) - go) * Math.min(1, dt * 6);
      const swing = mix(A.reach * Math.min(1, 0.45 + v / 2.2), 0.62, run), hold = mix(0.64, 0.42, run); // hold: the part of a step when the hoof is on the ground
      phase += v * dt * hold / (2 * A.leg * Math.sin(swing));
      LEGS.forEach((n, i) => {
        const p = (phase + mix(i * 0.25, A.bird ? i * 0.25 : [0, 0.5, 0.1, 0.6][i], run)) % 1, down = p < hold, k = down ? p / hold : (p - hold) / (1 - hold), front = n[0] === 'F';
        const a = (down ? mix(-1, 1, k) : mix(1, -1, soft(0, 1, k))) * swing * go, lift = down ? 0 : Math.sin(Math.PI * k) * go * mix(0.75, 1.25, run); // + swings the leg backwards
        turn(n + '1', a - (A.bow || 0) * me.head - (front ? 0.30 : 0.42) * lift - (front ? 1.35 : 1.25) * lie); turn(n + '2', (front ? 0.95 : 0.85) * lift + (front ? -0.1 : 0.9) * lie); turn(n + '3', front ? 0.55 * lift - a * 0.35 * +down + 1.1 * lie : 0.35 * lift - a * 0.35 * +down);
      });
      const nod = Math.sin(phase * TAU * 2) * 0.045 * go, breath = Math.sin(t * 1.5), graze = me.head, dip = A.dip || [0.55, 0.35], bow = (A.bow || 0) * graze, angry = me.rough, shake = angry * Math.sin(t * 9) * 0.10 * (1 - go);
      turn('Body', Math.sin(phase * TAU) * 0.05 * run * go + bow); bones.Body.o.position.copy(bones.Body.at).addScaledVector(bones.Body.lift, (Math.abs(Math.sin(phase * TAU)) * mix(0.012, 0.07, run) * go + breath * 0.003) * Math.min(1, A.leg / 0.5) - A.leg * 0.86 * lie + 0.07 * Math.sin(bow));
      turn('Chest', -Math.sin(phase * TAU) * 0.04 * run * go); turn('Neck', 0.02 * breath + nod + dip[0] * graze + 0.32 * angry + 0.75 * lie, me.look * 0.45 + shake); turn('Head', nod * 0.6 + dip[1] * graze - 0.05 * angry - 0.45 * lie, me.look * 0.55 + shake);
      const flick = Math.max(0, Math.sin(t * 0.9) - 0.72) * 3.2; turn('Tail1', 0.06 * breath - 0.35 * run, Math.sin(t * 5.2) * 0.35 * flick + Math.sin(phase * TAU) * 0.10 * go + me.happy * 0.55 * Math.sin(t * 15)); turn('Tail2', -0.25 * run, Math.sin(t * 5.2 - 0.9) * 0.55 * flick);
    },
  };
  return me;
}
