// Gupta ji's 200 wedding chairs: 20 stacks of 10 in red and blue. Where they stand is the visible result of the Episode 1 choice.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const box = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y, z);
const legs = [-1, 1].flatMap(a => [-1, 1].map(b => box(0.035, 0.43, 0.035, a * 0.19, 0.215, b * 0.19)));
const shell = (y, z) => [box(0.44, 0.035, 0.44, 0, 0.43 + y, z), box(0.44, 0.40, 0.035, 0, 0.66 + y, -0.21 + z), box(0.035, 0.035, 0.40, -0.22, 0.60 + y, z), box(0.035, 0.035, 0.40, 0.22, 0.60 + y, z)]; // seat, back, two arms
const ONE = mergeGeometries([...legs, ...shell(0, 0)]), STACK = mergeGeometries([...legs, ...Array.from({ length: 10 }, (_, i) => shell(i * 0.062, i * 0.012)).flat()]);
const RED = new T.Color('#b3261e'), BLUE = new T.Color('#1d4c9c'), M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(1, 1, 1), UP = new T.Vector3(0, 1, 0);

// Every free spot on a grid whose ground height is in [lo, hi] metres, in reading order.
function spots(floor, x0, x1, z0, z1, step, lo, hi) { const out = []; for (let z = z0; z <= z1 + 1e-6; z += step) for (let x = x0; x <= x1 + 1e-6; x += step) { const h = floor(x, z); if (h !== null && h >= lo && h <= hi) out.push([x, h, z]); } return out; }

export function createChairs(scene, floor) {
  const mat = new T.MeshStandardMaterial({ roughness: 0.42, metalness: 0 }), mesh = (g, n) => { const m = new T.InstancedMesh(g, mat, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; };
  const stacks = mesh(STACK, 20), singles = mesh(ONE, 80), blocks = [];
  const cot = new T.Mesh(mergeGeometries([box(1.9, 0.07, 0.9, 0, 0.46, 0), ...[-1, 1].flatMap(a => [-1, 1].map(b => box(0.07, 0.5, 0.07, a * 0.9, 0.25, b * 0.4)))]), new T.MeshStandardMaterial({ color: '#8a6a45', roughness: 0.9 })); cot.castShadow = cot.receiveShadow = true; scene.add(cot);
  const put = (m, i, [x, y, z], yaw) => { m.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, yaw), S)); m.setColorAt(i, (i + Math.floor(i / 5)) % 2 ? BLUE : RED); blocks.push({ x, z, r: m === stacks ? 0.36 : 0.27 }); };
  const verandah = () => [...spots(floor, -10.7, -8.6, -6.0, -4.4, 0.5, 0.45, 0.65), ...spots(floor, -8.1, -5.0, -6.0, -4.4, 0.5, 0.45, 0.65)]; // west end first, then along the front of the office
  const LAYOUTS = {
    blocked: () => verandah().slice(0, 20).forEach((p, i) => put(stacks, i, p, 0.1 * Math.sin(i * 2.3))),
    slept: () => { // the same stacks, with a charpai squeezed in where three of them stood
      const all = verandah(), c = all[Math.min(4, all.length - 1)]; cot.visible = true; cot.position.set(c[0] + 0.5, c[1], c[2]); blocks.push({ x: c[0] + 0.5, z: c[2], r: 0.8 });
      all.filter(p => Math.abs(p[0] - c[0] - 0.5) > 1.25 || Math.abs(p[2] - c[2]) > 0.75).slice(0, 20).forEach((p, i) => put(stacks, i, p, 0.1 * Math.sin(i * 2.3)));
    },
    returned: () => { // back at Gupta Tent House: on the ground outside the shop front, nearest the opening first
      const near = p => Math.hypot(p[0] - 5.5, p[2] - 4.5);
      [...spots(floor, 3.4, 6.4, 2.9, 3.5, 0.55, -0.2, 0.2), ...spots(floor, 3.4, 4.5, 4.1, 7.9, 0.55, -0.2, 0.2)].sort((a, b) => near(a) - near(b)).slice(0, 20).forEach((p, i) => put(stacks, i, p, Math.PI + 0.1 * Math.sin(i * 1.7)));
    },
    meeting: () => { // rows facing the peepal platform, with the stacks nobody needed left at the side
      spots(floor, -0.5, 2.5, -7.0, -2.2, 0.6, -0.2, 0.2).filter(p => Math.round((p[2] + 7.0) / 0.6) % 3 !== 2) // every third row left empty as an aisle
.slice(0, 80).forEach((p, i) => put(singles, i, p, Math.PI + 0.12 * Math.sin(i * 3.1)));
      spots(floor, -1.9, -1.3, -6.0, -4.2, 0.6, -0.2, 0.2).slice(0, 4).forEach((p, i) => put(stacks, i, p, 0.3 * i));
    },
  };
  return {
    blocks,
    set(name) {
      blocks.length = 0; cot.visible = false; for (const m of [stacks, singles]) for (let i = 0; i < m.count; i++) m.setMatrixAt(i, M.makeScale(0, 0, 0)); // hide everything, then lay out
      (LAYOUTS[name] || LAYOUTS.blocked)(); for (const m of [stacks, singles]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
      return blocks.length;
    },
  };
}
