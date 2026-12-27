// The story marker: a yellow ring on the ground with a tall soft beam, so the next part of the story can be seen from across the village.
import * as T from 'three';

export function createMarker(scene, time) {
  const g = new T.Group(); g.visible = false; scene.add(g);
  const glow = new T.Color('#ffc21a').multiplyScalar(2.2); // brighter than white, so the bloom picks it up
  const ring = new T.Mesh(new T.RingGeometry(0.74, 0.9, 64).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: glow, transparent: true, opacity: 0.95, depthWrite: false, side: T.DoubleSide }));
  ring.position.y = 0.04;
  const beam = new T.Mesh(new T.CylinderGeometry(0.86, 0.86, 9, 48, 1, true).translate(0, 4.5, 0), new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uTime: time, uColor: { value: new T.Color('#ffc21a') } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uTime; uniform vec3 uColor; varying vec2 vUv; void main() { float a = pow(1.0 - vUv.y, 2.2) * (0.34 + 0.07 * sin(uTime * 2.4 + vUv.y * 9.0)); gl_FragColor = vec4(uColor * 1.6, a); }',
  }));
  g.add(ring, beam);
  return {
    pos: g.position, radius: 0.9,
    get on() { return g.visible; },
    set(x, y, z) { g.position.set(x, y, z); g.visible = true; },
    hide() { g.visible = false; },
    update(t) { ring.scale.setScalar(1 + 0.05 * Math.sin(t * 3)); },
  };
}
