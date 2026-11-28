import * as THREE from 'three';
import { damp, dampAngle } from './math.js';

// A third-person character controller on Rapier's kinematic character controller.
//
// What it gets right, each learned the hard way:
// - Movement is relative to the camera, so "forward" is always into the screen.
// - Stairs up to `stepHeight` are climbed without a jump, and the feet snap down onto the next step going down.
// - Coyote time and a jump buffer: a jump pressed a moment early or a moment after walking off a ledge still counts.
// - Speed eases in and out, and the body turns toward where it is going instead of snapping.
export function createController(physics, opts = {}) {
  const {
    radius = 0.3,
    height = 1.7,
    walkSpeed = 2.2,
    runSpeed = 6,
    jumpSpeed = 5.2,
    stepHeight = 0.45,
    maxSlope = 50,
    position = new THREE.Vector3(0, 0, 0),
  } = opts;
  const { RAPIER, world } = physics;
  const half = height / 2;

  const body = world.createRigidBody(
    RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(position.x, position.y + half + 0.05, position.z));
  const collider = world.createCollider(RAPIER.ColliderDesc.capsule(half - radius, radius), body);

  const kcc = world.createCharacterController(0.02);
  kcc.setUp({ x: 0, y: 1, z: 0 });
  kcc.setMaxSlopeClimbAngle((maxSlope * Math.PI) / 180);
  kcc.setMinSlopeSlideAngle(((maxSlope + 5) * Math.PI) / 180);
  kcc.enableAutostep(stepHeight, radius * 0.6, true);
  kcc.enableSnapToGround(stepHeight);
  kcc.setApplyImpulsesToDynamicBodies(true);

  const state = {
    position: position.clone(), // feet
    velocity: new THREE.Vector3(),
    facing: 0,
    grounded: true,
    speed: 0,
    airTime: 0,
  };
  const listeners = { jump: [], land: [] };
  let sinceGrounded = 0, jumpBuffer = 0;
  const wish = new THREE.Vector3();

  function update(dt, input, cameraYaw) {
    // camera-relative wish direction
    const { x, y } = input.move;
    const sin = Math.sin(cameraYaw), cos = Math.cos(cameraYaw);
    wish.set(x * cos - y * sin, 0, -x * sin - y * cos);
    const amount = Math.min(1, wish.length());
    const target = amount * (input.run ? runSpeed : walkSpeed);
    if (amount > 0.01) {
      wish.normalize();
      state.facing = dampAngle(state.facing, Math.atan2(wish.x, wish.z), 12, dt);
    }
    const accel = state.grounded ? 10 : 3;
    state.velocity.x = damp(state.velocity.x, wish.x * target, accel, dt);
    state.velocity.z = damp(state.velocity.z, wish.z * target, accel, dt);

    // jump with buffer and coyote time
    jumpBuffer = input.jump ? 0.15 : Math.max(0, jumpBuffer - dt);
    sinceGrounded = state.grounded ? 0 : sinceGrounded + dt;
    if (jumpBuffer > 0 && sinceGrounded < 0.12) {
      state.velocity.y = jumpSpeed;
      jumpBuffer = 0; sinceGrounded = 1;
      listeners.jump.forEach((f) => f(state));
    }
    state.velocity.y = state.grounded && state.velocity.y <= 0 ? -1 : state.velocity.y - 9.81 * 1.6 * dt;

    kcc.computeColliderMovement(collider, {
      x: state.velocity.x * dt, y: state.velocity.y * dt, z: state.velocity.z * dt,
    });
    const m = kcc.computedMovement();
    const t = body.translation();
    body.setNextKinematicTranslation({ x: t.x + m.x, y: t.y + m.y, z: t.z + m.z });

    const was = state.grounded;
    state.grounded = kcc.computedGrounded();
    if (state.grounded && !was && state.airTime > 0.2) listeners.land.forEach((f) => f(state));
    state.airTime = state.grounded ? 0 : state.airTime + dt;
    if (state.grounded && state.velocity.y < 0) state.velocity.y = 0;
    // a jump that hit a ceiling stops rising instead of sticking to it
    if (state.velocity.y > 0 && m.y < state.velocity.y * dt * 0.5) state.velocity.y = 0;

    state.position.set(t.x + m.x, t.y + m.y - half - 0.02, t.z + m.z); // 0.02: the controller's skin gap
    state.speed = Math.hypot(state.velocity.x, state.velocity.z);
  }

  return {
    get position() { return state.position; },
    get velocity() { return state.velocity; },
    get facing() { return state.facing; },
    get grounded() { return state.grounded; },
    get speed() { return state.speed; },
    runSpeed,
    walkSpeed,
    height,
    body,
    collider,
    update,
    on(event, fn) { listeners[event].push(fn); return this; },
    teleport(p) {
      body.setTranslation({ x: p.x, y: p.y + half, z: p.z }, true);
      state.position.copy(p); state.velocity.set(0, 0, 0);
    },
  };
}
