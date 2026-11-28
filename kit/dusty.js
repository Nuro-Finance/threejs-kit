import * as THREE from 'three';

// The house look: nothing in a desert stays clean. `dusty(material)` settles dust on any standard material, thick at
// the ground and on top faces, thinning as it climbs. One shader patch, no textures, no extra draw calls.
export function dusty(material, { color = '#d9c4a6', height = 0.9, top = 0.35, amount = 0.85 } = {}) {
  const dust = new THREE.Color(color);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.dustColor = { value: dust };
    shader.uniforms.dustHeight = { value: height };
    shader.uniforms.dustTop = { value: top };
    shader.uniforms.dustAmount = { value: amount };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDustPos; varying vec3 vDustNormal;')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        vDustPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vDustNormal = normalize(mat3(modelMatrix) * objectNormal);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vDustPos; varying vec3 vDustNormal;
        uniform vec3 dustColor; uniform float dustHeight, dustTop, dustAmount;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float dustN = fract(sin(dot(floor(vDustPos.xz * 18.0), vec2(12.9898, 78.233))) * 43758.5453);
        float dustLow = 1.0 - smoothstep(0.0, dustHeight, vDustPos.y + dustN * 0.12);
        float dustUp = smoothstep(0.55, 0.95, vDustNormal.y) * dustTop;
        diffuseColor.rgb = mix(diffuseColor.rgb, dustColor, clamp((dustLow + dustUp) * dustAmount, 0.0, 0.9));`);
  };
  material.customProgramCacheKey = () => `dusty-${height}-${top}-${amount}`;
  return material;
}
