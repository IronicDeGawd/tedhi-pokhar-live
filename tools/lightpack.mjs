// node tools/lightpack.mjs in.glb out.glb  -> stores the baked light of every vertex (_LIGHT, three numbers from 0 to 1) as 16-bit numbers instead of 32-bit ones.
// The village has 890,000 lit vertices, so this is a third of the file after packing. Run it on the big model before `gltf-transform optimize` (README, "Rebuilding the village").
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const [, , from, to] = process.argv; if (!from || !to) { console.error('usage: node tools/lightpack.mjs in.glb out.glb'); process.exit(1); }
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(from), done = new Set(); let count = 0, worst = 0;
for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
  const a = prim.getAttribute('_LIGHT'); if (!a || done.has(a)) continue; done.add(a); const r = a.getArray(); if (!(r instanceof Float32Array)) continue; // packed already
  const q = new Uint16Array(r.length); for (let i = 0; i < r.length; i++) { const v = Math.min(1, Math.max(0, r[i])); worst = Math.max(worst, Math.abs(v - r[i])); q[i] = Math.round(v * 65535); }
  a.setArray(q).setNormalized(true); count += a.getCount();
}
if (worst > 0.002) { console.error(`light outside 0 to 1 by ${worst.toFixed(3)}: it would be cut off, nothing written`); process.exit(1); }
await io.write(to, doc); console.log(`${count} lit vertices packed`);
