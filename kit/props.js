import * as THREE from 'three';
import { dusty } from './dusty.js';

// Solid, dusty blockout pieces: each one is a mesh and its collider in one call. Good for prototyping a level
// before the real art exists, and for testing the controller on stairs, ramps and ledges.

const mat = (color) => dusty(new THREE.MeshStandardMaterial({ color, roughness: 0.85 }));

export function addCrate(game, { at, size = 1, color = '#8a6a4a', rotation = 0 }) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), mat(color));
  m.position.set(at.x, (at.y ?? 0) + size / 2, at.z);
  m.rotation.y = rotation;
  return place(game, m);
}

export function addBlock(game, { at, w = 2, h = 1, d = 2, color = '#7d8794', rotation = 0 }) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.position.set(at.x, (at.y ?? 0) + h / 2, at.z);
  m.rotation.y = rotation;
  return place(game, m);
}

// A flight of stairs climbing along +z from `at`, then turned by `rotation`. Each step is a solid box.
export function addStairs(game, { at, steps = 8, rise = 0.2, run = 0.35, width = 2.4, color = '#9aa3ad', rotation = 0 }) {
  const group = new THREE.Group();
  group.position.set(at.x, at.y ?? 0, at.z);
  group.rotation.y = rotation;
  game.scene.add(group);
  const material = mat(color);
  for (let i = 0; i < steps; i++) {
    const h = rise * (i + 1);
    const m = new THREE.Mesh(new THREE.BoxGeometry(width, h, run), material);
    m.position.set(0, h / 2, run * i + run / 2);
    group.add(m);
    shade(m);
    game.physics.box(m);
  }
  const top = steps * rise;
  const landing = new THREE.Mesh(new THREE.BoxGeometry(width, top, width), material);
  landing.position.set(0, top / 2, steps * run + width / 2);
  group.add(landing);
  shade(landing);
  game.physics.box(landing);
  return group;
}

// A wedge ramp rising along +z.
export function addRamp(game, { at, length = 6, height = 1.6, width = 3, color = '#a39482', rotation = 0 }) {
  const shape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(length, 0), new THREE.Vector2(length, height)]);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false })
    .rotateY(-Math.PI / 2).translate(width / 2, 0, 0);
  const m = new THREE.Mesh(geo, mat(color));
  m.position.set(at.x, at.y ?? 0, at.z);
  m.rotation.y = rotation;
  game.scene.add(m);
  shade(m);
  game.physics.trimesh(m);
  return m;
}

function shade(m) { m.castShadow = true; m.receiveShadow = true; }
function place(game, m) {
  game.scene.add(m);
  shade(m);
  game.physics.box(m);
  return m;
}
