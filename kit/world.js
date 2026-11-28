import * as THREE from 'three';

// Three looks, each a full lighting setup: sky, sun, fog and ground tint that agree with each other. `fill`, when set,
// is the sky's light in the shade; without it the zenith colour fills.
export const LOOKS = {
  day: {
    zenith: '#3b77c2', horizon: '#cfdfec', fog: '#d3dbe0', ground: '#d9c8ad',
    sun: '#fff6ea', sunPower: 3.2, sunElevation: 52, sunAzimuth: 135, ambient: 1.1, exposure: 0.9, stars: 0,
  },
  dusk: {
    zenith: '#1f3a63', horizon: '#e39a5d', fog: '#d4a882', ground: '#dcc2a2',
    sun: '#ffc995', sunPower: 3, sunElevation: 21, sunAzimuth: 250, ambient: 1.5, exposure: 1.05, stars: 0.15,
    // the light that fills shade: a lavender dusk sky, so shadows read as evening, not as holes
    fill: '#a596b8',
  },
  night: {
    zenith: '#02050d', horizon: '#15233a', fog: '#121c2c', ground: '#7a8293',
    sun: '#a4c8ff', sunPower: 1.1, sunElevation: 38, sunAzimuth: 300, ambient: 0.6, exposure: 1.2, stars: 1,
  },
};

export function createRenderer(container = document.body) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);
  return renderer;
}

// Sky, sun, fog, ground, stars and drifting dust for one look. Call `world.update(dt, playerPosition)` every frame
// so the sun's shadow box, the stars and the dust follow the player.
export function createWorld(scene, renderer, { look = 'dusk', size = 3000 } = {}) {
  const L = typeof look === 'string' ? LOOKS[look] : look;
  renderer.toneMappingExposure = L.exposure;
  scene.fog = new THREE.FogExp2(L.fog, 0.0105);
  scene.background = new THREE.Color(L.fog);

  const sunDir = new THREE.Vector3().setFromSphericalCoords(
    1, THREE.MathUtils.degToRad(90 - L.sunElevation), THREE.MathUtils.degToRad(L.sunAzimuth));

  // sky dome: a gradient from horizon to zenith with a soft glow round the sun. It sits inside the camera's far
  // plane, follows the player, and is drawn first without writing depth, so everything else draws over it.
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(1500, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
      uniforms: {
        zenith: { value: new THREE.Color(L.zenith) }, horizon: { value: new THREE.Color(L.horizon) },
        sunColor: { value: new THREE.Color(L.sun) }, sunDir: { value: sunDir },
      },
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `uniform vec3 zenith, horizon, sunColor, sunDir; varying vec3 vDir;
        void main(){ float h = max(vDir.y, 0.);
          vec3 c = mix(horizon, zenith, pow(h, 0.45));
          float s = max(dot(normalize(vDir), normalize(sunDir)), 0.);
          c += sunColor * (pow(s, 600.) * 4. + pow(s, 12.) * .35);
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  scene.add(sky);

  const hemi = new THREE.HemisphereLight(L.fill ?? L.zenith, L.ground, L.ambient);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(L.sun, L.sunPower);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 200 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: L.ground, map: crackedDustTexture(renderer), roughness: 1 }));
  ground.receiveShadow = true;
  scene.add(ground);

  const stars = L.stars ? makeStars(L.stars) : null;
  if (stars) scene.add(stars);

  const motes = makeMotes(L);
  scene.add(motes.points);

  return {
    look: L, sky, sun, hemi, ground, stars,
    sunDir,
    update(dt, at) {
      sky.position.copy(at);
      if (stars) stars.position.copy(at);
      sun.position.copy(at).addScaledVector(sunDir, 80);
      sun.target.position.copy(at);
      motes.update(dt, at);
    },
  };
}

// Playa ground: fine speckle, soft blotches and a web of shallow cracks, drawn once on a canvas and tiled.
function crackedDustTexture(renderer, px = 1024) {
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const g = c.getContext('2d');
  g.fillStyle = '#d8d8d8';
  g.fillRect(0, 0, px, px);
  const rnd = mulberry(7);
  for (let i = 0; i < 90; i++) {
    const x = rnd() * px, y = rnd() * px, r = 40 + rnd() * 160;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    const v = rnd() > 0.5 ? 255 : 170;
    grad.addColorStop(0, `rgba(${v},${v},${v},0.12)`);
    grad.addColorStop(1, `rgba(${v},${v},${v},0)`);
    g.fillStyle = grad;
    for (const ox of [-px, 0, px]) for (const oy of [-px, 0, px]) { g.save(); g.translate(ox, oy); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }
  }
  // cracks: jittered cells, each edge a slightly wobbling dark line
  const cells = 9, pts = [];
  for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++)
    pts.push([(i + 0.2 + rnd() * 0.6) * px / cells, (j + 0.2 + rnd() * 0.6) * px / cells]);
  const at = (i, j) => { const w = (k) => ((k % cells) + cells) % cells; const p = pts[w(i) * cells + w(j)];
    return [p[0] + Math.floor(i / cells) * px, p[1] + Math.floor(j / cells) * px]; };
  g.strokeStyle = 'rgba(90,90,90,0.55)';
  g.lineCap = 'round';
  for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) {
    for (const [di, dj] of [[1, 0], [0, 1], [1, 1]]) {
      if (di && dj && rnd() < 0.5) continue;
      const a = at(i, j), b = at(i + di, j + dj);
      g.lineWidth = 1 + rnd() * 1.8;
      for (const ox of [-px, 0]) for (const oy of [-px, 0]) {
        g.beginPath(); g.moveTo(a[0] + ox, a[1] + oy);
        const mx = (a[0] + b[0]) / 2 + (rnd() - 0.5) * 14, my = (a[1] + b[1]) / 2 + (rnd() - 0.5) * 14;
        g.quadraticCurveTo(mx + ox, my + oy, b[0] + ox, b[1] + oy); g.stroke();
      }
    }
  }
  const img = g.getImageData(0, 0, px, px);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (rnd() - 0.5) * 26;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3000 / 9, 3000 / 9);
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStars(strength) {
  const n = 2500, pos = new Float32Array(n * 3), rnd = mulberry(3);
  for (let i = 0; i < n; i++) {
    const u = rnd() * 2 - 1, t = rnd() * Math.PI * 2, y = Math.abs(u) * 0.95 + 0.05, r = Math.sqrt(1 - y * y);
    pos.set([Math.cos(t) * r * 1000, y * 1000, Math.sin(t) * r * 1000], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({
    color: 0xdfe9ff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: strength, fog: false, depthWrite: false }));
  pts.frustumCulled = false;
  return pts;
}

// Fine dust hanging in the air round the player, drifting with a light wind. It sells the scale more than anything.
function makeMotes(L, n = 500, box = 36) {
  const pos = new Float32Array(n * 3), rnd = mulberry(11);
  for (let i = 0; i < n * 3; i++) pos[i] = (rnd() - 0.5) * box;
  for (let i = 0; i < n; i++) pos[i * 3 + 1] = rnd() * 6;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    color: L.stars > 0.5 ? '#b8c8e4' : '#fff1de', size: 0.05, transparent: true, opacity: 0.55, depthWrite: false }));
  points.frustumCulled = false;
  const origin = new THREE.Vector3();
  return {
    points,
    update(dt, at) {
      origin.copy(at);
      const a = geo.attributes.position.array;
      for (let i = 0; i < n; i++) {
        a[i * 3] += dt * 0.7; a[i * 3 + 1] += Math.sin((a[i * 3] + i) * 0.7) * dt * 0.1;
        for (const k of [0, 2]) {
          const rel = a[i * 3 + k] - origin.getComponent(k);
          if (rel > box / 2) a[i * 3 + k] -= box; else if (rel < -box / 2) a[i * 3 + k] += box;
        }
        if (a[i * 3 + 1] < 0) a[i * 3 + 1] += 6; else if (a[i * 3 + 1] > 6) a[i * 3 + 1] -= 6;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

// Puffs of dust kicked up by feet, wheels and landings. One pool, one draw call.
export function createDust(scene, { color = '#d9c4a6', max = 400 } = {}) {
  const pos = new Float32Array(max * 3), vel = new Float32Array(max * 3), life = new Float32Array(max), size = new Float32Array(max);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('life', new THREE.BufferAttribute(life, 1));
  geo.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { color: { value: new THREE.Color(color) }, scale: { value: innerHeight / 2 } },
    vertexShader: `attribute float life; attribute float size; varying float vLife; uniform float scale;
      void main(){ vLife = life; vec4 mv = modelViewMatrix * vec4(position,1.);
        gl_PointSize = size * (1.6 - life) * scale / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 color; varying float vLife;
      void main(){ float d = length(gl_PointCoord - .5); if (vLife <= 0. || d > .5) discard;
        gl_FragColor = vec4(color, smoothstep(.5, .1, d) * vLife * .45);
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);
  let next = 0;
  return {
    points,
    emit(at, count = 6, { spread = 0.25, up = 0.6, push = 0.8, big = 0.5 } = {}) {
      for (let k = 0; k < count; k++) {
        const i = next; next = (next + 1) % max;
        const a = Math.random() * Math.PI * 2, r = Math.random() * spread;
        pos.set([at.x + Math.cos(a) * r, at.y + 0.05, at.z + Math.sin(a) * r], i * 3);
        vel.set([Math.cos(a) * push * Math.random(), up * (0.5 + Math.random()), Math.sin(a) * push * Math.random()], i * 3);
        life[i] = 1; size[i] = big * (0.6 + Math.random() * 0.8);
      }
    },
    update(dt) {
      for (let i = 0; i < max; i++) {
        if (life[i] <= 0) continue;
        life[i] -= dt * 0.9;
        for (let k = 0; k < 3; k++) { pos[i * 3 + k] += vel[i * 3 + k] * dt; vel[i * 3 + k] *= 1 - 2.2 * dt; }
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.life.needsUpdate = true;
      geo.attributes.size.needsUpdate = true;
    },
  };
}

function mulberry(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
