<p align="center">
  <a href="https://nuro-finance.github.io/threejs-kit/"><img src="docs/hero.gif" alt="A robot runs up a ramp in a dusty desert at dusk, jumps onto a block, then follows a blue guide beam at night" width="100%"></a>
</p>

<h1 align="center">three.js kit</h1>

<p align="center">
  <b>A playable character in a good-looking 3D world in five minutes.<br>Then your AI agent builds the rest of the game with you.</b>
</p>

<p align="center">
  <a href="https://nuro-finance.github.io/threejs-kit/"><b>Play it in your browser</b></a> ·
  <a href="#quickstart">Quickstart</a> ·
  <a href="#build-it-with-ai">Build it with AI</a> ·
  <a href="#read-it-to-learn">Read it to learn</a>
</p>

<p align="center">
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-blue"></a>
  <img alt="three.js r187" src="https://img.shields.io/badge/three.js-r187-black">
  <img alt="Rapier 0.21" src="https://img.shields.io/badge/Rapier-0.21-orange">
  <img alt="About 1,000 lines" src="https://img.shields.io/badge/kit-~1%2C000%20lines-brightgreen">
</p>

---

Most three.js starters give you a spinning cube. Game engines give you an editor and lock-in. This gives you the part that takes weeks to get right: **a character that feels good to control, a camera that never fights you, and a world that looks finished on day one.**

It's plain JavaScript. No framework, no engine, no editor. The whole kit is about 1,000 lines across 13 small files, so it works two ways:

- **Start from it.** Clone, run, and you're walking around. Add stairs, quests and your own character in a few lines each.
- **Learn from it.** Every hard problem (stairs without jumping, a camera that stops short of walls, a jump that forgives you) is solved in a file you can read in one sitting.

And it ships with an **agent skill**, so Claude Code, Codex or Cursor already know how the kit fits together before you type a word.

## Quickstart

```bash
npx degit Nuro-Finance/threejs-kit my-game
cd my-game
pnpm install
pnpm dev
```

Open the link it prints. **WASD** to run, **Space** to jump, drag to look, **Shift** to walk. A gamepad and touch work too.

A game looks like this:

```js
import { createGame, addStairs, addRamp } from '../../kit/index.js';

const game = await createGame({ look: 'dusk' });   // or 'day', 'night'

addStairs(game, { at: { x: -6, z: 6 }, steps: 9 });
addRamp(game, { at: { x: 5, z: 6 }, length: 7, height: 1.8 });

game.hud.objective('Explore', { detail: 'Try the stairs and the ramp' });
game.onUpdate((dt) => { /* your game */ });
game.start();
```

## Build it with AI

The kit carries its own instructions for agents: which module solves what, recipes for common asks, and the rules that keep it fast and good-looking.

| Agent | What to do |
|---|---|
| **Claude Code** | Nothing. It finds `.claude/skills/threejs-kit/` on its own. |
| **Codex, Cursor and others** | Nothing. They read `AGENTS.md`, which points at the skill. |
| **ChatGPT or any chat** | Paste [`SKILL.md`](.claude/skills/threejs-kit/SKILL.md) at the start. |

Then ask for the game you want:

> Add crystals around the map that give a point each, and a counter in the corner.

> Make a second level at night: a bridge over a gap, and a guide to the far side.

> Swap the robot for my character in `fox.glb`.

> Add a moving platform that carries the player between two towers.

The skill tells the agent to run the tests and the perf check, and to look at every change by day and by night, before it says it's done.

## What's inside

| File | What it gives you |
|---|---|
| [`controller.js`](kit/controller.js) | A Rapier character controller: camera-relative movement, stairs without jumping, slopes, ledge snapping, coyote time and a jump buffer |
| [`camera.js`](kit/camera.js) | A chase camera that eases behind you as you run, stops short of walls and keeps the horizon in view |
| [`character.js`](kit/character.js) | Load any rigged GLB. Idle, walk, run and jump blend by speed |
| [`world.js`](kit/world.js) | Day, dusk and night: sky, sun, fog, soft shadows, a cracked-dust floor, drifting dust and footstep puffs |
| [`dusty.js`](kit/dusty.js) | Settles dust on any material, thickest near the ground and on top faces. One shader patch, no textures |
| [`guides.js`](kit/guides.js) | The objective marker: ring, diamond, arrow and a beam to the ground that reads from any distance |
| [`props.js`](kit/props.js) | Solid blockout pieces in one call each: crates, blocks, stairs, ramps |
| [`input.js`](kit/input.js) | Keyboard, gamepad and touch as one input state |
| [`hud.js`](kit/hud.js) | Glass objective cards and messages |
| [`perf.js`](kit/perf.js) | Frame time and draw calls, live (press **P**) and headless |

Two examples: [`01-walk`](examples/01-walk/main.js), the whole file 19 lines, and [`02-quest`](examples/02-quest/main.js), a three-step quest at night with a guide to each goal.

## Fast by default

Every example, measured in headless Chrome on an M-series Mac while the character runs:

| Example | Draw calls | Triangles | p95 frame |
|---|---|---|---|
| Walk at dusk | 72 | 7,776 | 10.1 ms |
| Walk at night | 75 | 7,812 | 10.1 ms |
| Quest | 72 | 8,068 | 10.0 ms |

`pnpm perf` loads each example in a real browser, runs the character and fails if a number goes over [`perf-budget.json`](perf-budget.json). Your agent runs it too, before it hands anything back. `pnpm test` runs the unit tests.

## Read it to learn

A good order, about an hour in all:

1. [`examples/01-walk/main.js`](examples/01-walk/main.js): what a game looks like from the outside.
2. [`kit/index.js`](kit/index.js): how `createGame` wires the parts together, and the frame loop.
3. [`kit/controller.js`](kit/controller.js): movement relative to the camera, and why the jump forgives you for pressing early or late.
4. [`kit/camera.js`](kit/camera.js): easing, the wall check and why it never looks straight down.
5. [`kit/world.js`](kit/world.js) and [`kit/dusty.js`](kit/dusty.js): how a few lights, fog and one shader patch make a scene look finished.

## Put it online

Fork it, then in **Settings › Pages** set the source to **GitHub Actions**. Every push to `main` builds and publishes your game. Everything loads from relative paths, so it works under any URL.

## The Playbook

The kit gets you a character in a world. [The Playbook](docs/PLAYBOOK.md) is everything after that, from building a full open-world game with AI agents: vehicles, a mission system, your own characters from a sketch, flight, open-world streaming and phone performance.

It's coming soon. **Star and watch this repo** to hear when it lands.

More free playbooks for building with AI agents: [neo-playbooks](https://github.com/Nuro-Finance/neo-playbooks).

## Contributing

This repo is the home of the three.js kit. Open issues and pull requests here; Neo pulls the kit from this repo, so nothing you merge gets overwritten.

New examples are especially welcome. Keep `pnpm test` and `pnpm perf` green, and look at your change by day, dusk and night.

## Credits and licence

Code is MIT. The robot is CC0 by Tomás Laulhé (Quaternius), with changes by Don McCurdy. See [CREDITS.md](CREDITS.md).

Built with Neo.
