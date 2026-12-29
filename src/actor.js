import * as T from 'three';
import { BODY, createManner } from './manner.js';

const q0 = new T.Quaternion(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), a = new T.Vector3(), b = new T.Vector3(), e = new T.Euler(), { clamp, smoothstep } = T.MathUtils;
const spin = (x, y, z) => q2.setFromEuler(e.set(x, y, z)).clone();

// Pose and movement for a one-piece character. All angles are in the person's own space: x = their left, y = up, z = forward.
export class Actor {
  constructor(root, opt = {}) {
    this.opt = opt;
    this.root = root; this.bones = {}; this.rq = new T.Quaternion(); this.rqi = new T.Quaternion();
    root.traverse(o => { if (o.isBone) this.bones[o.name.replace(/[^a-z0-9]/gi, '').toLowerCase()] = o; });
    const f = (...n) => { for (const k of n) if (this.bones[k]) return this.bones[k]; };
    this.b = {
      hips: f('hips', 'pelvis'), s0: f('spine02'), s1: f('spine01', 'spine1'), s2: f('spine'), neck: f('neck'), head: f('head'),
      lA: f('leftarm'), lF: f('leftforearm'), lH: f('lefthand'), rA: f('rightarm'), rF: f('rightforearm'), rH: f('righthand'),
      lU: f('leftupleg'), lL: f('leftleg'), lFt: f('leftfoot'), rU: f('rightupleg'), rL: f('rightleg'), rFt: f('rightfoot'),
    };
    this.look = new T.Vector2(); this.aimLook = new T.Vector2(); this.gait = 0; this.phase = 0; this.speed = 0; this.gesture = 0; this.gestureGoal = 0; this.hold = 0; this.holdGoal = 0; this.held = null; this.offer = 0; this.offerGoal = 0;
    this.pose(); this.rest = new Map(Object.values(this.b).filter(Boolean).map(o => [o, o.quaternion.clone()])); this.hipY = this.b.hips.position.clone();
    this.legLen = 0.80; this.hipUp = this.hipAxis(); this.hipH = root.worldToLocal(this.b.hips.getWorldPosition(new T.Vector3())).y;
    this.act = null; this.on = 0; this.with = undefined; // one of ACTS in acts.js, how far it is faded in, and what it needs to know
    this.load = null; this.loadOn = 0; this.loadGoal = 0; this.sip = 0; this.clock = 0; this.fist = 0; this.grasps = false; this.palm = null; /* fist: how far the right hand is closed. grasps: it holds something in this frame (items.js). palm: where a thing sits in that hand, and which way it points */ // one of LOADS in acts.js: something carried in the hands while walking, sitting or listening. sip: 1 while the glass is at the lips
    { const p = this.b.hips.parent, m = p.matrixWorld.clone().invert(), o = new T.Vector3().applyMatrix4(m); this.hipFwd = new T.Vector3(0, 0, 1).applyMatrix4(m).sub(o); this.hipSide = new T.Vector3(1, 0, 0).applyMatrix4(m).sub(o); this.root.getWorldQuaternion(this.rq); this.rqi.copy(this.rq).invert(); }
    this.level = new Map([this.b.lFt, this.b.rFt].map(f => [f, this.rqi.clone().multiply(f.getWorldQuaternion(new T.Quaternion()))])); this.ankle = root.worldToLocal(this.b.lFt.getWorldPosition(new T.Vector3())).y; this.top = root.worldToLocal(this.b.head.getWorldPosition(new T.Vector3())).y + 0.22;
    this.seat = null; this.lean = 0; this.sat = 0; this.bench = 0.45; // `seat`: height of the bench above the ground while sitting, null while standing; `lean`: how far the chest turns to a neighbour; `sat`: how far he has sat down, 0 to 1; `bench`: the seat he is on, or has just left
    this.size = this.top / 1.72; this.girth = BODY[opt.id]?.girth || 0; this.chest = new T.Vector3(); this.hears = false; this.manner = createManner(opt.id, root); // everything that is this person's own: see manner.js. `hears`: someone nearby is speaking to them
    this.feet = [this.b.lFt, this.b.rFt].map(f => root.worldToLocal(f.getWorldPosition(new T.Vector3())));
  }
  sit(height, now = false) { this.seat = this.bench = height; if (now) this.sat = 1; }
  stand(now = false) { this.seat = null; if (now) this.sat = 0; }
  carry(load, now = false) { if (load) this.load = load; this.loadGoal = load ? 1 : 0; if (now) { this.loadOn = this.loadGoal; if (!load) this.load = null; } }
  middle() { const inv = this.rootInv ||= new T.Matrix4(); inv.copy(this.root.matrixWorld).invert(); this.b.lA.getWorldPosition(a); this.b.rA.getWorldPosition(b); this.chest.copy(a.add(b).multiplyScalar(0.5)).applyMatrix4(inv); } // the point between the shoulders, which every gesture is measured from
  hipAxis() { // which way is "up" for the hip bone's parent, in its own units
    const p = this.b.hips.parent; p.updateWorldMatrix(true, false); const m = p.matrixWorld.clone().invert(), o = new T.Vector3().applyMatrix4(m); this.root.getWorldQuaternion(this.rq); return new T.Vector3(0, 1, 0).applyMatrix4(m).sub(o); }
  turn(bone, x, y, z) { // rotate a bone about the person's own axes
    const w = spin(x, y, z); w.premultiply(this.rq).multiply(this.rqi); const p = bone.parent.getWorldQuaternion(q1); q0.copy(p).invert().multiply(w).multiply(p); bone.quaternion.premultiply(q0); bone.updateWorldMatrix(false, true); }
  aim(bone, child, x, y, z) { bone.updateWorldMatrix(true, true); bone.getWorldPosition(a); child.getWorldPosition(b); b.sub(a).normalize(); const w = new T.Quaternion().setFromUnitVectors(b, new T.Vector3(x, y, z).normalize().applyQuaternion(this.rq)); const p = bone.parent.getWorldQuaternion(q1); q0.copy(p).invert().multiply(w).multiply(p); bone.quaternion.premultiply(q0); bone.updateWorldMatrix(false, true); }
  // Place a hand at a point (person space, metres from the root) with the elbow falling naturally.
  reach(A, F, H, target, pole, k) {
    const inv = this.root.matrixWorld.clone().invert(), S = A.getWorldPosition(new T.Vector3()).applyMatrix4(inv), E = F.getWorldPosition(new T.Vector3()).applyMatrix4(inv), W = H.getWorldPosition(new T.Vector3()).applyMatrix4(inv);
    const l1 = S.distanceTo(E), l2 = E.distanceTo(W), to = W.clone().lerp(target, k), d = to.clone().sub(S), L = Math.min(d.length(), (l1 + l2) * 0.995); d.normalize(); const c = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), h = l1 * Math.sqrt(Math.max(0, 1 - c * c)), pd = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
    const own = E.clone().sub(S); own.addScaledVector(d, -own.dot(d)); if (own.lengthSq() > 1e-6) pd.lerp(own.normalize(), 1 - k).normalize(); const elbow = S.clone().addScaledVector(d, c * l1).addScaledVector(pd, h), hand = S.clone().addScaledVector(d, L);
    this.aim(A, F, ...elbow.clone().sub(S).toArray()); this.aim(F, H, ...hand.clone().sub(elbow).toArray());
  }
  // Roll the forearm, then the wrist, until what the hand is holding points along `dir` (person space).
  orient(F, H, localAxis, dir, k) {
    const want = dir.clone().normalize().applyQuaternion(this.rq), ax = H.getWorldPosition(new T.Vector3()).sub(F.getWorldPosition(new T.Vector3())).normalize(), cur = () => localAxis.clone().applyQuaternion(H.getWorldQuaternion(new T.Quaternion())).normalize(), flat = v => v.clone().addScaledVector(ax, -v.dot(ax)).normalize();
    const a0 = flat(cur()), b0 = flat(want), ang = Math.atan2(new T.Vector3().crossVectors(a0, b0).dot(ax), a0.dot(b0)) * k, roll = (bone, amt) => { const w = new T.Quaternion().setFromAxisAngle(ax, amt), p = bone.parent.getWorldQuaternion(new T.Quaternion()); bone.quaternion.premultiply(p.clone().invert().multiply(w).multiply(p)); bone.updateWorldMatrix(false, true); }; roll(F, ang * 0.6); roll(H, ang * 0.4);
    const c1 = cur(), q = new T.Quaternion().setFromUnitVectors(c1, want), full = 2 * Math.acos(Math.min(1, Math.abs(q.w))), lim = Math.min(1, 0.65 / Math.max(full, 1e-3)) * k; q.slerp(new T.Quaternion(), 1 - lim); const p = H.parent.getWorldQuaternion(new T.Quaternion()); H.quaternion.premultiply(p.clone().invert().multiply(q).multiply(p)); H.updateWorldMatrix(false, true);
  }
  flat(foot, k) { const p = foot.parent.getWorldQuaternion(new T.Quaternion()).invert(); foot.quaternion.slerp(p.multiply(this.rq).multiply(this.level.get(foot)), k); foot.updateWorldMatrix(false, true); } // sole level with the ground, whatever the leg does
  pose() { // from the modelling pose to standing at ease
    const B = this.b; this.root.updateWorldMatrix(true, true); this.root.getWorldQuaternion(this.rq); this.rqi.copy(this.rq).invert();
    this.aim(B.lA, B.lF, 0.20, -1, -0.04); this.aim(B.rA, B.rF, -0.17, -1, 0.02); this.aim(B.lF, B.lH, 0.10, -1, 0.20); this.aim(B.rF, B.rH, -0.05, -1, 0.26);
    const [pf, ph] = this.opt.palm || [0.55, 0.5]; for (const [bone, r] of [[B.lF, -pf], [B.lH, -ph], [B.rF, pf], [B.rH, ph]]) this.turn(bone, 0, r, 0); // palms towards the thighs
    this.turn(B.head, 0.02, 0.08, -0.03);
  }
  update(t, dt = 0) {
    this.clock = t; const B = this.b; for (const [o, r] of this.rest) o.quaternion.copy(r); B.hips.position.copy(this.hipY);
    this.look.lerp(this.aimLook, 0.06); this.gait += ((this.speed > 0.05 ? 1 : 0) - this.gait) * Math.min(1, dt * 7); this.gesture += (this.gestureGoal - this.gesture) * Math.min(1, dt * 4);
    const M = this.manner, W = M.me.walk, S = M.me.stand, fast = smoothstep(this.speed, 1.7, 2.6), care = M.careful, step = W.step * clamp(0.6 + 0.4 * this.speed, 0.7, 1) * (1 + 0.24 * fast) * (1 - 0.18 * care), reachL = 0.43 * step; M.think(this, dt); // short steps when slow, long ones when running
    this.phase += dt * this.speed * Math.PI / (2 * this.legLen * Math.sin(reachL)); const g = this.gait, i = 1 - g, ph = this.phase, sn = Math.sin(ph), br = Math.sin(t * 1.5), sway = Math.sin(t * 0.55), drift = Math.sin(t * 0.31 + 1); // the feet keep up with the ground whatever the stride
    this.sat += Math.sign((this.seat !== null ? 1 : 0) - this.sat) * Math.min(dt * 1.7, Math.abs((this.seat !== null ? 1 : 0) - this.sat)); const down = this.sat * this.sat * (3 - 2 * this.sat) * (1 - g), up = i * (1 - down) * (1 - (this.act ? this.on : 0));
    this.root.updateWorldMatrix(true, true); this.root.getWorldQuaternion(this.rq); this.rqi.copy(this.rq).invert();
    if (g > 0.01) {
      const even = p => Math.asin(0.95 * Math.sin(p)) / Math.asin(0.95), leg = (U, L, F, p, side) => { const s = Math.sin(p), th = -(reachL * even(p) + 0.05), /* even: the leg goes back at one speed, like the ground under it */ kn =0.10 + (0.88 + 0.35 * fast) * step * Math.pow(Math.max(0, Math.cos(p - 0.25)), 1.6) + 0.10 * Math.max(0, s); const ft = -(th + kn) * 0.82 + 0.34 * Math.pow(Math.max(0, -Math.sin(p - 0.55)), 3); if (W.toe) this.turn(U, 0, W.toe * side * g, 0); this.turn(U, th * g, 0, 0); this.turn(L, kn * g, 0, 0); this.turn(F, ft * g, 0, 0); return th; };
      const dropL = 1 - Math.cos(reachL * even(ph)); B.hips.position.addScaledVector(this.hipUp, -g * (this.legLen * dropL * 0.92 + 0.004 + 0.02 * care + 0.012 * (W.bob - 1) * Math.abs(sn))); this.turn(B.hips, 0.03 * g, 0.07 * sn * W.twist * g, 0.025 * Math.cos(ph) * W.roll * g);
      leg(B.lU, B.lL, B.lFt, ph, 1); leg(B.rU, B.rL, B.rFt, ph + Math.PI, -1);
    }
    if (down > 0.002) { // seated: hips on the bench, thighs level, feet on the ground, hands on the thighs
      B.hips.position.addScaledVector(this.hipUp, -(this.hipH - this.bench - 0.10) * down); this.turn(B.hips, -0.06 * down + 0.5 * Math.sin(Math.PI * down), 0, 0); // the chest goes forward on the way down and up, as it must
      for (const [U, L, F, s] of [[B.lU, B.lL, B.lFt, 1], [B.rU, B.rL, B.rFt, -1]]) { this.turn(U, -1.42 * down - 0.5 * Math.sin(Math.PI * down), 0, 0); this.turn(U, 0, 0.12 * s * down, 0); this.turn(L, (1.44 + 0.06 * s) * down, 0, 0); this.turn(F, (0.04 - 0.06 * s) * down, 0, 0); }
      this.turn(B.s1, 0.10 * down, this.lean * 0.5 * down, 0); this.turn(B.s2, 0.04 * down, this.lean * 0.5 * down, 0);
    }
    if (up > 0.01) { // standing: the weight is on one leg, the other knee gives, and both feet stay where they are
      const w = M.lean * S.shift, side = w > 0 ? 1 : -1, k = Math.min(1, Math.abs(w) / 0.02); B.hips.position.addScaledVector(this.hipUp, -(0.010 + 0.10 * Math.abs(w)) * up).addScaledVector(this.hipSide, w * up); this.turn(B.hips, 0, 0, (-1.1 * w + 0.008 * sway) * up);
      for (const [n, [U, L, F, s]] of [[B.lU, B.lL, B.lFt, 1], [B.rU, B.rL, B.rFt, -1]].entries()) { const at = this.feet[n], idle = s === side ? 0 : k; this.reach(U, L, F, new T.Vector3(at.x + 0.022 * s * idle, at.y, at.z + 0.045 * idle), new T.Vector3((0.10 + 0.25 * idle) * s, 0, 1), up); this.flat(F, up); }
    }
    const lean = W.lean * g + S.chest * i * (1 - 0.5 * down) + 0.10 * fast; this.turn(B.s1, -0.012 * br + 0.03 * g + lean * 0.6, 0.012 * drift * i - 0.09 * sn * W.twist * g, 0.010 * sway * i + 1.3 * M.lean * S.shift * up); this.turn(B.s2, -0.010 * br + lean * 0.4, 0.010 * drift * i - 0.05 * sn * W.twist * g, -0.006 * sway * i);
    const swing = 0.40 * W.arms * (1 + 0.35 * fast), out = W.out * g + S.out * i + 0.03 * care; this.turn(B.lA, 0.012 * br * i + swing * sn * g, 0, 0.012 * br + out); this.turn(B.rA, 0.010 * br * i - swing * sn * g, 0, -0.012 * br - out);
    const bent = 0.20 + W.bend + 0.75 * fast; this.turn(B.lF, -(bent + 0.16 * W.arms * -sn) * g, 0, 0); this.turn(B.rF, -(bent + 0.16 * W.arms * sn) * g, 0, 0);
    if (down > 0.002) for (const [U, F, H, s] of [[B.lA, B.lF, B.lH, 1], [B.rA, B.rF, B.rH, -1]]) this.reach(U, F, H, new T.Vector3((0.15 + 0.3 * this.girth) * s, this.bench + 0.155, 0.27), new T.Vector3(0.7 * s, -0.5, -0.7), down);
    this.middle(); M.arms(this);
    if (this.load) { this.loadOn += Math.sign(this.loadGoal - this.loadOn) * Math.min(dt * 3.5, Math.abs(this.loadGoal - this.loadOn)); if (this.loadOn > 0.002) this.load(this, t, this.loadOn * this.loadOn * (3 - 2 * this.loadOn)); else if (!this.loadGoal) this.load = null; }
    this.hold += (this.holdGoal - this.hold) * Math.min(1, dt * 5);
    if (this.held && this.hold > 0.002) { const k = this.hold * this.hold * (3 - 2 * this.hold); this.offer += (this.offerGoal - this.offer) * Math.min(1, dt * 4); const o = this.offer; // offer: hold the mic out to somebody else
      this.reach(B.rA, B.rF, B.rH, new T.Vector3(-0.105 + 0.07 * o + 0.004 * sway, 1.275 + 0.055 * o + 0.006 * br, 0.215 + 0.25 * o), new T.Vector3(-0.55, -1, -0.25), k); this.orient(B.rF, B.rH, this.held.axis, new T.Vector3(0.42 - 0.34 * o, 1, -0.16 + 0.85 * o), k); }
    if (this.gesture > 0.01 && this.held) { const k = this.gesture; this.turn(B.lA, (-0.35 + 0.07 * Math.sin(t * 2.3)) * k, 0, 0.10 * k); this.turn(B.lF, (-1.0 + 0.20 * Math.sin(t * 3.1)) * k, -0.30 * k, 0); this.turn(B.lH, 0, 0, 0.14 * Math.sin(t * 2.7) * k); }
    // DISABLED (2026-12-29): the one gesture everybody shared, the right forearm going up and down on one clock. Two people talking were always in step. See manner.js.
    // else if (this.gesture > 0.01) { const k = this.gesture; this.turn(B.rA, -0.42 * k + 0.05 * Math.sin(t * 2.3) * k, 0, -0.06 * k); this.turn(B.rF, (-1.05 + 0.16 * Math.sin(t * 3.1)) * k, 0.25 * k, 0); this.turn(B.rH, 0, 0, 0.10 * Math.sin(t * 2.7) * k); }
    if (this.act && this.on > 0.002) this.act(this, t, this.on * this.on * (3 - 2 * this.on), this.with);
    const lx = clamp(this.look.x + M.glance * i, -1.1, 1.1), ly = this.look.y + 0.9 * care, chin = (S.chin - S.chest * 0.6) * i - (W.lean * 0.7 + 0.08 * fast) * g; // the eyes stay level however the chest leans
    this.turn(B.neck, ly * 0.12 + chin * 0.4, lx * 0.22 + 0.06 * sn * g, 0); this.turn(B.head, ly * 0.20 + 0.010 * sway + chin * 0.6, lx * 0.34 + 0.02 * drift * i + 0.05 * sn * g, -lx * 0.05 + 0.008 * sway);
  }
}
