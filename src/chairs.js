// Gupta ji's 200 wedding chairs: 20 stacks of 10 in red and blue. Where they stand is the visible result of the Episode 1 choice.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tex } from './world.js';
import { O } from './layout.js';

const COT = O(-9.8, -4.6), RED =new T.Color('#b3261e'), BLUE = new T.Color('#1d4c9c'), M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(1, 1, 1), UP = new T.Vector3(0, 1, 0);

// Every free spot on a grid whose ground height is in [lo, hi] metres, in reading order.
function spots(floor, x0, x1, z0, z1, step, lo, hi) { const out = []; for (let z = z0; z <= z1 + 1e-6; z += step) for (let x = x0; x <= x1 + 1e-6; x += step) { const h = floor(x, z); if (h !== null && h >= lo && h <= hi) out.push([x, h, z]); } return out; }

export async function createChairs(scene, floor) {
  const nodes = {}; (await new GLTFLoader().loadAsync('models/props.glb')).scene.traverse(o => { if (o.isMesh) nodes[o.name] = o.geometry; }); // built by world/props.py
  const ONE = mergeGeometries([nodes.legs, nodes.shell]), STACK = mergeGeometries([nodes.legs, ...Array.from({ length: 10 }, (_, i) => nodes.shell.clone().translate(0, i * 0.075, i * -0.012))]); // inside a stack only the lowest legs show
  const mat = new T.MeshStandardMaterial({ roughness: 0.42, metalness: 0, side: T.DoubleSide }), mesh = (g, n) => { const m = new T.InstancedMesh(g, mat, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; };
  const stacks = mesh(STACK, 20), singles = mesh(ONE, 80), blocks = [];
  const wood = tex('wood'), weave = tex('weave'); wood.repeat.setScalar(0.9); wood.rotation = Math.PI / 2; weave.repeat.set(5, 2.6); // the same looks as the charpais baked into the village
  const cot = new T.Group(); cot.add(new T.Mesh(nodes.cot, new T.MeshStandardMaterial({ map: wood, color: new T.Color(0.20, 0.15, 0.10), roughness: 0.78 })), new T.Mesh(nodes.weave, new T.MeshStandardMaterial({ map: weave, color: new T.Color(0.46, 0.37, 0.24), roughness: 0.9, alphaTest: 0.5, side: T.DoubleSide })));
  for (const m of cot.children) m.castShadow = m.receiveShadow = true; scene.add(cot);
  const put = (m, i, [x, y, z], yaw) => { m.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, yaw), S)); m.setColorAt(i, (i + Math.floor(i / 5)) % 2 ? BLUE : RED); blocks.push({ x, z, r: m === stacks ? 0.36 : 0.27 }); };
  const office = (x0, x1, z0, z1, ...rest) => spots(floor, O.x(x0), O.x(x1), O.z(z0), O.z(z1), ...rest); // measured round the old crossing: see src/layout.js
  const verandah = () => [...office(-10.7, -8.6, -6.0, -4.4, 0.5, 0.45, 0.65), ...office(-8.1, -5.0, -6.0, -4.4, 0.5, 0.45, 0.65)]; // west end first, then along the front of the office
  const LAYOUTS = {
    blocked: () => verandah().slice(0, 20).forEach((p, i) => put(stacks, i, p, 0.1 * Math.sin(i * 2.3))),
    slept: () => { // the same stacks, with a charpai squeezed in: west end, on the open floor in front of the office desk
      const [x, z] = COT; cot.visible = true; cot.position.set(x, floor(x, z) ?? 0.5, z); for (const dx of [-0.5, 0.5]) blocks.push({ x: x + dx, z, r: 0.6 });
      verandah().filter(p => Math.abs(p[0] - x) > 1.25 || Math.abs(p[2] - z) > 0.8).slice(0, 20).forEach((p, i) => put(stacks, i, p, 0.1 * Math.sin(i * 2.3)));
    },
    returned: () => { // back at Gupta Tent House: on the ground outside the shop front, nearest the opening first
      const near = p => Math.hypot(p[0] - 5.5, p[2] - 4.5);
      [...spots(floor, 3.4, 6.4, 2.9, 3.5, 0.55, -0.2, 0.2), ...spots(floor, 3.4, 4.5, 4.1, 7.9, 0.55, -0.2, 0.2)].sort((a, b) => near(a) - near(b)).slice(0, 20).forEach((p, i) => put(stacks, i, p, Math.PI + 0.1 * Math.sin(i * 1.7)));
    },
    meeting: () => { // rows facing the peepal platform, with the stacks nobody needed left at the side
      office(-0.5, 2.5, -7.0, -2.2, 0.6, -0.2, 0.2).filter(p => Math.round((p[2] - O.z(-7.0)) / 0.6) % 3 !== 2) // every third row left empty as an aisle
.slice(0, 80).forEach((p, i) => put(singles, i, p, Math.PI + 0.12 * Math.sin(i * 3.1)));
      office(-1.9, -1.3, -6.0, -4.2, 0.6, -0.2, 0.2).slice(0, 4).forEach((p, i) => put(stacks, i, p, 0.3 * i));
    },
  };
  return {
    blocks,
    one(i) { const own = mat.clone(); own.color.copy(i % 2 ? BLUE : RED); const m = new T.Mesh(ONE, own); m.castShadow = m.receiveShadow = true; return m; }, // a single chair for traces.js
    set(name) {
      blocks.length = 0; cot.visible = false; for (const m of [stacks, singles]) for (let i = 0; i < m.count; i++) m.setMatrixAt(i, M.makeScale(0, 0, 0)); // hide everything, then lay out
      (LAYOUTS[name] || LAYOUTS.blocked)(); for (const m of [stacks, singles]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
      return blocks.length;
    },
  };
}
