---
name: threejs-kit
description: Build a third-person 3D browser game with this kit (three.js and Rapier). Use when adding levels, props, objectives, characters, looks or game logic to a project made from threejs-kit.
---

# Building a game with threejs-kit

Everything is plain ES modules in `kit/`. A game is one file that calls `createGame()`, adds things to the world, registers an update function and calls `start()`. Read `examples/01-walk/main.js` (19 lines) and `examples/02-quest/main.js` before writing anything.

## The game object

`const game = await createGame({ look, character, clips, height, spawn })` returns:

- `scene`, `camera`, `renderer`, `THREE`
- `physics`: `physics.box(mesh)` and `physics.trimesh(mesh)` make a mesh solid; `physics.world` is the Rapier world
- `player`: the controller. Read `player.position` (feet), `player.velocity`, `player.speed`, `player.grounded`, `player.facing`. Call `player.teleport(vec3)`. Listen with `player.on('jump' | 'land', fn)`
- `avatar`: the character. `avatar.play('idle' | 'walk' | 'run' | 'jump')`, `avatar.gltf.animations` for extra clips
- `chase`: the camera. `chase.face(point)` swings it to look at a point; `chase.state.yaw`, `chase.state.pitch`, `chase.state.wanted` (zoom)
- `world`: `world.sun`, `world.sky`, `world.ground`, `world.look`
- `dust.emit(position, count, { spread, push, up, big })` for puffs
- `hud.objective(text, { kicker, detail })` and `hud.message(title, body, [{ label, primary, onClick }])`
- `onUpdate((dt, input) => {})` runs every frame after the player, camera and world have moved

`window.__kit` is the game object, for the console and headless checks.

## Which module solves what

| Ask | Use |
|---|---|
| Something solid to walk on or bump into | `addCrate`, `addBlock`, `addStairs`, `addRamp` from `kit/props.js`, or your own mesh plus `game.physics.box(mesh)` |
| A place the player must go | `createGuide(scene)`, then `guide.set(vec3)` and `guide.update(dt, player.position, camera)` each frame; `guide.reached` is true inside the ring |
| A different time of day | `createGame({ look: 'day' | 'dusk' | 'night' })`, or pass your own object shaped like `LOOKS.dusk` in `kit/world.js` |
| A different character | Put the GLB beside your game file and pass `createGame({ character: new URL('./mine.glb', import.meta.url).href, clips: { idle, walk, run, jump } })` with that GLB's clip names. `new URL(..., import.meta.url)` loads in dev and from any deploy path |
| New materials that fit the look | `dusty(new THREE.MeshStandardMaterial({ color }))` |
| A screen message or objective | `game.hud` |

## Recipes

**A collectible:** a mesh in the scene; in `onUpdate`, if `mesh.position.distanceTo(game.player.position) < 1.2`, hide it, `dust.emit` there and update the HUD.

**A moving platform:** a mesh with a kinematic Rapier body (`RigidBodyDesc.kinematicPositionBased()`), moved with `setNextKinematicTranslation` in `onUpdate`, the mesh copied from the body.

**A new example:** copy `examples/01-walk/` to `examples/NN-name/`, then add its `index.html` to `rollupOptions.input` in `vite.config.js` and a card to the root `index.html`.

## Rules that keep it good

- **Performance.** Run `pnpm perf` after every change that adds things to the scene. It fails when a number in `perf-budget.json` is over. Share geometry and materials between copies. Prefer `physics.box` to `physics.trimesh`. Never raise a budget to make a change pass unless the user asks for that.
- **The camera** never looks straight down and never goes inside walls. Don't take control of it during play; ease it if you must move it.
- **The next goal is always visible.** Every objective gets a guide, and the guide keeps its beam to the ground. Start a level or a new step with `game.chase.face(goal)`.
- **Every new object gets dust:** wrap its material in `dusty()`.
- **Check every look.** A change that looks right at dusk can vanish at night. Open `?look=night` and `?look=day`.
- **Movement is camera-relative and speed-based.** Change `walkSpeed`, `runSpeed` or `jumpSpeed` through `createController` options, not by scaling time.

## Checks before you hand over

1. `pnpm test` passes.
2. `pnpm perf` passes.
3. No errors in the browser console on any example.
4. You looked at the change at dusk and at night.
