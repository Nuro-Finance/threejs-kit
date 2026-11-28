import * as THREE from 'three';
import { clamp, guideOpacity } from './math.js';

export const GUIDE_BLUE = '#a4c8ff';
export const GUIDE_GREEN = '#7be0a6';

// The objective marker players never have to think about: a ring on the ground, a diamond turning over it, an
// arrow above, and a beam from the ground to the arrow so it reads from any distance. It turns green when the
// player is in the ring. Rules it follows:
// - every marker has its beam to the ground, at any distance
// - the arrow grows with distance so it stays the same size on screen
// - up close everything fades back so it never hides what it points at
export function createGuide(scene, { color = GUIDE_BLUE, radius = 1.6, top = 3 } = {}) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);
  const c = new THREE.Color(color);
  const add = (m) => { m.material.fog = false; group.add(m); return m; };

  const ring = add(new THREE.Mesh(new THREE.RingGeometry(radius - 0.08, radius, 64).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, side: THREE.DoubleSide })));
  ring.position.y = 0.03;
  const disc = add(new THREE.Mesh(new THREE.CircleGeometry(radius, 64).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.12, depthWrite: false })));
  disc.position.y = 0.02;

  const diamond = add(new THREE.Mesh(new THREE.OctahedronGeometry(0.35).scale(1, 1.5, 1),
    new THREE.MeshBasicMaterial({ color: c, transparent: true })));
  diamond.position.y = 1.3;

  const arrow = new THREE.Group();
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.7, 4).rotateX(Math.PI),
    new THREE.MeshBasicMaterial({ color: c, transparent: true, fog: false }));
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.5, 0.22),
    new THREE.MeshBasicMaterial({ color: c, transparent: true, fog: false }));
  shaft.position.y = 0.55;
  arrow.add(head, shaft);
  group.add(arrow);

  const beam = add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 12, 1, true).translate(0, 0.5, 0),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { color: { value: c }, opacity: { value: 1 } },
      vertexShader: 'varying float vY; void main(){ vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `uniform vec3 color; uniform float opacity; varying float vY;
        void main(){ gl_FragColor = vec4(color, (0.55 - 0.35 * vY) * opacity);
          #include <colorspace_fragment>
        }`,
    })));

  const parts = [ring, disc, diamond, head, shaft];
  const base = parts.map((p) => p.material.opacity);
  const at = new THREE.Vector3();
  const blue = new THREE.Color(color), green = new THREE.Color(GUIDE_GREEN);
  let t = 0, reached = false;

  return {
    group,
    get reached() { return reached; },
    get position() { return at; },
    set(position) { at.copy(position); group.position.copy(position); group.visible = true; reached = false; },
    hide() { group.visible = false; },
    // Call each frame with the player's feet and the camera. Returns the distance to the marker.
    update(dt, player, camera) {
      if (!group.visible) return Infinity;
      t += dt;
      const flat = Math.hypot(player.x - at.x, player.z - at.z);
      reached = flat < radius && Math.abs(player.y - at.y) < 2;
      const target = reached ? green : blue;
      for (const p of [...parts, beam]) (p.material.uniforms?.color.value ?? p.material.color).lerp(target, Math.min(1, dt * 8));

      const camDist = camera.position.distanceTo(at);
      const s = clamp(camDist / 14, 1, 9);
      arrow.scale.setScalar(s);
      arrow.position.y = top * Math.max(1, s * 0.7) + Math.sin(t * 2.4) * 0.15 * s;
      beam.scale.set(Math.max(1, s * 0.6), arrow.position.y, Math.max(1, s * 0.6));
      diamond.rotation.y = t * 1.4;
      diamond.position.y = 1.3 + Math.sin(t * 2) * 0.08;
      ring.scale.setScalar(1 + (reached ? 0 : Math.sin(t * 3) * 0.03));

      const o = guideOpacity(flat);
      parts.forEach((p, i) => { p.material.opacity = base[i] * o; });
      beam.material.uniforms.opacity.value = o;
      return flat;
    },
  };
}
