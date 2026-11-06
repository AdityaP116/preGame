import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import type { BufferGeometry, Group, Mesh } from 'three';
import {
  CanvasTexture,
  RepeatWrapping,
  ClampToEdgeWrapping,
  LinearMipmapLinearFilter,
  LinearFilter,
  SphereGeometry,
  MathUtils,
} from 'three';
import { useEnvironment } from '@react-three/drei';

import { useExperienceStore } from '../../../store/useExperienceStore';
import { useDeviceClass } from '../../../hooks/useDeviceClass';
import { MOBILE_TARGETS } from '../story.types';

/* ==============================================================
 * SCENE 03 — 3D MIRRORED DISCO BALL
 * ==============================================================
 *
 * Physically believable mirrored disco ball:
 * - Real 3D geometry with faceted mirror tiles (non-indexed + flat shading)
 * - High-specular MeshPhysicalMaterial with metalness & clearcoat
 * - Suspension cap, mounting ring, and ceiling wire
 * - Continuous ambient rotation + velocity acceleration from scroll
 * - Smooth spatial descent/emergence from below viewport
 * - Sparkle facet glints reflecting stage spotlights
 */

function createMirrorTileTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Dark grout background
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, 1024, 512);

    const cols = 90;
    const rows = 45;
    const cellW = 1024 / cols;
    const cellH = 512 / rows;
    const gap = 1.2;

    for (let r = 0; r < rows; r++) {
      // Stagger alternating rows like authentic disco mirror tiles
      const offset = (r % 2) * (cellW * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * cellW + offset + gap;
        const y = r * cellH + gap;
        const w = cellW - gap * 2;
        const h = cellH - gap * 2;

        // Bright silver base to ensure readability even in dark environment
        const brightness = 210 + Math.floor(Math.random() * 45);
        ctx.fillStyle = `rgb(${brightness}, ${brightness}, ${brightness})`;
        ctx.fillRect(x, y, w, h);

        // Strong inner bevel highlight for square tile definition
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.fillRect(x, y, w, 1);
        ctx.fillRect(x, y, 1, h);

        // Strong inner bevel shadow for distinct tile edges
        ctx.fillStyle = 'rgba(15, 15, 15, 0.8)';
        ctx.fillRect(x, y + h - 1, w, 1);
        ctx.fillRect(x + w - 1, y, 1, h);
      }
    }
  }

  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.anisotropy = 8;
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  return texture;
}

let cachedTileTexture: CanvasTexture | null = null;
export function getMirrorTileTexture(): CanvasTexture {
  if (!cachedTileTexture && typeof document !== 'undefined') {
    cachedTileTexture = createMirrorTileTexture();
  }
  return cachedTileTexture!;
}

let cachedDesktopGeometry: BufferGeometry | null = null;
let cachedMobileGeometry: BufferGeometry | null = null;

export function getFacetedGeometry(isMobile: boolean): BufferGeometry {
  if (isMobile) {
    if (!cachedMobileGeometry) {
      const sphere = new SphereGeometry(1.62, 72, 36);
      cachedMobileGeometry = sphere.toNonIndexed();
      cachedMobileGeometry.computeVertexNormals();
      sphere.dispose();
    }
    return cachedMobileGeometry;
  } else {
    if (!cachedDesktopGeometry) {
      const sphere = new SphereGeometry(1.62, 80, 40);
      cachedDesktopGeometry = sphere.toNonIndexed();
      cachedDesktopGeometry.computeVertexNormals();
      sphere.dispose();
    }
    return cachedDesktopGeometry;
  }
}

export function preloadDiscoBallAssets(isMobile = false) {
  if (typeof window === 'undefined') return;
  try {
    useEnvironment.preload({ preset: 'studio' });
    getMirrorTileTexture();
    getFacetedGeometry(isMobile);
  } catch {
    // Graceful fallback in non-standard execution contexts
  }
}

export function DiscoBall() {
  const deviceClass = useDeviceClass();
  const isMobile = deviceClass === 'mobile';

  const rootGroup = useRef<Group>(null);
  const ballMesh = useRef<Mesh>(null);
  const sparklesGroup = useRef<Group>(null);

  const rotationY = useRef(0);
  const rotationSpeed = useRef(0.42);
  const smoothedProgress = useRef(0);
  const smoothedMobileIndex = useRef(0);
  const elapsed = useRef(0);
  const currentScale = useRef(isMobile ? 0.58 : 1.0);
  const wasRendered = useRef(true);
  const isActive = useRef(
    (() => {
      const state = useExperienceStore.getState();
      const idx = state.activeSceneIndex;
      const p1 = state.sceneProgresses[1] ?? 0;
      const p3 = state.sceneProgresses[3] ?? 0;
      return idx === 2 || (idx === 1 && p1 > 0.70) || (idx === 3 && p3 < 0.20);
    })()
  );

  useEffect(() => {
    return useExperienceStore.subscribe((state) => {
      const idx = state.activeSceneIndex;
      const p1 = state.sceneProgresses[1] ?? 0;
      const p3 = state.sceneProgresses[3] ?? 0;
      isActive.current = idx === 2 || (idx === 1 && p1 > 0.70) || (idx === 3 && p3 < 0.20);
    });
  }, [isMobile]);

  // Faceted sphere geometry (cached singleton per device class)
  const facetedGeometry = useMemo(() => getFacetedGeometry(isMobile), [isMobile]);
  const tileTexture = useMemo(() => getMirrorTileTexture(), []);
  const envMap = useEnvironment({ preset: 'studio' });

  useFrame((_, delta) => {
    if (!rootGroup.current) return;

    if (!isActive.current) {
      if (rootGroup.current.visible) rootGroup.current.visible = false;
      wasRendered.current = false;
      return;
    }
    if (!rootGroup.current.visible) rootGroup.current.visible = true;
    
    elapsed.current += delta;
    const time = elapsed.current;

    const { sceneProgresses, scrollVelocity, scene03MobileIndex, storyProgress } = useExperienceStore.getState();

    const dt = wasRendered.current ? delta : 100;
    wasRendered.current = true;

    const p3 = sceneProgresses[2] ?? 0;

    // Immediate, smooth progress interpolation matching camera trajectory
    smoothedProgress.current = MathUtils.damp(
      smoothedProgress.current,
      MathUtils.clamp(p3, 0, 1),
      18.0,
      dt,
    );
    
    // Smooth index-driven progression for mobile swipe navigation
    smoothedMobileIndex.current = MathUtils.damp(
      smoothedMobileIndex.current,
      scene03MobileIndex ?? 0,
      12.0,
      dt,
    );

    const progress = smoothedProgress.current;
    const mobileSlideProgress = smoothedMobileIndex.current / 5.0; // Normalized 0 to 1

    /*
     * SPATIAL CHOREOGRAPHY:
     * - Emerges from below into center/upper frame
     * - On mobile, smoothly ascends from below (-15.5) into frame (-5.6)
     *   during the Scene 02 -> Scene 03 swipe handoff.
     */
    const mobileHandoff = isMobile
      ? MathUtils.clamp((storyProgress - MOBILE_TARGETS[1]) / (MOBILE_TARGETS[2] - MOBILE_TARGETS[1]), 0, 1)
      : 0;
    const easeMobileHandoff = mobileHandoff * mobileHandoff * (3 - 2 * mobileHandoff);

    const entryProgress = isMobile ? easeMobileHandoff : MathUtils.smoothstep(progress, 0.0, 0.28);

    const targetY = isMobile
      ? MathUtils.lerp(-15.5, -5.6, entryProgress)
      : MathUtils.lerp(-15.5, -6.8, entryProgress);

    const targetX = isMobile
      ? MathUtils.lerp(-2.8, 2.8, mobileSlideProgress)
      : MathUtils.lerp(-7, 7, progress);

    const depthCurve = Math.sin((isMobile ? mobileSlideProgress : progress) * Math.PI);
    const targetZ = isMobile
      ? MathUtils.lerp(-4.0, -0.8, depthCurve)
      : MathUtils.lerp(-4.5, 1.8, depthCurve);

    // Organic floating buoyancy while in view
    const floatY = Math.sin(time * 0.85) * 0.065 * entryProgress;
    const floatX = Math.sin(time * 0.6) * 0.04 * entryProgress;

    // Direct, zero-lag position assignment from smooth progress
    rootGroup.current.position.set(
      targetX + floatX,
      targetY + floatY,
      targetZ,
    );

    // Mobile-specific progressive scaling: increases smoothly as it approaches the camera / mid-screen
    const targetScale = isMobile
      ? MathUtils.lerp(0.58, 0.82, depthCurve)
      : 1.0;

    rootGroup.current.scale.setScalar(targetScale);

    /*
     * CONTINUOUS ROTATION & SCROLL VELOCITY ACCELERATION
     */
    const normVel = MathUtils.clamp(scrollVelocity / 4.0, 0, 1);
    const targetSpeed = 0.42 + normVel * 2.8;

    rotationSpeed.current = MathUtils.damp(
      rotationSpeed.current,
      targetSpeed,
      3.5,
      dt,
    );

    rotationY.current += rotationSpeed.current * delta;

    if (ballMesh.current) {
      ballMesh.current.rotation.y = rotationY.current;

      // Subtle organic pendulum wobble around X & Z
      ballMesh.current.rotation.x =
        Math.sin(time * 0.72) * 0.048;
      ballMesh.current.rotation.z =
        Math.cos(time * 0.54) * 0.036;
    }

    // Sparkles subtle counter-rotation and twinkling
    if (sparklesGroup.current) {
      sparklesGroup.current.rotation.y = -rotationY.current * 0.35;
      sparklesGroup.current.scale.setScalar(
        0.96 + Math.sin(time * 2.5) * 0.08,
      );
    }
  });

  return (
    <group ref={rootGroup} position={[0, -15.5, -3.5]}>
      {/* ======================================================
          FACETED MIRRORED SPHERE BODY WITH STUDIO REFLECTIONS
          ====================================================== */}
      <mesh
        ref={ballMesh}
        geometry={facetedGeometry}
        renderOrder={15}
      >
        <meshPhysicalMaterial
          map={tileTexture}
          color="#ffffff"
          metalness={1.0}
          roughness={0.06}
          clearcoat={1.0}
          clearcoatRoughness={0.05}
          reflectivity={1.0}
          envMap={envMap}
          envMapIntensity={2.5}
          flatShading={true}
        />
      </mesh>

      {/* ======================================================
          TOP HANGING HARDWARE (CAP, RING, SUSPENSION WIRE)
          ====================================================== */}
      <group position={[0, 1.62, 0]}>
        {/* Mounting Cap */}
        <mesh position={[0, 0.07, 0]}>
          <cylinderGeometry args={[0.22, 0.28, 0.14, 24]} />
          <meshStandardMaterial
            color="#2e3338"
            metalness={0.95}
            roughness={0.18}
          />
        </mesh>

        {/* Hanging Ring */}
        <mesh position={[0, 0.21, 0]} rotation={[0, 0, 0]}>
          <torusGeometry args={[0.11, 0.024, 16, 24]} />
          <meshStandardMaterial
            color="#7a828a"
            metalness={1.0}
            roughness={0.12}
          />
        </mesh>

        {/* Suspension Wire extending high into ceiling */}
        <mesh position={[0, 5.5, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 11.0, 8]} />
          <meshStandardMaterial
            color="#111111"
            metalness={0.9}
            roughness={0.3}
          />
        </mesh>
      </group>

      {/* ======================================================
          SPECULAR FACET SPARKLE GLINTS
          ====================================================== */}
      <group ref={sparklesGroup}>
        {[
          [-1.5, 0.4, 0.8],
          [1.4, -0.3, 0.9],
          [-0.8, -1.1, 1.2],
          [0.9, 1.2, 0.7],
          [-0.2, 0.8, 1.5],
        ].map(([x, y, z], idx) => (
          <mesh key={idx} position={[x, y, z]}>
            <sphereGeometry args={[0.032, 8, 8]} />
            <meshBasicMaterial
              color={idx % 2 === 0 ? '#ffffff' : '#ffd4d4'}
              transparent
              opacity={0.85}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

