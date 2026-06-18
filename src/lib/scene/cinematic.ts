/**
 * cinematic.ts — one composite full-screen shader that does the "eye-physics".
 *
 * Everything here is driven by a single `uIntensity` uniform wired to the
 * game's slow-mo amount (0 = real time, 1 = deepest bullet-time). The further
 * into slow-mo we go, the more the frame behaves like a camera lens under
 * stress:
 *
 *   · radial (zoom) blur   — periphery smears toward a sharp foveal center,
 *                            the way your eye keeps only the fixation point crisp
 *   · chromatic aberration — RGB split along the radius, like a fast lens
 *   · saturation lift       — colour blooms a touch richer in the moment
 *   · vignette              — gentle always, deeper in slow-mo, to focus the eye
 *   · film grain            — kills banding and gives the image a filmic tooth
 *
 * Folding all of this into one pass keeps it cheap (one extra draw) and keeps
 * the look art-directed from a single dial.
 */

export function cinematicShader() {
  return {
    uniforms: {
      tDiffuse: { value: null },
      uIntensity: { value: 0 },
      uTime: { value: 0 },
      uResolution: { value: [1, 1] as [number, number] },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform float uIntensity;
      uniform float uTime;
      uniform vec2 uResolution;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      void main() {
        vec2 center = vec2(0.5);
        vec2 dir = vUv - center;
        float dist = length(dir);
        float k = uIntensity;

        // ── radial zoom-blur + chromatic aberration, accumulated over taps ──
        float blur = 0.0010 + k * 0.0060;
        float ca = (0.0006 + k * 0.0024) * (0.4 + dist);
        vec2 caOff = normalize(dir + 1e-5) * ca;

        const int SAMPLES = 6;
        vec3 col = vec3(0.0);
        float total = 0.0;
        for (int i = 0; i < SAMPLES; i++) {
          float t = float(i) / float(SAMPLES - 1);          // 0..1
          float scale = 1.0 - blur * t * dist * 7.0;         // pull toward center
          vec2 suv = center + dir * scale;
          float w = 1.0 - t * 0.5;                           // favour the sharp tap
          col.r += texture2D(tDiffuse, suv + caOff).r * w;
          col.g += texture2D(tDiffuse, suv).g * w;
          col.b += texture2D(tDiffuse, suv - caOff).b * w;
          total += w;
        }
        col /= total;

        // ── saturation lift in the moment ──
        float luma = dot(col, vec3(0.299, 0.587, 0.114));
        col = mix(vec3(luma), col, 1.0 + k * 0.35);

        // ── vignette: gentle baseline, deeper under slow-mo ──
        float vig = smoothstep(1.05, 0.30, dist);
        col *= mix(1.0, vig, 0.32 + k * 0.34);

        // ── film grain ──
        float g = hash(vUv * uResolution + uTime * 57.0) - 0.5;
        col += g * (0.022 + k * 0.030);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  };
}
