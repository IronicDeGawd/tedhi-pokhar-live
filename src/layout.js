// Where each part of the village stands. The village was first built round one crossing; its three parts kept their own arrangement
// and moved apart (world/layout.py holds the same table for Blender). Positions all over the game are still written the way they were
// measured, round that crossing, and are moved here to where their part of the village went.
// x is east, z is south. BAZAAR: the chowk with the tea stall, the tent house and the temple. OFFICE: the panchayat office, its ground,
// the peepal and the handpump, north of the road. HOME: the pradhan's house, Mallika's shed and the street in front, in the mohalla.
export const CHUNK = { bazaar: [0, 0], office: [0, -62], home: [-34, 36] };
export const POND = [-66, 28], ROAD = -47;
const mover = ([dx, dz]) => { const f = (x, z) => [x + dx, z + dz]; f.x = x => x + dx; f.z = z => z + dz; f.at = ({ x, z, ...rest }) => ({ x: x + dx, z: z + dz, ...rest }); f.v = v => { v.x += dx; v.z += dz; return v; }; f.d = [dx, dz]; return f; };
export const B = mover(CHUNK.bazaar), O = mover(CHUNK.office), H = mover(CHUNK.home); // O(x, z) -> [x, z]; O.x, O.z one number; O.at an { x, z } object; O.v a Vector3 in place
// Moves named lists of spots: each spot is [x, z] or [x, z, look at x, look at z].
export function settle(places, where) { for (const [chunk, names] of Object.entries(where)) { const [dx, dz] = CHUNK[chunk]; for (const n of names) places[n] = places[n].map(s => s.map((v, i) => v + (i % 2 ? dz : dx))); } return places; }
