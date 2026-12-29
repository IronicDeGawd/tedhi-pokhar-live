// The small temple with its bell, Raju's repair corner, and the things people hold while they work. Built by world/places.py.
import * as T from 'three';

export const MANDIR = { x: 11, z: -1 }, REPAIR = { x: -2.55, z: 10.9 }, WHEEL = { x: -1.72, z: 10.9 };
const BELL = [0, 2.05, 0.96]; // where the bell hangs, in the temple's own space
const turned = (at, yaw, x, z) => ({ x: at.x + x * Math.cos(yaw) + z * Math.sin(yaw), z: at.z - x * Math.sin(yaw) + z * Math.cos(yaw) }), WEST = -Math.PI / 2, EAST = Math.PI / 2;
// Solid parts for feet, each [x, z, radius] with the front at +z
export const placeBlocks = [
  ...[-0.68, 0, 0.68].flatMap(x => [-0.75, -0.05, 0.65].map(z => [x, z, 0.5])).concat([[-0.3, 1.25, 0.3], [0.3, 1.25, 0.3]]).map(([x, z, r]) => ({ ...turned(MANDIR, WEST, x, z), r })),
  ...[[-0.98, 0.85, 0.07], [0.98, 0.85, 0.07], [-0.98, -0.62, 0.07], [0.98, -0.62, 0.07], [0.66, -0.36, 0.34], [-0.66, -0.30, 0.3], [0.52, 0.38, 0.26], [-0.62, 0.30, 0.1]].map(([x, z, r]) => ({ ...turned(REPAIR, EAST, x, z), r })), { ...WHEEL, r: 0.2 },
];

export function createPlaces({ scene, props, floor, folk, sounds, you }) {
  const put = (name, { x, z }, yaw) => { const g = props.make(name, props.light(x, z).multiplyScalar(1.35)); /* a little more than the ground gets: pale walls throw light at each other */ g.position.set(x, floor(x, z) ?? 0.05, z); g.rotation.y = yaw; scene.add(g); return g; };
  const temple = put('mandir', MANDIR, WEST), hut = put('repair', REPAIR, EAST), bell = props.make('bell'), wheel = props.make('wheel'); bell.position.set(...BELL); temple.add(bell);
  wheel.position.set(WHEEL.x, (floor(WHEEL.x, WHEEL.z) ?? 0.05) + 0.34, WHEEL.z); wheel.rotation.order = 'YXZ'; wheel.rotation.y = EAST; scene.add(wheel);
  const [jug, glass, ledger] = ['jug', 'glass', 'ledger'].map(n => { const o = props.make(n); o.visible = false; scene.add(o); return o; }), tea = new T.Mesh(new T.CylinderGeometry(0.006, 0.004, 1, 7, 1, true).translate(0, -0.5, 0), new T.MeshStandardMaterial({ color: '#8a5528', roughness: 0.25 })); tea.visible = false; scene.add(tea);
  const file = props.make('ledger'); file.visible = false; scene.add(file); // a second book: Gupta ji may be counting while someone else signs
  const letter = new T.Mesh(new T.BoxGeometry(0.21, 0.27, 0.004), new T.MeshStandardMaterial({ color: '#e9e1cb', roughness: 0.95 })); letter.name = 'letter'; letter.castShadow = true; letter.visible = false; scene.add(letter);
  const hand = new T.Vector3(), other = new T.Vector3(); let swing = 0, t = 0, praying = false;
  const held = (o, bone, b, out, up) => { bone.getWorldPosition(o.position); o.position.x += Math.sin(b.yaw) * out; o.position.z += Math.cos(b.yaw) * out; o.position.y += up; o.rotation.set(0, b.yaw, 0); o.visible = true; };
  folk.tools = {
    page(b, A) { if (A.on < 0.6) return; held(file, A.b.lH, b, 0.08, 0.05); file.rotation.set(0.45, b.yaw, 0, 'YXZ'); },
    read(b, A) { if (A.on < 0.6) return; A.b.rH.getWorldPosition(hand); held(letter, A.b.lH, b, 0, 0); letter.position.lerp(hand, 0.5); letter.position.x += Math.sin(b.yaw) * 0.12; letter.position.z += Math.cos(b.yaw) * 0.12; letter.position.y += 0.05; letter.rotation.set(-0.65, b.yaw, 0, 'YXZ'); },
    clear() { letter.visible = file.visible = jug.visible = glass.visible = ledger.visible = tea.visible = false; },
    brew(b, A) { if (A.on < 0.6) return; held(jug, A.b.rH, b, 0.06, 0.03); held(glass, A.b.lH, b, 0.07, 0.03); hand.copy(jug.position); other.copy(glass.position); const long = hand.y - other.y; if (long > 0.16) { jug.rotation.z = 1.15; tea.visible = true; tea.position.copy(hand); tea.position.y -= 0.03; const d = other.clone().sub(tea.position); tea.quaternion.setFromUnitVectors(DOWN, d.clone().normalize()); tea.scale.set(1, d.length(), 1); } },
    count(b, A) { if (A.on < 0.6) return; held(ledger, A.b.lH, b, 0.10, 0.07); ledger.rotation.set(0.9, b.yaw, 0, 'YXZ'); },
  };
  return {
    temple, hut, bell, wheel, get swing() { return swing; }, ring() { swing = 1; t = 0; sounds.bell(1); }, /* you, pulling it: see interact.js */
    update(dt) {
      t += dt; const by = id => { const b = folk.all.get(id); return b?.arrived && b.out ? b : null; }, prays = !!['savitri', 'shivnath'].map(by).find(b => b && b.place === 'mandir' && b.doing === 'pray');
      if (prays && !praying) { swing = 1; sounds.bell(Math.max(0, 1 - Math.hypot(you.pos.x - MANDIR.x, you.pos.z - MANDIR.z) / 24) ** 1.5); } praying = prays; swing *= Math.exp(-dt * 0.45); bell.rotation.z = 0.42 * swing * Math.sin(t * 5.2); // whoever comes to pray rings it once
      if (by('raju')?.doing === 'mend') wheel.rotation.x += dt * (1.2 + 1.1 * Math.sin(t * 0.9));
    },
  };
}
const DOWN = new T.Vector3(0, -1, 0);
