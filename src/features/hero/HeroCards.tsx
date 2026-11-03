import { RoundedBox, useTexture } from '@react-three/drei';
import {
  useFrame,
  useThree,
  type ThreeEvent,
} from '@react-three/fiber';
import {
  useEffect,
  useMemo,
  useRef,
  type MutableRefObject,
} from 'react';
import * as THREE from 'three';

import { useExperienceStore } from '../../store/useExperienceStore';
import { useDeviceClass } from '../../hooks/useDeviceClass';
import { soundManager } from '../../lib/soundManager';

/*
 * ==============================================================
 * PREGAME HERO CARDS — 3D EDITION
 * ==============================================================
 *
 * TOP LEFT:
 *   Joker front
 *   PREGAME back
 *
 * BOTTOM RIGHT:
 *   King front
 *   PREGAME back
 *
 * Each card:
 *   - uses the supplied artwork
 *   - has real 3D thickness
 *   - has rounded outer edges
 *   - has rounded image corners
 *   - has metallic silver sidewalls
 *   - continuously rotates
 *   - rotates opposite to the other card
 *   - accelerates smoothly on touch/pointer hold
 *   - floats subtly
 *   - fades in with the prize transition
 *
 * Cash / particles / prize are completely independent.
 */

/* ================================================================
   TRANSITION
   ================================================================ */

const CARD_FADE_START = 0.76;
const CARD_FADE_END = 0.92;

const CARD_ENTRY_START = 0.05;
const CARD_ENTRY_END = 0.22;
const CARD_ENTRY_OFFSET_Y = -10.5;

/*
 * Right card entry timing is delayed so it enters only after
 * the right die has moved upward and cleared the collision zone.
 */
const RIGHT_CARD_ENTRY_START = 0.26;
const RIGHT_CARD_ENTRY_END = 0.44;


/* ================================================================
   CARD DIMENSIONS
   ================================================================ */

const CARD_WIDTH = 1.12;
const CARD_HEIGHT = 1.68;
const CARD_DEPTH = 0.075;

const IMAGE_WIDTH = 1.045;
const IMAGE_HEIGHT = 1.605;

const CORNER_RADIUS = 0.075;

/* ================================================================
   ROTATION
   ================================================================ */

/*
 * Deliberately slow for a premium floating-card feel.
 */
const BASE_ROTATION_SPEED = 1.3;

/*
 * Touch speed is significantly faster but still smooth.
 */
const TOUCH_ROTATION_SPEED = 10.8;

const ROTATION_RESPONSE = 12.8;

/* ================================================================
   FLOAT / TILT
   ================================================================ */

const FLOAT_AMOUNT = 0.025;
const FLOAT_SPEED = 0.48;

const TILT_X_AMOUNT = 0.014;
const TILT_Z_AMOUNT = 0.018;

/* ================================================================
   CAMERA-SAFE POSITIONING
   ================================================================ */

/*
 * Extra safety around the viewport edges.
 *
 * These do NOT change the card's intended composition.
 * They only prevent the rotating card from crossing the
 * actual Three.js camera boundary.
 */
const SAFE_MARGIN_X = 0.92;
const SAFE_MARGIN_Y = 1.02;

/*
 * Position damping is deliberately gentle so the card never
 * visibly snaps when approaching a camera edge.
 */
const POSITION_RESPONSE = 4.2;

/* ================================================================
   CARD RUNTIME
   ================================================================ */

const cardRuntime = [
  {
    rotationY: 0,
  },
  {
    rotationY: 0,
  },
];

/* ================================================================
   ROUNDED IMAGE GEOMETRY
   ================================================================ */

function createRoundedPlaneGeometry(
  width: number,
  height: number,
  radius: number,
) {
  const halfWidth = width / 2;
  const halfHeight = height / 2;

  const shape = new THREE.Shape();

  shape.moveTo(
    -halfWidth + radius,
    -halfHeight,
  );

  shape.lineTo(
    halfWidth - radius,
    -halfHeight,
  );

  shape.quadraticCurveTo(
    halfWidth,
    -halfHeight,
    halfWidth,
    -halfHeight + radius,
  );

  shape.lineTo(
    halfWidth,
    halfHeight - radius,
  );

  shape.quadraticCurveTo(
    halfWidth,
    halfHeight,
    halfWidth - radius,
    halfHeight,
  );

  shape.lineTo(
    -halfWidth + radius,
    halfHeight,
  );

  shape.quadraticCurveTo(
    -halfWidth,
    halfHeight,
    -halfWidth,
    halfHeight - radius,
  );

  shape.lineTo(
    -halfWidth,
    -halfHeight + radius,
  );

  shape.quadraticCurveTo(
    -halfWidth,
    -halfHeight,
    -halfWidth + radius,
    -halfHeight,
  );

  const geometry =
    new THREE.ShapeGeometry(
      shape,
      6,
    );

  geometry.computeBoundingBox();

  /*
   * ShapeGeometry does not always provide the UV behavior
   * we want for photographic textures, so generate clean
   * normalized UVs from the XY coordinates.
   */

  const position =
    geometry.attributes.position;

  const uv = new Float32Array(
    position.count * 2,
  );

  const minX = -halfWidth;
  const maxX = halfWidth;
  const minY = -halfHeight;
  const maxY = halfHeight;

  for (
    let i = 0;
    i < position.count;
    i += 1
  ) {
    const x =
      position.getX(i);

    const y =
      position.getY(i);

    uv[i * 2] =
      (x - minX) /
      (maxX - minX);

    uv[i * 2 + 1] =
      (y - minY) /
      (maxY - minY);
  }

  geometry.setAttribute(
    'uv',
    new THREE.BufferAttribute(
      uv,
      2,
    ),
  );

  return geometry;
}

/* ================================================================
   IMAGE FACE
   ================================================================ */

function CardImageFace({
  geometry,
  texture,
  position,
  rotation,
  opacity,
  materialRef,
}: {
  geometry: THREE.BufferGeometry;

  texture: THREE.Texture;

  position: [
    number,
    number,
    number,
  ];

  rotation: [
    number,
    number,
    number,
  ];

  opacity: number;

  materialRef: MutableRefObject<
    THREE.MeshStandardMaterial | null
  >;
}) {
  return (
    <mesh
      geometry={geometry}
      position={position}
      rotation={rotation}
      renderOrder={25}
    >
      <meshStandardMaterial
        ref={materialRef}
        map={texture}
        color="#ffffff"
        metalness={0.12}
        roughness={0.24}
        transparent
        opacity={opacity}
        side={THREE.FrontSide}
        depthWrite={false}
        envMapIntensity={1.6}
      />
    </mesh>
  );
}

/* ================================================================
   SINGLE HERO CARD
   ================================================================ */

function HeroCard({
  cardIndex,
  heroPosition,
  prizePosition,
  frontTexture,
  backTexture,
  clockwise,
  initialRotation,
  scale = 1.0,
  entryStart = CARD_ENTRY_START,
  entryEnd = CARD_ENTRY_END,
}: {
  cardIndex: 0 | 1;

  heroPosition: [
    number,
    number,
    number,
  ];

  prizePosition: [
    number,
    number,
    number,
  ];

  frontTexture: THREE.Texture;

  backTexture: THREE.Texture;

  clockwise: boolean;

  initialRotation: [
    number,
    number,
    number,
  ];

  scale?: number;

  entryStart?: number;

  entryEnd?: number;
}) {
  const deviceClass = useDeviceClass();
  const isMobile = deviceClass === 'mobile';

  const root =
    useRef<THREE.Group>(null);

  const frontMaterial =
    useRef<THREE.MeshStandardMaterial | null>(
      null,
    );

  const backMaterial =
    useRef<THREE.MeshStandardMaterial | null>(
      null,
    );

  const edgeMaterial =
    useRef<THREE.MeshStandardMaterial | null>(
      null,
    );

  const rotationSpeed =
    useRef(
      clockwise
        ? BASE_ROTATION_SPEED
        : -BASE_ROTATION_SPEED,
    );

  const pointerActive =
    useRef(false);

  const elapsed =
    useRef(0);

  const direction =
    clockwise ? 1 : -1;


  /*
   * ============================================================
   * SHARED ROUNDED IMAGE GEOMETRY
   * ============================================================
   */

  const imageGeometry =
    useMemo(
      () =>
        createRoundedPlaneGeometry(
          IMAGE_WIDTH,
          IMAGE_HEIGHT,
          CORNER_RADIUS,
        ),
      [],
    );

  useEffect(() => {
    return () => {
      imageGeometry.dispose();
    };
  }, [imageGeometry]);

  const handlePointerEnter = (
    event: ThreeEvent<PointerEvent>,
  ) => {
    event.stopPropagation();
    soundManager.playCardSlide();
  };

  const handlePointerDown = (
    event: ThreeEvent<PointerEvent>,
  ) => {
    event.stopPropagation();
    pointerActive.current = true;
    soundManager.playCardSnap();
  };

  const handlePointerUp = (
    event: ThreeEvent<PointerEvent>,
  ) => {
    event.stopPropagation();
    pointerActive.current = false;
  };

  const handlePointerCancel = (
    event: ThreeEvent<PointerEvent>,
  ) => {
    event.stopPropagation();
    pointerActive.current = false;
  };

  const handlePointerLeave = () => {
    pointerActive.current = false;
  };

  const wasRendered = useRef(true);
  const isActive = useRef(
    (() => {
      const idx = useExperienceStore.getState().activeSceneIndex;
      return idx === 0 || idx === 1 || idx === 2;
    })()
  );

  useEffect(() => {
    return useExperienceStore.subscribe((state) => {
      const idx = state.activeSceneIndex;
      isActive.current = idx === 0 || idx === 1 || idx === 2;
    });
  }, []);

  /*
   * ============================================================
   * FRAME LOOP
   * ============================================================
   */

  useFrame((state, delta) => {
    if (!root.current) {
      return;
    }

    if (!isActive.current) {
      if (root.current.visible) root.current.visible = false;
      wasRendered.current = false;
      return;
    }
    if (!root.current.visible) root.current.visible = true;
    
    const dt = wasRendered.current ? delta : 100;
    wasRendered.current = true;

    elapsed.current += delta;

    /*
     * ==========================================================
     * SPATIAL TRAVEL & INERTIAL FOLLOW
     * ==========================================================
     *
     * As the user scrolls into the Prize space, the cards follow
     * the descent downward through the continuous cash rain with
     * smooth physical momentum, settling into their Prize positions.
     */

    const scrollProgress =
      useExperienceStore
        .getState()
        .scrollProgress;

    const cardEntryProgress = THREE.MathUtils.clamp(
      (scrollProgress - entryStart) /
      (entryEnd - entryStart),
      0,
      1,
    );

    if (scrollProgress < entryStart) {
      root.current.visible = false;

      root.current.position.set(
        heroPosition[0],
        heroPosition[1] + CARD_ENTRY_OFFSET_Y,
        heroPosition[2],
      );

      return;
    }

    root.current.visible = true;

    const eased =
      scrollProgress *
      scrollProgress *
      (3 - 2 * scrollProgress);

    const targetX =
      THREE.MathUtils.lerp(
        heroPosition[0],
        prizePosition[0],
        eased,
      );

    const floatingY =
      THREE.MathUtils.lerp(
        heroPosition[1],
        prizePosition[1],
        eased,
      ) +
      THREE.MathUtils.lerp(
        CARD_ENTRY_OFFSET_Y,
        0,
        THREE.MathUtils.smoothstep(
          cardEntryProgress,
          0,
          1,
        ),
      ) +
      Math.sin(
        elapsed.current *
        FLOAT_SPEED,
      ) *
      FLOAT_AMOUNT;

    const targetZ =
      THREE.MathUtils.lerp(
        heroPosition[2],
        prizePosition[2],
        eased,
      );

    root.current.position.x =
      THREE.MathUtils.damp(
        root.current.position.x,
        targetX,
        18.0,
        dt,
      );

    const p3 =
      useExperienceStore.getState().sceneProgresses[2] ?? 0;

    const activeSceneIndex =
      useExperienceStore.getState().activeSceneIndex;

    // When cards have exited upward offscreen into Scene 03+, suspend all rotation and draw calls
    if (activeSceneIndex >= 3 || (activeSceneIndex === 2 && p3 >= 0.28)) {
      if (root.current.visible) {
        root.current.visible = false;
      }
      return;
    }

    const cardExitY =
      THREE.MathUtils.smoothstep(p3, 0.0, 0.28) * 7.2;

    root.current.position.y =
      THREE.MathUtils.damp(
        root.current.position.y,
        floatingY + cardExitY,
        18.0,
        dt,
      );

    root.current.position.z =
      THREE.MathUtils.damp(
        root.current.position.z,
        targetZ,
        18.0,
        dt,
      );

    root.current.scale.setScalar(scale);

    /*
     * ==========================================================
     * CONTINUOUS ROTATION & POINTER ACCELERATION
     * ==========================================================
     *
     * Pointer hold smoothly accelerates rotation.
     * Release smoothly decelerates back to base speed.
     * No snapping or reset.
     */

    const targetSpeed =
      direction *
      (
        pointerActive.current
          ? TOUCH_ROTATION_SPEED
          : BASE_ROTATION_SPEED
      );

    /*
     * Smooth responsive acceleration on hold, natural inertial deceleration on release.
     * Never snaps, jumps, teleports, or abruptly halts.
     */
    const response = pointerActive.current ? 8.0 : 2.8;

    rotationSpeed.current =
      THREE.MathUtils.damp(
        rotationSpeed.current,
        targetSpeed,
        response,
        dt,
      );

    root.current.rotation.y +=
      rotationSpeed.current *
      delta;

    cardRuntime[cardIndex]
      .rotationY =
      root.current.rotation.y;

    /*
     * ==========================================================
     * ORGANIC TILT
     * ==========================================================
     */

    root.current.rotation.x =
      initialRotation[0] +
      Math.sin(
        elapsed.current * 0.47,
      ) *
      TILT_X_AMOUNT;

    root.current.rotation.z =
      initialRotation[2] +
      Math.sin(
        elapsed.current * 0.36 +
        cardIndex * Math.PI,
      ) *
      TILT_Z_AMOUNT;

    /*
     * ==========================================================
     * BACKSIDE PROTECTION
     * ==========================================================
     *
     * Never allow both cards to display the shared backside
     * at exactly the same time.
     */

    if (
      backMaterial.current
    ) {
      const thisIsBack =
        Math.cos(
          cardRuntime[
            cardIndex
          ].rotationY,
        ) < 0;

      const otherIndex =
        cardIndex === 0
          ? 1
          : 0;

      const otherIsBack =
        Math.cos(
          cardRuntime[
            otherIndex
          ].rotationY,
        ) < 0;

      const nextMap =
        cardIndex === 1 &&
          thisIsBack &&
          otherIsBack
          ? frontTexture
          : backTexture;

      if (backMaterial.current.map !== nextMap) {
        backMaterial.current.map = nextMap;
        backMaterial.current.needsUpdate = true;
      }
    }

    /*
     * ==========================================================
     * SUBTLE POINTER RESPONSE
     * ==========================================================
     */

    const pointerX =
      state.pointer.x;

    const pointerY =
      state.pointer.y;

    root.current.rotation.x +=
      pointerY * 0.006;

    root.current.rotation.z +=
      pointerX * 0.006;
  });

  return (
    <group
      ref={root}
      position={heroPosition}
      rotation={initialRotation}
      onPointerEnter={
        handlePointerEnter
      }
      onPointerDown={
        handlePointerDown
      }
      onPointerUp={
        handlePointerUp
      }
      onPointerCancel={
        handlePointerCancel
      }
      onPointerLeave={
        handlePointerLeave
      }
    >
      {/* ======================================================
          REAL 3D CARD BODY
          ====================================================== */}

      <RoundedBox
        args={[
          CARD_WIDTH,
          CARD_HEIGHT,
          CARD_DEPTH,
        ]}
        radius={0.065}
        smoothness={isMobile ? 4 : 10}
        castShadow={!isMobile}
        receiveShadow={!isMobile}
        renderOrder={18}
      >
        <meshStandardMaterial
          ref={edgeMaterial}
          color="#aeb5bd"
          metalness={0.98}
          roughness={0.16}
          envMapIntensity={4}
          transparent={false}
          opacity={1}
        />
      </RoundedBox>

      {/* ======================================================
          FRONT ARTWORK
          ====================================================== */}

      <CardImageFace
        geometry={imageGeometry}
        texture={frontTexture}
        position={[
          0,
          0,
          CARD_DEPTH / 2 +
          0.004,
        ]}
        rotation={[
          0,
          0,
          0,
        ]}
        opacity={1}
        materialRef={
          frontMaterial
        }
      />

      {/* ======================================================
          BACK ARTWORK
          ====================================================== */}

      <CardImageFace
        geometry={imageGeometry}
        texture={backTexture}
        position={[
          0,
          0,
          -CARD_DEPTH / 2 -
          0.004,
        ]}
        rotation={[
          0,
          Math.PI,
          0,
        ]}
        opacity={1}
        materialRef={
          backMaterial
        }
      />

      {/* ======================================================
          SUBTLE CHROME EDGE HIGHLIGHT
          ====================================================== */}

      <RoundedBox
        args={[
          CARD_WIDTH + 0.014,
          CARD_HEIGHT + 0.014,
          CARD_DEPTH + 0.008,
        ]}
        radius={0.07}
        smoothness={10}
        renderOrder={17}
      >
        <meshPhysicalMaterial
          color="#dce1e6"
          metalness={1}
          roughness={0.11}
          clearcoat={1}
          clearcoatRoughness={0.025}
          envMapIntensity={4}
          transparent
          opacity={0.7}
          depthWrite={false}
          side={THREE.BackSide}
        />
      </RoundedBox>
    </group>
  );
}

/* ================================================================
   MAIN HERO CARDS
   ================================================================ */

const MOBILE_CARD_TEXTURE_PATHS = [
  '/assets/images/cards/pregame-card-back-mobile.png',
  '/assets/images/cards/pregame-card-joker-mobile.webp',
  '/assets/images/cards/pregame-card-king-mobile.webp',
] as const;

const DESKTOP_CARD_TEXTURE_PATHS = [
  '/assets/images/cards/pregame-card-back.png',
  '/assets/images/cards/pregame-card-joker.webp',
  '/assets/images/cards/pregame-card-king.webp',
] as const;

// Eagerly warm Drei texture cache so useTexture resolves immediately on mount without suspending
if (typeof window !== 'undefined') {
  const isMobileInitial = window.innerWidth <= 768;
  useTexture.preload(
    isMobileInitial ? [...MOBILE_CARD_TEXTURE_PATHS] : [...DESKTOP_CARD_TEXTURE_PATHS]
  );
}

export function HeroCards() {
  const deviceClass = useDeviceClass();
  const isMobile = deviceClass === 'mobile';
  const cardScale = isMobile ? 0.80 : 1.0;

  const texturePaths = useMemo(
    () => (isMobile ? [...MOBILE_CARD_TEXTURE_PATHS] : [...DESKTOP_CARD_TEXTURE_PATHS]),
    [isMobile],
  );

  const textures = useTexture(texturePaths);

  const backTexture =
    textures[0];

  const jokerTexture =
    textures[1];

  const kingTexture =
    textures[2];

  /* ============================================================
     TEXTURE QUALITY
     ============================================================ */

  backTexture.colorSpace =
    THREE.SRGBColorSpace;

  jokerTexture.colorSpace =
    THREE.SRGBColorSpace;

  kingTexture.colorSpace =
    THREE.SRGBColorSpace;

  backTexture.anisotropy = 8;
  jokerTexture.anisotropy = 8;
  kingTexture.anisotropy = 8;

  backTexture.generateMipmaps = true;
  jokerTexture.generateMipmaps = true;
  kingTexture.generateMipmaps = true;

  backTexture.minFilter = THREE.LinearMipmapLinearFilter;
  jokerTexture.minFilter = THREE.LinearMipmapLinearFilter;
  kingTexture.minFilter = THREE.LinearMipmapLinearFilter;

  backTexture.magFilter = THREE.LinearFilter;
  jokerTexture.magFilter = THREE.LinearFilter;
  kingTexture.magFilter = THREE.LinearFilter;

  return (
    <group>
      {/* ======================================================
          TOP LEFT — JOKER
          Flanks Hero on the left, then follows down to flank
          the ₹10,00,000 Grand Prize.
          CLOCKWISE
          ====================================================== */}

      <HeroCard
        cardIndex={0}
        scale={cardScale}
        heroPosition={
          isMobile
            ? [-1.05, 0.45, 0]
            : [-3.85, 0.35, 0]
        }
        prizePosition={
          isMobile
            ? [-1.35, -5.25, 0]
            : [-3.85, -6.65, 0]
        }
        frontTexture={
          jokerTexture
        }
        backTexture={
          backTexture
        }
        clockwise
        initialRotation={[
          -0.10,
          0,
          -0.20,
        ]}
      />

      {/* ======================================================
          BOTTOM RIGHT — KING
          Flanks Hero on the right, then follows down to flank
          the ₹10,00,000 Grand Prize.
          ANTICLOCKWISE
          ====================================================== */}

      <HeroCard
        cardIndex={1}
        scale={cardScale}
        heroPosition={
          isMobile
            ? [1.05, 1.15, 0]
            : [3.65, 1.35, 0]
        }
        prizePosition={
          isMobile
            ? [1.35, -8.35, 0]
            : [3.65, -5.55, 0]
        }
        frontTexture={
          kingTexture
        }
        backTexture={
          backTexture
        }
        clockwise={false}
        initialRotation={[
          0.11,
          0,
          0.18,
        ]}
        entryStart={RIGHT_CARD_ENTRY_START}
        entryEnd={RIGHT_CARD_ENTRY_END}
      />
    </group>
  );
}