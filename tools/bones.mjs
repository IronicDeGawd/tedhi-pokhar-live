// The real skeletons without a browser: reads the bones out of public/models/<id>.glb, so tests can pose people exactly as the game does.
import { readFileSync } from 'node:fs'; import * as T from 'three'; import { Actor } from '../src/actor.js';

export function skeleton(file) {
  const buf = readFileSync(`public/models/${file}.glb`), J = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8')), joints = new Set((J.skins || []).flatMap(s => s.joints));
  const make = i => { const n = J.nodes[i], o = joints.has(i) ? new T.Bone() : new T.Object3D(); o.name = n.name || ''; if (n.matrix) { o.matrix.fromArray(n.matrix); o.matrix.decompose(o.position, o.quaternion, o.scale); } if (n.translation) o.position.fromArray(n.translation); if (n.rotation) o.quaternion.fromArray(n.rotation); if (n.scale) o.scale.fromArray(n.scale); for (const c of n.children || []) o.add(make(c)); return o; };
  const root = new T.Group(); for (const i of J.scenes[J.scene || 0].nodes) root.add(make(i)); root.updateMatrixWorld(true); return root;
}
// A person as the villagers' code expects one, with a face that only remembers
export function person(id, file = id) {
  const root = skeleton(file), actor = new Actor(root, { id }), face = {}; return { id, root, actor, face, update(t, dt) { actor.update(t, dt); root.updateMatrixWorld(true); } };
}
const v = new T.Vector3();
export const where = (p, bone) => p.root.worldToLocal(p.actor.b[bone].getWorldPosition(v.clone())); // in the person's own space, metres from their feet
export const inWorld = (p, bone) => p.actor.b[bone].getWorldPosition(new T.Vector3());
