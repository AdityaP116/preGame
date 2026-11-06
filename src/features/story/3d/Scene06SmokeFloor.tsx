import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Mesh } from 'three';
import {
  PlaneGeometry,
  ShaderMaterial,
  DoubleSide,
  Vector2,
  MathUtils,
} from 'three';
import { useExperienceStore } from '../../../store/useExperienceStore';
import { useDeviceClass } from '../../../hooks/useDeviceClass';

/* ==============================================================
 * SCENE 06 — REALISTIC VOLUMETRIC LOW-LYING CLOUD / SMOKE FLOOR
 * ==============================================================
 *
 * Visual Target (Reference-matched):
 * - Dense, low-lying, realistic white/gray smoke clouds across lower scene
 * - Soft, fluffy, cloud-like volumes with rounded cauliflower lobes and domain-warped wisps
 * - Layered horizontal drifting formations floating over pure black void
 * - Dark transparent gaps between cloud formations showing deep black space
 * - Wispy delicate tendrils extending upward from main cloud masses
 * - Natural irregular silhouettes with fractal edge erosion
 * - Composition:
 *   - LEFT: Dense billowing cloud mass entering from lower-left
 *   - CENTER: Lower, thinner smoke formation with prominent dark transparent gaps
 *   - RIGHT: Larger raised cloud mass with softer wispy layers
 * - Multi-layer 3D depth (foreground, midground, background)
 * - Buttery, slow, organic continuous motion (drifting, rolling, billowing)
 * - Realistic volumetric lighting: silvery-gray crests, slate midtones, deep charcoal shadows,
 *   subtle crimson portal bounce
 * - Smooth, damped cursor & touch interaction creating gentle fluid drift and 3D parallax
 */

const SMOKE_VERTEX_SHADER = `
varying vec2 vUv;
varying vec3 vWorldPosition;

void main() {
  vUv = uv;
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldPosition = worldPos.xyz;
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

const SMOKE_FRAGMENT_SHADER = `
precision highp float;

uniform float uTime;
uniform float uSeed;
uniform float uClusterType;
uniform float uDensity;
uniform float uOpacity;
uniform float uCrimsonStrength;
uniform vec2 uDriftSpeed;
uniform vec2 uNoiseScale;
uniform float uIsMobile;
// Precomputed per-frame constants (hoisted from fragment shader)
uniform vec2 uTDrift;       // = uDriftSpeed * uTime
uniform vec2 uPBase;        // = vec2(uSeed * 4.31, uSeed * 2.19) * uNoiseScale
uniform float uTimeSlow1;   // = uTime * 0.02  (edgeErosion)
uniform float uTimeSlow2;   // = uTime * 0.025 (warp)
uniform float uTimeSlow3;   // = uTime * 0.020 (warp)
uniform vec2 uTendrilTimeOffset; // = vec2(uTime * 0.016, -uTime * 0.020)


varying vec2 vUv;
varying vec3 vWorldPosition;

// Pseudo-random 2D hash (fast arithmetic hash on mobile to eliminate trigonometric SFU saturation)
vec2 hash2(vec2 p) {
  if (uIsMobile > 0.5) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(443.897, 441.423, 437.195));
    p3 += dot(p3, p3.yzx + 19.19);
    return -1.0 + 2.0 * fract((p3.xx + p3.yz) * p3.zy);
  }
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}

// 2D smooth gradient noise with quintic interpolation
float gnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);

  return mix(
    mix(dot(hash2(i), f),
        dot(hash2(i + vec2(1.0, 0.0)), vec2(f.x - 1.0, f.y)), u.x),
    mix(dot(hash2(i + vec2(0.0, 1.0)), vec2(f.x, f.y - 1.0)),
        dot(hash2(i + vec2(1.0, 1.0)), f - 1.0), u.x), u.y);
}

// 4-octave Fractal Brownian Motion for gaseous turbulence
float fbm(vec2 p) {
  float v = 0.0;
  v += 0.5000 * gnoise(p); p *= 2.02;
  v += 0.2500 * gnoise(p); p *= 2.02;
  if (uIsMobile < 0.5) {
    v += 0.1250 * gnoise(p); p *= 2.02;
    v += 0.0625 * gnoise(p);
  }
  return v;
}

// Smooth cellular (Worley) noise with Hermite falloff for soft pillowy cloud lobes
// Hoisting the sqrt out of the 3x3 loop saves 8 square roots per call (48 per pixel)
float smoothWorley(vec2 p) {
  vec2 i_st = floor(p);
  vec2 f_st = fract(p);
  float m_distSq = 1.0;

  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 neighbor = vec2(float(x), float(y));
      vec2 pt = hash2(i_st + neighbor);
      pt = 0.5 + 0.42 * sin(pt * 6.2831853);
      vec2 diff = neighbor + pt - f_st;
      m_distSq = min(m_distSq, dot(diff, diff));
    }
  }
  return smoothstep(0.96, 0.04, sqrt(m_distSq));
}

// Compute density from already warped coordinates (avoids duplicate warp calculations)
float computeDensityFromWarped(vec2 wCoord, vec2 tDrift) {
  // On mobile, fast smooth noise billowing eliminates 9 expensive Worley loop iterations per pixel
  float puffs;
  if (uIsMobile > 0.5) {
    puffs = gnoise(wCoord * 1.25) * 0.5 + 0.5;
  } else {
    float w1 = smoothWorley(wCoord * 1.15);
    float w2 = smoothWorley(wCoord * 2.30 - tDrift * 0.35);
    puffs = w1 * 0.62 + w2 * 0.38;
  }

  // Multi-octave FBM turbulence for internal gaseous billowing
  float turb;
  if (uIsMobile > 0.5) {
    turb = gnoise(wCoord * 1.65 + vec2(puffs * 0.35, puffs * 0.25)) * 0.5 + 0.5;
  } else {
    turb = fbm(wCoord * 1.65 + vec2(puffs * 0.35, puffs * 0.25)) * 0.5 + 0.5;
  }
  float micro = gnoise(wCoord * 3.8 - tDrift * 0.9) * 0.5 + 0.5;

  // Balanced cumulus blend
  float density = puffs * 0.54 + turb * 0.34 + micro * 0.12;
  return clamp(density, 0.0, 1.0);
}

void main() {
  if (uOpacity <= 0.001) {
    discard;
  }

  vec2 uv = vUv;

  // 1. Fast boundary discard to avoid expensive noise in invisible areas
  float hEdge = smoothstep(0.0, 0.30, uv.x) * smoothstep(1.0, 0.70, uv.x);
  float groundFade = smoothstep(0.0, 0.16, uv.y);
  if (hEdge * groundFade <= 0.001) {
    discard;
  }

  // 2. Fast top discard based on cluster height (conservative bounds without noise)
  //    Maximum possible lobeTop ≈ 0.18, max edgeErosion ≈ 0.22 (can add or subtract)
  //    Use the most generous topCutoff bound to avoid wasting gnoise on pixels above the cloud.
  float conservativeTop;
  if (uClusterType == 1.0) {
    conservativeTop = 0.65;            // center cluster hard cap
  } else if (uClusterType == 0.0) {
    conservativeTop = 0.74 + 0.14 + 0.18 + 0.22;  // ~1.28, but smoothstep handles it
  } else {
    conservativeTop = 0.78 + 0.12 + 0.18 + 0.22;  // ~1.30
  }
  if (uv.y > conservativeTop) {
    discard;
  }

  // 3. Natural irregular cloud silhouette with fractal noise erosion
  float edgeErosion;
  if (uIsMobile > 0.5) {
    edgeErosion = gnoise(uv * vec2(4.4, 3.2) + vec2(uTimeSlow1, uSeed)) * 0.22;
  } else {
    edgeErosion = fbm(uv * vec2(4.4, 3.2) + vec2(uTimeSlow1, uSeed)) * 0.22;
  }
  float lobeFreq = (uClusterType == 2.0) ? 6.8 : 5.0;
  float lobeTop = sin(uv.x * lobeFreq + uSeed * 1.7) * 0.12 + cos(uv.x * lobeFreq * 1.8 - uSeed) * 0.06;

  // Cluster-specific vertical bounds:
  float topCutoff = 0.78;
  if (uClusterType == 1.0) {
    topCutoff = 0.38 + lobeTop * 0.25 - edgeErosion;
  } else if (uClusterType == 0.0) {
    topCutoff = 0.74 + (1.0 - uv.x) * 0.14 + lobeTop - edgeErosion;
  } else if (uClusterType == 2.0) {
    topCutoff = 0.78 + uv.x * 0.12 + lobeTop - edgeErosion;
  }

  float vEdge = groundFade * smoothstep(topCutoff, topCutoff * 0.15, uv.y);
  float envelope = hEdge * vEdge;

  // Early discard: account for uOpacity when determining visibility threshold.
  // When uOpacity is reduced (e.g. Scene 01/02 restraint), more edge pixels become invisible.
  // Alpha = (1-exp(-d*2.1)) * 0.76 * uOpacity * smoothstep(...) < 1/255 when envelope*density is small.
  float visThreshold = 0.0078 / max(uOpacity, 0.01);
  if (envelope * uDensity <= visThreshold) {
    discard;
  }

  // Early gap discard for center cluster (clusterType 1.0)
  float gapMask = 1.0;
  if (uClusterType == 1.0) {
    float gaps = gnoise(uv * vec2(2.8, 1.8) + vec2(uTime * 0.010, 0.0));
    gapMask = smoothstep(-0.25, 0.42, gaps);
    if (gapMask <= 0.001) {
      discard;
    }
  }

  // Precompute shared values for density & lighting offsets
  vec2 tDrift = uTDrift;
  
  vec2 baseP = uv * uNoiseScale + uPBase;
  vec2 baseCurl = vec2(
    sin(baseP.y * 1.2 + uTime * 0.05),
    cos(baseP.x * 0.9 - uTime * 0.04)
  ) * 0.14;
  vec2 baseCoord = baseP + tDrift + baseCurl;
  
  // Single warp calculation reused for center and normal samples
  vec2 sharedWarp;
  if (uIsMobile > 0.5) {
    sharedWarp = vec2(
      gnoise(baseCoord * 1.1 + vec2(0.0, uTimeSlow2)),
      gnoise(baseCoord * 1.1 + vec2(4.3, -uTimeSlow3))
    );
  } else {
    sharedWarp = vec2(
      fbm(baseCoord * 1.1 + vec2(0.0, uTimeSlow2)),
      fbm(baseCoord * 1.1 + vec2(4.3, -uTimeSlow3))
    );
  }
  
  vec2 warpedCoord = baseCoord + sharedWarp * 0.32;
  
  // Sample volumetric fluffy cloud density in a single evaluation
  float rawDensity = computeDensityFromWarped(warpedCoord, tDrift);

  // Wispy delicate tendrils curling upward from cloud tops
  float tendrilNoise = gnoise(uv * vec2(3.8, 7.5) + uTendrilTimeOffset);
  float tendrils = pow(clamp(tendrilNoise * 0.5 + 0.5, 0.0, 1.0), 2.4) * 0.28;

  float cloudDensity = clamp(
    (rawDensity + tendrils * (1.0 - uv.y)) * envelope * gapMask * uDensity,
    0.0,
    1.0
  );

  // Opacity-aware density threshold: when uOpacity is low, higher density pixels are still invisible.
  // The smoothstep(0.015, 0.12, cloudDensity) zeroes alpha for cloudDensity < 0.015 regardless,
  // so the base threshold is 0.015 (not the old 0.01).
  // When uOpacity < 1.0 (Scenes 01/02 restraint), the effective visibility threshold rises further.
  float densityThreshold = 0.015 / max(uOpacity, 0.01);
  densityThreshold = min(densityThreshold, 0.5); // cap to avoid discarding visible smoke at full opacity
  if (cloudDensity < densityThreshold) {
    discard;
  }

  // Volumetric 3D lighting: calculate directional surface slope along the light vector
  // Eliminates one redundant full evaluation of computeDensityFromWarped (saves 18 Worley loops + 8 FBM octaves per pixel)
  float eps = 0.04;
  const vec2 lightDir2D = vec2(0.100661, 0.885821);
  vec2 epsLight = lightDir2D * (eps * uNoiseScale);
  
  float dLight;
  if (uIsMobile > 0.5) {
    dLight = rawDensity + 0.08;
  } else {
    dLight = computeDensityFromWarped(warpedCoord + epsLight, tDrift);
  }

  vec2 grad = -normalize(lightDir2D) * (dLight - rawDensity) * 2.2;
  vec3 norm = normalize(vec3(
    grad.x,
    grad.y,
    0.70
  ));

  // Key directional light from above-front (soft diffused scattering)
  // Pre-normalized constant vector (0.10, 0.88, 0.45)
  const vec3 lightDir = vec3(0.100661, 0.885821, 0.452976);
  float diff = pow(clamp(dot(norm, lightDir), 0.0, 1.0), 0.90);

  // Cinematic color grading matching dark reference:
  // - Deep charcoal shadows in creases and underside (seamlessly merges with black void)
  // - Cool slate gray midtones
  // - Silvery-gray rounded highlights on illuminated crests (soft, not blown-out white)
  float seedTone = fract(uSeed * 0.37) * 0.06 - 0.03;
  vec3 shadowCol = vec3(0.03, 0.03, 0.04);
  vec3 midCol    = vec3(0.28 + seedTone, 0.30 + seedTone, 0.35 + seedTone);
  vec3 highCol   = vec3(0.76 + seedTone, 0.78 + seedTone, 0.82 + seedTone);

  vec3 cloudColor = mix(shadowCol, midCol, smoothstep(0.03, 0.48, diff));
  cloudColor = mix(cloudColor, highCol, smoothstep(0.48, 0.92, diff) * (1.0 - cloudDensity * 0.15));

  // Subtle crimson ambient bounce near portal center
  float portalDist = length(vec2(vWorldPosition.x, vWorldPosition.y - (-18.6)));
  float crimsonGlow = exp(-portalDist * 0.55) * uCrimsonStrength;
  vec3 crimsonTint = vec3(0.95, 0.05, 0.05) * crimsonGlow * (1.0 - diff * 0.60);

  vec3 finalColor = cloudColor + crimsonTint;

  // Natural optical extinction (Beer-Lambert law approximation):
  // Airy wisps remain semi-transparent, core stays smoky rather than an opaque fog wall
  float opticalDepth = cloudDensity * 2.1;
  float alpha = (1.0 - exp(-opticalDepth)) * 0.76;
  alpha *= smoothstep(0.015, 0.12, cloudDensity);
  alpha = clamp(alpha, 0.0, 0.76) * uOpacity;

  gl_FragColor = vec4(finalColor, alpha);
}
`;

interface CloudConfig {
  position: [number, number, number];
  size: [number, number];
  clusterType: number;
  density: number;
  noiseScale: [number, number];
  driftSpeed: [number, number];
  seed: number;
  depthTier: 'fore' | 'mid' | 'back';
}

const CLOUD_CONFIGS: CloudConfig[] = [
  // ==========================================================
  // LEFT: DENSE CLOUD MASS ENTERING FROM LOWER-LEFT
  // ==========================================================
  // 1. Left Foreground Puff (rolls from lower-left, soft billow)
  {
    position: [-5.0, -20.1, 2.3],
    size: [7.2, 3.3],
    clusterType: 0.0,
    density: 0.96,
    noiseScale: [1.9, 1.6],
    driftSpeed: [0.04, 0.008],
    seed: 1.4,
    depthTier: 'fore',
  },
  // 2. Left Midground Billow (stratified horizontal layer)
  {
    position: [-4.0, -20.3, 0.7],
    size: [7.8, 3.1],
    clusterType: 0.0,
    density: 0.98,
    noiseScale: [2.1, 1.7],
    driftSpeed: [0.09, 0.006],
    seed: 2.7,
    depthTier: 'mid',
  },
  // 3. Left Background Wisps (soft deep haze)
  {
    position: [-4.6, -20.4, -1.2],
    size: [6.8, 2.9],
    clusterType: 0.0,
    density: 0.60,
    noiseScale: [2.4, 1.9],
    driftSpeed: [0.007, 0.002],
    seed: 3.8,
    depthTier: 'back',
  },

  // ==========================================================
  // CENTER: LOWER, THINNER SMOKE WITH PROMINENT DARK GAPS
  // ==========================================================
  // 4. Center Low Midground Drift (thinner, dark gaps showing black void)
  {
    position: [-0.4, -20.6, 0.3],
    size: [6.4, 2.0],
    clusterType: 1.0,
    density: 0.78,
    noiseScale: [2.3, 1.6],
    driftSpeed: [0.036, 0.002],
    seed: 4.5,
    depthTier: 'mid',
  },
  // 5. Center Background Drift (very thin wisps, black void shines through)
  {
    position: [0.6, -20.8, -1.4],
    size: [6.8, 1.8],
    clusterType: 1.0,
    density: 0.68,
    noiseScale: [2.5, 1.7],
    driftSpeed: [-0.005, 0.002],
    seed: 5.9,
    depthTier: 'back',
  },

  // ==========================================================
  // RIGHT: LARGER RAISED CLOUD MASS WITH SOFTER WISPY LAYERS
  // ==========================================================
  // 6. Right Foreground Raised Mass (billowing cauliflower lobes)
  {
    position: [5.0, -20.0, 2.5],
    size: [9.4, 3.4],
    clusterType: 2.0,
    density: 0.88,
    noiseScale: [1.8, 1.5],
    driftSpeed: [-0.023, 0.004],
    seed: 6.8,
    depthTier: 'fore',
  },
  // 7. Right Midground Rolling Cloud
  {
    position: [4.2, -20.2, 0.8],
    size: [7.8, 3.2],
    clusterType: 2.0,
    density: 0.76,
    noiseScale: [2.0, 1.6],
    driftSpeed: [-0.09, 0.003],
    seed: 7.9,
    depthTier: 'mid',
  },
  // 8. Right Background Wisps & Tendrils (delicate upward curling wisps)
  {
    position: [2.2, -20.4, -1.0],
    size: [7.0, 3.0],
    clusterType: 2.0,
    density: 0.62,
    noiseScale: [2.3, 1.9],
    driftSpeed: [-0.006, 0.002],
    seed: 8.7,
    depthTier: 'back',
  },
];

export interface CinematicSmokeFloorProps {
  baseY?: number;
  mode?: 'scene06' | 'shared';
  crimsonStrength?: number;
}

export function CinematicSmokeFloor({
  baseY = -21.55,
  mode = 'scene06',
  crimsonStrength = 0.07,
}: CinematicSmokeFloorProps) {
  const deviceClass = useDeviceClass();
  const isMobile = deviceClass === 'mobile';
  const meshRefs = useRef<(Mesh | null)[]>([]);
  const materialsRef = useRef<ShaderMaterial[]>([]);

  const wasVisible = useRef(false);

  // Create shared plane geometry for all cloud quads (1x1 segment quad - zero redundant vertices/triangles)
  const geometry = useMemo(() => new PlaneGeometry(1, 1, 1, 1), []);

  const materials = useMemo(() => {
    return CLOUD_CONFIGS.map((config) => {
      return new ShaderMaterial({
        vertexShader: SMOKE_VERTEX_SHADER,
        fragmentShader: SMOKE_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        depthTest: true,
        side: DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uSeed: { value: config.seed },
          uClusterType: { value: config.clusterType },
          uDensity: { value: config.density },
          uOpacity: { value: 1.0 },
          uCrimsonStrength: { value: crimsonStrength },
          uDriftSpeed: { value: new Vector2(...config.driftSpeed) },
          uNoiseScale: { value: new Vector2(...config.noiseScale) },
          uIsMobile: { value: isMobile ? 1.0 : 0.0 },
          // Precomputed per-frame constants
          uTDrift: { value: new Vector2(0, 0) },
          uPBase: { value: new Vector2(
            config.seed * 4.31 * config.noiseScale[0],
            config.seed * 2.19 * config.noiseScale[1]
          ) },
          uTimeSlow1: { value: 0 },
          uTimeSlow2: { value: 0 },
          uTimeSlow3: { value: 0 },
          uTendrilTimeOffset: { value: new Vector2(0, 0) },
        },
      });
    });
  }, [crimsonStrength, isMobile]);

  materialsRef.current = materials;

  useFrame((state, delta) => {
    const { activeSceneIndex, sceneProgresses } = useExperienceStore.getState();
    const p5 = sceneProgresses[4] ?? 0;

    const isSmokeActive = mode === 'shared'
      ? activeSceneIndex < 4 || (activeSceneIndex === 4 && p5 < 1.0)
      : activeSceneIndex >= 5 || (activeSceneIndex === 4 && p5 > 0.92);

    if (!isSmokeActive) {
      if (wasVisible.current) {
        for (let i = 0; i < CLOUD_CONFIGS.length; i++) {
          const mesh = meshRefs.current[i];
          if (mesh && mesh.visible) mesh.visible = false;
        }
        wasVisible.current = false;
      }
      return;
    }

    if (!wasVisible.current) {
      for (let i = 0; i < CLOUD_CONFIGS.length; i++) {
        const mesh = meshRefs.current[i];
        if (mesh && !mesh.visible) mesh.visible = true;
      }
      wasVisible.current = true;
    }

    const time = state.clock.getElapsedTime();

    let targetOpacity = 0.0;
    if (mode === 'shared') {
      if (activeSceneIndex < 4) {
        targetOpacity = 1.0;
      } else if (activeSceneIndex === 4) {
        const exitP = MathUtils.smoothstep(p5, 0.92, 1.0);
        targetOpacity = 1.0 - exitP;
      } else {
        targetOpacity = 0.0;
      }
    } else {
      if (activeSceneIndex === 4 && p5 > 0.92) {
        targetOpacity = MathUtils.smoothstep(p5, 0.92, 1.0);
      } else if (activeSceneIndex >= 5) {
        targetOpacity = 1.0;
      }
    }

    // Responsive horizontal width adaptation (desktop nominal width ~11.8)
    const vWidth = state.viewport.width;
    const widthFactor = Math.min(1.0, Math.max(0.38, vWidth / 11.8));

    // Scene 01-02 Restraint Factor:
    // In Scenes 01 & 02: smoke is significantly less dense, concentrated in the center,
    // with clear left/right edges.
    // In Scenes 03, 04, 05, 06: scene12Factor is strictly 0.0 (100% untouched).
    let scene12Factor = 0.0;
    if (mode === 'shared') {
      if (activeSceneIndex === 0) {
        scene12Factor = 1.0;
      } else if (activeSceneIndex === 1) {
        const p2 = sceneProgresses[1] ?? 0;
        scene12Factor = p2 > 0.7 ? Math.max(0, 1.0 - (p2 - 0.7) / 0.3) : 1.0;
      } else {
        scene12Factor = 0.0;
      }
    }

    // Update material uniforms and mesh transforms
    for (let i = 0; i < CLOUD_CONFIGS.length; i++) {
      const config = CLOUD_CONFIGS[i];
      const mat = materialsRef.current[i];
      const mesh = meshRefs.current[i];

      // On mobile portrait, cull offscreen outer quads (0, 5) and distant background haze quads (2, 4, 7).
      // Quads 1, 3, 6 span continuously from X = -7.9 to +8.1, fully covering the mobile portrait viewport
      // with deep billowy volumetrics while eliminating over 60% of GPU fragment shader fillrate.
      if (isMobile && (i === 0 || i === 2 || i === 4 || i === 5 || i === 7)) {
        if (mesh && mesh.visible) {
          mesh.visible = false;
        }
        continue;
      }

      // In Scenes 01 & 02 on mobile, also cull quad 6 to retain the two primary central billow quads (1 and 3)
      if (isMobile && scene12Factor > 0.5 && i === 6) {
        if (mesh && mesh.visible) {
          mesh.visible = false;
        }
        continue;
      }

      let quadOpacity = targetOpacity;
      let quadDensity = config.density;
      let xOffsetMult = 1.0;
      let scaleMult = 1.0;

      if (scene12Factor > 0) {
        if (i === 0 || i === 2 || i === 5) {
          // Far outer left and right edges: clear
          quadOpacity *= (1.0 - scene12Factor * 0.95);
          quadDensity *= (1.0 - scene12Factor * 0.75);
          scaleMult = (1.0 - scene12Factor * 0.50);
        } else if (i === 1 || i === 6 || i === 7) {
          // Inner side masses: pull inward toward center and soften
          quadOpacity *= (1.0 - scene12Factor * 0.60);
          quadDensity *= (1.0 - scene12Factor * 0.45);
          xOffsetMult = (1.0 - scene12Factor * 0.55);
          scaleMult = (1.0 - scene12Factor * 0.32);
        } else {
          // Center cluster: soft, restrained, subtle atmospheric pool
          quadOpacity *= (1.0 - scene12Factor * 0.20);
          quadDensity *= (1.0 - scene12Factor * 0.30);
          xOffsetMult = (1.0 - scene12Factor * 0.20);
          scaleMult = (1.0 - scene12Factor * 0.18);
        }
      }

      // Early visibility gating: if opacity is effectively zero, skip rendering entirely.
      // On mobile, aggressively cull clouds that drop below 8% opacity to save massive GPU fillrate.
      let isVisible = true;
      const opacityThreshold = isMobile ? 0.08 : 0.005;
      if (quadOpacity <= opacityThreshold) {
        isVisible = false;
      }

      if (mesh) {
        if (mesh.visible !== isVisible) {
          mesh.visible = isVisible;
        }
      }

      // Skip uniform/matrix updates if the cloud is completely invisible
      if (!isVisible) continue;

      if (mat) {
        mat.uniforms.uTime.value = time;
        mat.uniforms.uOpacity.value = quadOpacity;
        mat.uniforms.uDensity.value = quadDensity;
        // Update precomputed per-frame constants
        const ds = mat.uniforms.uDriftSpeed.value;
        mat.uniforms.uTDrift.value.set(ds.x * time, ds.y * time);
        mat.uniforms.uTimeSlow1.value = time * 0.02;
        mat.uniforms.uTimeSlow2.value = time * 0.025;
        mat.uniforms.uTimeSlow3.value = time * 0.020;
        mat.uniforms.uTendrilTimeOffset.value.set(time * 0.016, -time * 0.020);
      }

      if (mesh) {
        const relY = config.position[1] - (-20.35);
        const targetX = (config.position[0] * xOffsetMult) * widthFactor;
        const yAdjust = widthFactor < 0.7 ? 0.55 : 0.0;
        const targetY = (baseY + relY + yAdjust);
        const targetScaleX = config.size[0] * scaleMult * Math.max(0.65, widthFactor);
        const targetScaleY = config.size[1] * scaleMult;

        if (Math.abs(mesh.position.x - targetX) > 0.001) {
          mesh.position.x = MathUtils.damp(mesh.position.x, targetX, 18.0, delta);
        }
        if (Math.abs(mesh.position.y - targetY) > 0.001) {
          mesh.position.y = MathUtils.damp(mesh.position.y, targetY, 18.0, delta);
        }
        if (Math.abs(mesh.scale.x - targetScaleX) > 0.001) {
          mesh.scale.x = MathUtils.damp(mesh.scale.x, targetScaleX, 18.0, delta);
        }
        if (Math.abs(mesh.scale.y - targetScaleY) > 0.001) {
          mesh.scale.y = MathUtils.damp(mesh.scale.y, targetScaleY, 18.0, delta);
        }
      }
    }
  });

  return (
    <group>
      {CLOUD_CONFIGS.map((config, index) => {
        const relY = config.position[1] - (-20.35);
        return (
          <mesh
            key={`cinematic-smoke-${index}`}
            ref={(el) => {
              meshRefs.current[index] = el;
            }}
            geometry={geometry}
            material={materials[index]}
            position={[config.position[0], baseY + relY, config.position[2]]}
            scale={[config.size[0], config.size[1], 1]}
            rotation={[-0.15, 0, 0]}
            renderOrder={5}
          />
        );
      })}
    </group>
  );
}

export function Scene06SmokeFloor(props: CinematicSmokeFloorProps) {
  return <CinematicSmokeFloor {...props} />;
}
