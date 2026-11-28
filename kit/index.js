import * as THREE from 'three';
import './kit.css';
import { createPhysics } from './physics.js';
import { createController } from './controller.js';
import { loadCharacter } from './character.js';
import { createChaseCamera } from './camera.js';
import { createInput } from './input.js';
import { createRenderer, createWorld, createDust } from './world.js';
import { createPerf } from './perf.js';
import { createHud } from './hud.js';

export { THREE };
export * from './math.js';
export { createPhysics, createController, loadCharacter, createChaseCamera, createInput, createRenderer, createWorld, createDust, createPerf, createHud };
export { createGuide, GUIDE_BLUE, GUIDE_GREEN } from './guides.js';
export { dusty } from './dusty.js';
export { addCrate, addBlock, addStairs, addRamp } from './props.js';

// Bundled next to the kit, so it loads in dev and from any deploy path (a GitHub Pages subfolder included).
const ROBOT = new URL('./models/robot.glb', import.meta.url).href;

// Everything a third-person game needs, wired together: a lit world, physics, a character on a controller, a chase
// camera, input, dust under the feet and a perf readout (press P). Add your game in `game.onUpdate`.
//
//   const game = await createGame({ look: 'dusk' });
//   game.onUpdate((dt) => { ... });
export async function createGame({
  look = 'dusk',
  character = ROBOT,
  clips,
  height = 1.7,
  spawn = new THREE.Vector3(0, 0, 0),
  container = document.body,
} = {}) {
  const loading = Object.assign(document.createElement('div'), { className: 'kit-loading', textContent: 'Loading' });
  document.body.appendChild(loading);

  const renderer = createRenderer(container);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 2000);
  const physics = await createPhysics();
  physics.ground();
  const world = createWorld(scene, renderer, { look });
  const input = createInput(renderer.domElement);
  const player = createController(physics, { position: spawn, height });
  const avatar = await loadCharacter(character, { height, clips });
  scene.add(avatar.root);
  const chase = createChaseCamera(camera, { physics, controller: player });
  const dust = createDust(scene, { color: world.look.stars > 0.5 ? '#8d97a8' : '#d9c4a6' });
  const perf = createPerf(renderer);
  const hud = createHud();

  // dust: a puff each footfall when running, a ring of it on landing
  let stride = 0;
  player.on('land', (p) => dust.emit(p.position, 18, { spread: 0.4, push: 2.2, up: 0.5, big: 0.7 }));
  player.on('jump', (p) => dust.emit(p.position, 6, { spread: 0.2, push: 0.8 }));

  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

  const updates = [];
  const clock = new THREE.Clock();
  let frame = null;

  const game = {
    THREE, renderer, scene, camera, physics, world, input, player, avatar, chase, dust, perf, hud,
    onUpdate(fn) { updates.push(fn); return game; },
    start() {
      if (frame) return game;
      // one empty step so the ground and every prop added so far are in the scene queries before the first move;
      // without it the player's first frame falls into the floor
      physics.world.timestep = 1e-4;
      physics.world.step();
      clock.start();
      const loop = () => {
        frame = requestAnimationFrame(loop);
        const dt = Math.min(clock.getDelta(), 0.05);
        const i = input.read(dt);
        player.update(dt, i, chase.yaw);
        physics.step(dt);
        avatar.update(dt, player);
        chase.update(dt, i, player);
        world.update(dt, player.position);
        if (player.grounded && player.speed > player.walkSpeed + 0.5) {
          stride += player.speed * dt;
          if (stride > 1.4) { stride = 0; dust.emit(player.position, 4, { spread: 0.15, push: 0.6, up: 0.4, big: 0.45 }); }
        }
        dust.update(dt);
        for (const fn of updates) fn(dt, i);
        renderer.render(scene, camera);
        perf.tick();
      };
      loop();
      requestAnimationFrame(() => loading.classList.add('kit-done'));
      return game;
    },
  };
  window.__kit = game; // handy in the console, and for headless checks
  return game;
}
