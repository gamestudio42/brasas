import * as THREE from 'three';

/**
 * Puddles after the rain (the owner, 12/12: "só um brilho, nada exagerado"):
 * on the dirt roads, the airstrip and the yard, the ground goes darker where
 * it is wet and, in its hollows, small pools catch the sky's light. They dry
 * through the afternoon. Not a real reflection: a sheen of the sky's colour.
 */
export const PUDDLE_UNIFORMS = {
  /** 0 dry .. 1 just rained. main.ts sets it from the showers. */
  uWet: { value: 0 },
  uPuddleSky: { value: new THREE.Color(0xc8d4dc) },
};

/**
 * Teaches a lit material the puddles. The fragment shader must set
 * `float brasasPuddle` (0..1, how much this surface holds water) before the
 * lights; `everywhere` declares it as 1 for a material that is all road.
 */
export function puddles(shader: THREE.WebGLProgramParametersWithUniforms, everywhere = false): void {
  if (!shader.fragmentShader.includes('#include <lights_fragment_end>')) return;
  Object.assign(shader.uniforms, PUDDLE_UNIFORMS);
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
uniform float uWet;
uniform vec3 uPuddleSky;
float puddleHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float puddleNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(puddleHash(i), puddleHash(i + vec2(1.0, 0.0)), f.x), mix(puddleHash(i + vec2(0.0, 1.0)), puddleHash(i + vec2(1.0, 1.0)), f.x), f.y);
}`,
    )
    .replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
if (uWet > 0.01 && brasasPuddle > 0.0) {
  vec3 puddleWorld = cameraPosition + transpose(mat3(viewMatrix)) * (-vViewPosition);
  float wet = uWet * brasasPuddle;
  float n = puddleNoise(puddleWorld.xz / 4.0) * 0.7 + puddleNoise(puddleWorld.xz / 1.3) * 0.3;
  // The pools shrink as it dries: only the deepest hollows hold water at the end.
  float pool = smoothstep(0.84 - 0.1 * wet, 0.86 - 0.1 * wet, n) * smoothstep(0.05, 0.3, wet);
  reflectedLight.directDiffuse *= 1.0 - 0.22 * wet - 0.45 * pool;
  reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse * (1.0 - 0.15 * wet), uPuddleSky * 0.36, 0.6 * pool);
}`,
    );
  if (everywhere) shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat brasasPuddle = 1.0;');
}
