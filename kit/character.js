import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const DEFAULT_CLIPS = { idle: 'Idle', walk: 'Walking', run: 'Running', jump: 'Jump' };

// Loads a rigged GLB, sizes it to `height` metres with its feet at y = 0, and drives its animations from a
// controller: idle, walk and run blend by speed, jump plays once in the air. Clip names come from `clips`, so any
// character with those four moves drops in.
export async function loadCharacter(url, { height = 1.7, clips = DEFAULT_CLIPS } = {}) {
  const gltf = await new GLTFLoader().loadAsync(url);
  const model = gltf.scene;
  model.traverse((o) => {
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
  });

  const box = new THREE.Box3().setFromObject(model);
  const s = height / (box.max.y - box.min.y);
  model.scale.setScalar(s);
  model.position.y = -box.min.y * s;

  const root = new THREE.Group();
  root.add(model);

  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  for (const [key, name] of Object.entries(clips)) {
    const clip = THREE.AnimationClip.findByName(gltf.animations, name);
    if (!clip) { console.warn(`character: no clip named "${name}" for ${key}`); continue; }
    actions[key] = mixer.clipAction(clip);
  }
  if (actions.jump) { actions.jump.setLoop(THREE.LoopOnce, 1); actions.jump.clampWhenFinished = true; }

  let current = null;
  function play(key, fade = 0.2) {
    const next = actions[key];
    if (!next || next === current) return;
    next.reset().setEffectiveWeight(1).fadeIn(fade).play();
    if (current) current.fadeOut(fade);
    current = next;
  }
  play('idle', 0);

  return {
    root,
    mixer,
    actions,
    gltf,
    play,
    // Pose and place the character from a controller (see controller.js).
    update(dt, ctl) {
      root.position.copy(ctl.position);
      root.rotation.y = ctl.facing;
      if (!ctl.grounded && ctl.velocity.y > 0.5) play('jump', 0.1);
      else if (ctl.grounded || current !== actions.jump) {
        const run = ctl.speed > (ctl.walkSpeed + ctl.runSpeed) / 2;
        play(ctl.speed < 0.3 ? 'idle' : run ? 'run' : 'walk');
        // feet match the ground: playback speed follows how fast the body actually moves
        if (current === actions.walk) current.timeScale = Math.max(0.6, ctl.speed / ctl.walkSpeed);
        if (current === actions.run) current.timeScale = Math.max(0.7, ctl.speed / ctl.runSpeed);
      }
      mixer.update(dt);
    },
  };
}
