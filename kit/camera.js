import * as THREE from 'three';
import { clamp, damp, dampAngle } from './math.js';

// A third-person chase camera.
//
// - Drag, the right stick or a swipe turns it; the wheel or a pinch zooms.
// - When the player runs and leaves the camera alone for a moment, it eases round behind them on its own.
// - It never goes through a wall: a ray from the head finds the first solid thing and the camera stops short of it.
// - It never looks straight down. The horizon stays in the frame; that is what makes a world feel big.
export function createChaseCamera(camera, { physics, controller, distance = 5.5, height = 1.5 } = {}) {
  const state = { yaw: Math.PI, pitch: 0.28, distance, wanted: distance, idle: 0 };
  const head = new THREE.Vector3();
  const want = new THREE.Vector3();
  const smoothed = new THREE.Vector3();
  let first = true;

  addEventListener('wheel', (e) => {
    state.wanted = clamp(state.wanted * (1 + Math.sign(e.deltaY) * 0.1), 2.5, 14);
  }, { passive: true });

  const RAPIER = physics?.RAPIER;
  const ray = RAPIER ? new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }) : null;

  return {
    state,
    get yaw() { return state.yaw; },
    // Swing round so the player looks at `point`: start a level or a step facing its goal.
    face(point, from = controller?.position) {
      if (from) state.yaw = Math.atan2(from.x - point.x, from.z - point.z);
    },
    update(dt, input, target = controller) {
      const look = input?.look || { x: 0, y: 0 };
      state.yaw += look.x;
      state.pitch = clamp(state.pitch + look.y, -0.15, 1.05);
      const touched = look.x !== 0 || look.y !== 0;
      state.idle = touched ? 0 : state.idle + dt;

      // ease behind a moving player once they have stopped steering the camera
      if (target && state.idle > 1.2 && target.speed > 1.5) {
        const behind = target.facing + Math.PI;
        state.yaw = dampAngle(state.yaw, behind, 1.2 * Math.min(1, target.speed / 4), dt);
      }

      head.copy(target.position).y += height;
      state.distance = damp(state.distance, state.wanted, 6, dt);
      const cp = Math.cos(state.pitch);
      want.set(Math.sin(state.yaw) * cp, Math.sin(state.pitch), Math.cos(state.yaw) * cp);

      let d = state.distance;
      if (ray) {
        ray.origin = { x: head.x, y: head.y, z: head.z };
        ray.dir = { x: want.x, y: want.y, z: want.z };
        const hit = physics.world.castRay(ray, d + 0.3, true, undefined, undefined, target.collider);
        if (hit) d = Math.max(0.8, (hit.timeOfImpact ?? hit.toi) - 0.3);
      }
      want.multiplyScalar(d).add(head);
      want.y = Math.max(want.y, 0.3);

      if (first) { smoothed.copy(want); first = false; }
      smoothed.x = damp(smoothed.x, want.x, 14, dt);
      smoothed.y = damp(smoothed.y, want.y, 10, dt);
      smoothed.z = damp(smoothed.z, want.z, 14, dt);
      camera.position.copy(smoothed);
      camera.lookAt(head.x, head.y - 0.1, head.z);
    },
  };
}
