// A character walking in a dusty world: run, jump, climb stairs, walk up a ramp. That's the whole file.
import { createGame, addStairs, addRamp, addCrate, addBlock } from '../../kit/index.js';

const look = new URLSearchParams(location.search).get('look') || 'dusk';
const game = await createGame({ look });

addStairs(game, { at: { x: -6, z: 6 }, steps: 9 });
addRamp(game, { at: { x: 5, z: 6 }, length: 7, height: 1.8 });
addBlock(game, { at: { x: 5, z: 15.5 }, w: 3, h: 1.8, d: 5 });
addBlock(game, { at: { x: -6, z: 15 }, w: 6, h: 0.6, d: 3, color: '#6f7a86' });

// a scatter of crates to run round and jump on
for (let i = 0; i < 14; i++) {
  const a = i * 2.4, r = 14 + (i % 4) * 5;
  addCrate(game, { at: { x: Math.cos(a) * r, z: Math.sin(a) * r }, size: 0.8 + (i % 3) * 0.4, rotation: a });
}

game.hud.objective('Explore', { kicker: 'three.js kit', detail: 'Try the stairs and the ramp' });
game.start();
