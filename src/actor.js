import * as T from 'three';

const q0 = new T.Quaternion(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), a = new T.Vector3(), b = new T.Vector3(), e = new T.Euler();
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
    { const p = this.b.hips.parent, m = p.matrixWorld.clone().invert(), o = new T.Vector3().applyMatrix4(m); this.hipFwd = new T.Vector3(0, 0, 1).applyMatrix4(m).sub(o); this.root.getWorldQuaternion(this.rq); this.rqi.copy(this.rq).invert(); }
    this.level = new Map([this.b.lFt, this.b.rFt].map(f => [f, this.rqi.clone().multiply(f.getWorldQuaternion(new T.Quaternion()))])); this.ankle = root.worldToLocal(this.b.lFt.getWorldPosition(new T.Vector3())).y; this.top = root.worldToLocal(this.b.head.getWorldPosition(new T.Vector3())).y + 0.22;
    this.seat = null; this.lean = 0; // `seat`: height of the bench above the ground while sitting; `lean`: how far the chest turns to a neighbour
  }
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
    const B = this.b; for (const [o, r] of this.rest) o.quaternion.copy(r); B.hips.position.copy(this.hipY);
    this.look.lerp(this.aimLook, 0.06); this.gait += ((this.speed > 0.05 ? 1 : 0) - this.gait) * Math.min(1, dt * 7); this.gesture += (this.gestureGoal - this.gesture) * Math.min(1, dt * 4);
    this.phase += dt * this.speed * 4.75; const g = this.gait, i = 1 - g, ph = this.phase, sn = Math.sin(ph), br = Math.sin(t * 1.5), sway = Math.sin(t * 0.55), drift = Math.sin(t * 0.31 + 1);
    this.root.updateWorldMatrix(true, true); this.root.getWorldQuaternion(this.rq); this.rqi.copy(this.rq).invert();
    if (g > 0.01) {
      const leg = (U, L, F, p) => { const s = Math.sin(p), c = Math.cos(p), th = -(0.43 * s + 0.05), kn = 0.10 + 0.88 * Math.pow(Math.max(0, Math.cos(p - 0.25)), 1.6) + 0.10 * Math.max(0, s); const ft = -(th + kn) * 0.82 + 0.34 * Math.pow(Math.max(0, -Math.sin(p - 0.55)), 3); this.turn(U, th * g, 0, 0); this.turn(L, kn * g, 0, 0); this.turn(F, ft * g, 0, 0); return th; };
      const dropL = 1 - Math.cos(0.43 * sn); B.hips.position.addScaledVector(this.hipUp, -g * (this.legLen * dropL * 0.92 + 0.004)); this.turn(B.hips, 0.03 * g, 0.07 * sn * g, 0.025 * Math.cos(ph) * g);
      leg(B.lU, B.lL, B.lFt, ph); leg(B.rU, B.rL, B.rFt, ph + Math.PI);
    } else if (this.seat !== null) { // seated: hips on the bench, thighs level, feet on the ground, hands on the thighs
      B.hips.position.addScaledVector(this.hipUp, -(this.hipH - this.seat - 0.10)); this.turn(B.hips, -0.06, 0, 0);
      for (const [U, L, F, s] of [[B.lU, B.lL, B.lFt, 1], [B.rU, B.rL, B.rFt, -1]]) { this.turn(U, -1.42, 0, 0); this.turn(U, 0, 0.12 * s, 0); this.turn(L, 1.44 + 0.06 * s, 0, 0); this.turn(F, 0.04 - 0.06 * s, 0, 0); }
      this.turn(B.s1, 0.10, this.lean * 0.5, 0); this.turn(B.s2, 0.04, this.lean * 0.5, 0);
    } else { this.turn(B.hips, 0, 0, 0.012 * sway); this.turn(B.lU, 0, 0, -0.012 * sway); this.turn(B.rU, 0, 0, -0.012 * sway); }
    this.turn(B.s1, -0.012 * br + 0.03 * g, 0.012 * drift * i - 0.09 * sn * g, 0.010 * sway * i); this.turn(B.s2, -0.010 * br, 0.010 * drift * i - 0.05 * sn * g, -0.006 * sway * i);
    this.turn(B.lA, 0.012 * br * i + 0.40 * sn * g, 0, 0.012 * br); this.turn(B.rA, 0.010 * br * i - 0.40 * sn * g, 0, -0.012 * br);
    this.turn(B.lF, -(0.20 + 0.16 * -sn) * g, 0, 0); this.turn(B.rF, -(0.20 + 0.16 * sn) * g, 0, 0);
    if (this.seat !== null) for (const [U, F, H, s, k] of [[B.lA, B.lF, B.lH, 1, 1], [B.rA, B.rF, B.rH, -1, 1 - this.gesture]]) this.reach(U, F, H, new T.Vector3(0.15 * s, this.seat + 0.155, 0.27), new T.Vector3(0.7 * s, -0.5, -0.7), k);
    this.hold += (this.holdGoal - this.hold) * Math.min(1, dt * 5);
    if (this.held && this.hold > 0.002) { const k = this.hold * this.hold * (3 - 2 * this.hold); this.offer += (this.offerGoal - this.offer) * Math.min(1, dt * 4); const o = this.offer; // offer: hold the mic out to somebody else
      this.reach(B.rA, B.rF, B.rH, new T.Vector3(-0.105 + 0.07 * o + 0.004 * sway, 1.275 + 0.055 * o + 0.006 * br, 0.215 + 0.25 * o), new T.Vector3(-0.55, -1, -0.25), k); this.orient(B.rF, B.rH, this.held.axis, new T.Vector3(0.42 - 0.34 * o, 1, -0.16 + 0.85 * o), k); }
    if (this.gesture > 0.01 && this.held) { const k = this.gesture; this.turn(B.lA, (-0.35 + 0.07 * Math.sin(t * 2.3)) * k, 0, 0.10 * k); this.turn(B.lF, (-1.0 + 0.20 * Math.sin(t * 3.1)) * k, -0.30 * k, 0); this.turn(B.lH, 0, 0, 0.14 * Math.sin(t * 2.7) * k); } else if (this.gesture > 0.01) { const k = this.gesture; this.turn(B.rA, -0.42 * k + 0.05 * Math.sin(t * 2.3) * k, 0, -0.06 * k); this.turn(B.rF, (-1.05 + 0.16 * Math.sin(t * 3.1)) * k, 0.25 * k, 0); this.turn(B.rH, 0, 0, 0.10 * Math.sin(t * 2.7) * k); }
    if (this.act && this.on > 0.002) this.act(this, t, this.on * this.on * (3 - 2 * this.on), this.with);
    this.turn(B.neck, this.look.y * 0.12, this.look.x * 0.22 + 0.06 * sn * g, 0); this.turn(B.head, this.look.y * 0.20 + 0.010 * sway, this.look.x * 0.34 + 0.02 * drift * i + 0.05 * sn * g, -this.look.x * 0.05 + 0.008 * sway);
  }
}
