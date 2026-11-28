// A three-step quest at night: the guide leads to each crystal, the ring turns green when you are on it, and a card
// closes the run. Swap the steps for your own game.
import { createGame, createGuide, addCrate, addStairs, THREE } from '../../kit/index.js';

const look = new URLSearchParams(location.search).get('look') || 'night';
const game = await createGame({ look });
const { scene, player, hud, dust, camera } = game;

addStairs(game, { at: { x: 18, z: 26 }, steps: 10, rotation: Math.PI });
for (let i = 0; i < 10; i++) addCrate(game, { at: { x: -10 + i * 2.2, z: -8 - (i % 3) }, size: 1 + (i % 2) * 0.5, rotation: i });

const STEPS = [
  { at: new THREE.Vector3(-12, 0, 14), name: 'The first crystal', detail: 'Follow the beam' },
  { at: new THREE.Vector3(18, 2, 21.3), name: 'The crystal up the stairs', detail: 'Climb to the landing' },
  { at: new THREE.Vector3(4, 0, -22), name: 'The last crystal', detail: 'Past the crates' },
];

const crystal = new THREE.Mesh(
  new THREE.OctahedronGeometry(0.4).scale(1, 1.8, 1),
  new THREE.MeshStandardMaterial({ color: '#a4c8ff', emissive: '#6f9fff', emissiveIntensity: 2.2, roughness: 0.2 }));
scene.add(crystal);

const guide = createGuide(scene);
let step = 0, t = 0, done = false;

function show(i) {
  const s = STEPS[i];
  crystal.position.copy(s.at).y += 1.2;
  crystal.visible = true;
  guide.set(s.at);
  hud.objective(s.name, { kicker: `Quest · ${i + 1}/${STEPS.length}`, detail: s.detail });
}

function finish() {
  done = true;
  guide.hide();
  crystal.visible = false;
  hud.objective(null);
  hud.message('Quest complete', 'Three crystals in. Now make it yours: change STEPS in examples/02-quest/main.js.', [
    { label: 'Play again', primary: true, onClick: () => { step = 0; done = false; player.teleport(new THREE.Vector3()); show(0); game.chase.face(STEPS[0].at); } },
    { label: 'Back to examples', onClick: () => { location.href = '../../'; } },
  ]);
}

game.onUpdate((dt) => {
  if (done) return;
  t += dt;
  crystal.rotation.y = t * 1.5;
  guide.update(dt, player.position, camera);
  if (guide.reached) {
    dust.emit(STEPS[step].at, 30, { spread: 0.6, push: 3, up: 1.5, big: 0.6 });
    step += 1;
    step < STEPS.length ? show(step) : finish();
  }
});

show(0);
game.chase.face(STEPS[0].at); // the first goal is in view from the first frame
game.start();
