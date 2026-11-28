import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';

// Rapier, set up for a walking game: earth gravity, one step per rendered frame (so the character controller's move
// lands every frame, at any refresh rate), and helpers that add a three.js mesh and its collider in one call so
// the two never drift apart.
export async function createPhysics() {
  await RAPIER.init();
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });

  const fixed = (desc) => world.createCollider(desc, world.createRigidBody(RAPIER.RigidBodyDesc.fixed()));

  return {
    RAPIER,
    world,
    step(dt) {
      world.timestep = Math.min(dt, 1 / 30);
      world.step();
    },
    // a flat floor at y = 0, thick so nothing tunnels through it on a slow frame
    ground(size = 4000) {
      return fixed(RAPIER.ColliderDesc.cuboid(size / 2, 5, size / 2).setTranslation(0, -5, 0));
    },
    // A solid box from a mesh with BoxGeometry: position, rotation and size are read off the mesh.
    box(mesh) {
      mesh.updateWorldMatrix(true, false);
      const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
      mesh.matrixWorld.decompose(p, q, s);
      const g = mesh.geometry.parameters;
      return fixed(RAPIER.ColliderDesc.cuboid(g.width * s.x / 2, g.height * s.y / 2, g.depth * s.z / 2)
        .setTranslation(p.x, p.y, p.z).setRotation(q));
    },
    // Any mesh as a solid triangle mesh. Use for ramps and odd shapes; boxes are cheaper.
    trimesh(mesh) {
      mesh.updateWorldMatrix(true, false);
      const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      geo.applyMatrix4(mesh.matrixWorld);
      const verts = new Float32Array(geo.attributes.position.array);
      const idx = new Uint32Array(verts.length / 3).map((_, i) => i);
      return fixed(RAPIER.ColliderDesc.trimesh(verts, idx));
    },
  };
}
