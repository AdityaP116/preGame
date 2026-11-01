import { Text, useTexture } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

import { useExperienceStore } from '../../store/useExperienceStore';
import { useDeviceClass } from '../../hooks/useDeviceClass';

/*
 * ==============================================================
 * DELAYED PRIZE TRANSITION
 * ==============================================================
 *
 * The hero enlargement happens first.
 * The logo/dice transition happens later.
 * The prize reveal follows this delayed window.
 *
 * 0.76 -> transition begins
 * 0.92 -> transition fully revealed
 */

const TRANSITION_START = 0.75;
const TRANSITION_END = 1.0;

function getRevealProgress(progress: number) {
  return THREE.MathUtils.smoothstep(
    progress,
    TRANSITION_START,
    TRANSITION_END,
  );
}



/*
 * ==============================================================
 * SUPPLIED GRAND PRIZE ARTWORK
 * ==============================================================
 *
 * Uses the supplied ₹10,00,000 artwork.
 */

function GrandPrizeArtwork({
  texture,
  opacity,
  isMobile,
}: {
  texture: THREE.Texture;
  opacity: number;
  isMobile?: boolean;
}) {
  /*
   * Calibrated sizing: 3.40 on mobile fits completely inside
   * the mobile frustum with zero cropping of the currency symbol or zeroes.
   */
  const width = isMobile ? 3.40 : 6.15;
  const height =
    width * 0.35;

  return (
    <mesh
      renderOrder={31}
    >
      <planeGeometry
        args={[
          width,
          height,
        ]}
      />

      <meshBasicMaterial
        map={
          texture
        }
        color="#ffffff"
        transparent
        opacity={opacity}
        depthTest={false}
        depthWrite={false}
        toneMapped={false}
        side={
          THREE.FrontSide
        }
      />
    </mesh>
  );
}

/*
 * ==============================================================
 * PREMIUM HEADLINE
 * ==============================================================
 *
 * IMPORTANT:
 *
 * This deliberately does NOT use:
 *
 * - remote fonts
 * - external font URLs
 * - custom font loading
 * - custom shader text
 *
 * The existing Drei Text renderer is used directly so the text
 * remains visible and reliable.
 *
 * The premium appearance comes from layered physical text:
 *
 * 1. black grounding shadow
 * 2. deep burgundy extrusion
 * 3. dark crimson extrusion
 * 4. ruby primary face
 * 5. thin hot-red highlight
 */

function PremiumHeadline() {
  const faceMaterial =
    useRef<THREE.MeshPhysicalMaterial>(
      null,
    );

  const highlightMaterial =
    useRef<THREE.MeshBasicMaterial>(
      null,
    );

  useFrame((state) => {
    const time =
      state.clock.getElapsedTime();

    if (
      faceMaterial.current
    ) {
      faceMaterial.current.roughness =
        0.18 +
        Math.sin(
          time * 0.42,
        ) *
        0.018;

      faceMaterial.current.clearcoat =
        0.82 +
        Math.sin(
          time * 0.30,
        ) *
        0.025;

      faceMaterial.current.emissiveIntensity =
        0.10 +
        Math.sin(
          time * 0.55,
        ) *
        0.018;
    }

    if (
      highlightMaterial.current
    ) {
      highlightMaterial.current.opacity =
        0.045 +
        Math.sin(
          time * 0.7,
        ) *
        0.012;
    }
  });

  return null;
}

/*
 * ==============================================================
 * GRAND PRIZE REVEAL
 * ==============================================================
 */

export function preloadPrizeAssets(isMobile = false) {
  if (typeof window === 'undefined') return;
  const path = isMobile
    ? '/assets/brand/grand-prize-transparent-mobile.png'
    : '/assets/brand/grand-prize-transparent.png';
  try {
    const img1 = new Image();
    img1.src = path;
    if (img1.decode) img1.decode().catch(() => {});

    const img2 = new Image();
    img2.src = '/assets/brand/grand-prize-text.png';
    if (img2.decode) img2.decode().catch(() => {});
  } catch {
    // Graceful fallback
  }
}

export function PrizeReveal() {
  const deviceClass = useDeviceClass();
  const isMobile = deviceClass === 'mobile';

  const root =
    useRef<THREE.Group>(null);

  const prize =
    useRef<THREE.Group>(null);

  const headline =
    useRef<THREE.Group>(null);

  const subline =
    useRef<THREE.Group>(null);

  const smoothedProgress =
    useRef(0);

  const wasRendered = useRef(true);
  const isActive = useRef(
    (() => {
      const state = useExperienceStore.getState();
      const idx = state.activeSceneIndex;
      const p2 = state.sceneProgresses[2] ?? 0;
      return idx <= 1 || (idx === 2 && p2 < 0.35);
    })()
  );

  useEffect(() => {
    return useExperienceStore.subscribe((state) => {
      const idx = state.activeSceneIndex;
      const p2 = state.sceneProgresses[2] ?? 0;
      isActive.current = idx <= 1 || (idx === 2 && p2 < 0.35);
    });
  }, []);

  const prizeTexturePath = isMobile
    ? '/assets/brand/grand-prize-transparent-mobile.png'
    : '/assets/brand/grand-prize-transparent.png';
  const grandPrizeTexture = useTexture(prizeTexturePath);

  grandPrizeTexture.colorSpace =
    THREE.SRGBColorSpace;

  grandPrizeTexture.anisotropy = 8;
  grandPrizeTexture.generateMipmaps = true;
  grandPrizeTexture.minFilter = THREE.LinearMipmapLinearFilter;
  grandPrizeTexture.magFilter = THREE.LinearFilter;

  /*
   * ==========================================================
   * SUPPLIED GRAND PRIZE TEXT IMAGE
   * ==========================================================
   *
   * This PNG already has its own alpha/transparency.
   *
   * It is rendered directly.
   *
   * NO:
   * - flood fill
   * - black removal
   * - brightness alpha
   * - custom transparency shader
   */

  const grandPrizeTextTexture =
    useTexture(
      '/assets/brand/grand-prize-text.png',
    );

  grandPrizeTextTexture.colorSpace =
    THREE.SRGBColorSpace;

  grandPrizeTextTexture.anisotropy = 8;
  grandPrizeTextTexture.generateMipmaps = true;
  grandPrizeTextTexture.minFilter = THREE.LinearMipmapLinearFilter;
  grandPrizeTextTexture.magFilter = THREE.LinearFilter;

  useFrame((_, delta) => {
    if (!root.current) {
      return;
    }

    if (!isActive.current) {
      if (root.current.visible) root.current.visible = false;
      wasRendered.current = false;
      return;
    }
    if (!root.current.visible) root.current.visible = true;
    
    const { scrollProgress } = useExperienceStore.getState();

    const dt = wasRendered.current ? delta : 100;
    wasRendered.current = true;

    /*
     * ==========================================================
     * SMOOTH SCROLL PROGRESSION
     * ==========================================================
     */

    smoothedProgress.current =
      THREE.MathUtils.damp(
        smoothedProgress.current,
        THREE.MathUtils.clamp(
          scrollProgress,
          0,
          1,
        ),
        18.0,
        dt,
      );

    const settleProgress =
      THREE.MathUtils.smoothstep(
        smoothedProgress.current,
        0.65,
        1.0,
      );

    /*
     * ==========================================================
     * MAIN PRIZE SETTLING
     * ==========================================================
     */

    if (
      prize.current
    ) {
      prize.current.scale.setScalar(
        THREE.MathUtils.lerp(
          0.94,
          1.0,
          settleProgress,
        ),
      );

      prize.current.position.set(
        0,
        THREE.MathUtils.lerp(
          0.30,
          0.10,
          settleProgress,
        ),
        THREE.MathUtils.lerp(
          -0.35,
          0,
          settleProgress,
        ),
      );

      prize.current.rotation.y =
        THREE.MathUtils.lerp(
          -0.02,
          0,
          settleProgress,
        );
    }

    /*
     * ==========================================================
     * TOP PREMIUM HEADLINE SETTLING
     * ==========================================================
     */

    if (
      headline.current
    ) {
      headline.current.position.y =
        THREE.MathUtils.lerp(
          0.90,
          1.02,
          settleProgress,
        );
    }

    /*
     * ==========================================================
     * BOTTOM GRAND PRIZE TEXT SETTLING
     * ==========================================================
     */

    if (
      subline.current
    ) {
      const startSublineY = isMobile ? -0.84 : -1.02;
      const targetSublineY = isMobile ? -0.72 : -0.88;
      subline.current.position.y =
        THREE.MathUtils.lerp(
          startSublineY,
          targetSublineY,
          settleProgress,
        );
    }

    /*
     * ==========================================================
     * SCENE 03 TRANSITION EXIT
     * ==========================================================
     * As user scrolls from Scene 02 into Scene 03, the Prize
     * physically lifts upward and exits through the top of the
     * viewport, clearing the stage for the 3D disco ball.
     */
    const p3 =
      useExperienceStore.getState().sceneProgresses[2] ?? 0;

    const exitProgress =
      THREE.MathUtils.smoothstep(p3, 0.0, 0.28);

    if (root.current) {
      root.current.position.y =
        -6.8 + exitProgress * 7.2;
    }
  });

  return (
    <group
      ref={root}
      position={[
        0,
        -6.8,
        0,
      ]}
      renderOrder={30}
    >

      {/* =====================================================
          SUPPLIED ₹10,00,000 IMAGE
          ===================================================== */}

      <group
        ref={prize}
        position={[
          0,
          0.10,
          0,
        ]}
      >
        <GrandPrizeArtwork
          texture={
            grandPrizeTexture
          }
          opacity={1}
          isMobile={isMobile}
        />
      </group>

      {/* =====================================================
          SUPPLIED GRAND PRIZE IMAGE
          ===================================================== */}

      <group
        ref={subline}
        position={[
          0,
          isMobile ? -0.72 : -0.88,
          0,
        ]}
      >
        <mesh
          renderOrder={32}
        >
          {/*
           * Native aspect ratio:
           * approximately 2048 × 682 = 3:1.
           *
           * The PNG's own alpha is used directly.
           */}

          <planeGeometry
            args={[
              isMobile ? 2.15 : 2.95,
              (isMobile ? 2.15 : 2.95) *
              (682 / 2048),
            ]}
          />

          <meshBasicMaterial
            map={
              grandPrizeTextTexture
            }
            color="#ffffff"
            transparent
            opacity={1}
            depthWrite={false}
            depthTest={false}
            toneMapped={false}
            side={
              THREE.DoubleSide
            }
          />
        </mesh>
      </group>
    </group>
  );
}

if (typeof window !== 'undefined') {
  if (window.innerWidth < 768) {
    useTexture.preload('/assets/brand/grand-prize-transparent-mobile.png');
  } else {
    useTexture.preload('/assets/brand/grand-prize-transparent.png');
  }
  useTexture.preload('/assets/brand/grand-prize-text.png');
}