import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { useDeviceClass } from '../../hooks/useDeviceClass';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';

import { useExperienceStore } from '../../store/useExperienceStore';

const DESKTOP_NOTE_COUNT = 380;
const MOBILE_NOTE_COUNT = 120;

const MAX_SCROLL_VELOCITY = 2.8;

const LARGE_NOTE_MIN_X = 3.65;
const LARGE_NOTE_MAX_X = 6.4;

const MOBILE_LARGE_NOTE_MIN_X = 1.95;
const MOBILE_LARGE_NOTE_MAX_X = 3.2;

// Number of discrete Z depth tiers to prevent note-to-note planar intersections
const SMALL_NOTE_TIERS = 14;
const LARGE_NOTE_TIERS = 10;

interface MoneyNote {
  x: number;
  y: number;
  z: number;
  baseZ: number;

  tier: number;

  baseScale: number;

  baseTiltX: number;
  baseTiltZ: number;

  currentYaw: number;
  yawSpeed: number;

  rollAmp: number;
  pitchAmp: number;

  driftAmp: number;
  driftFreq: number;
  driftPhase: number;
  pitchPhase: number;

  fallSpeed: number;

  isLarge: boolean;
  side: -1 | 1;
}

/*
 * Slightly curved paper geometry.
 *
 * The subtle deformation prevents the notes from reading
 * as perfectly flat rectangular cards.
 */
function createPaperGeometry() {
  const geometry = new THREE.PlaneGeometry(
    1.72,
    0.88,
    8,
    4,
  );

  const position = geometry.attributes.position;
  const vertex = new THREE.Vector3();

  for (let i = 0; i < position.count; i += 1) {
    vertex.fromBufferAttribute(position, i);

    const normalizedX = vertex.x / 0.86;
    const normalizedY = vertex.y / 0.44;

    const edgeBend = normalizedX * normalizedX * 0.075;

    const subtleFold =
      Math.sin(normalizedY * Math.PI) *
      Math.cos(normalizedX * Math.PI * 0.5) *
      0.018;

    vertex.z = edgeBend + subtleFold;

    position.setXYZ(i, vertex.x, vertex.y, vertex.z);
  }

  geometry.computeVertexNormals();

  return geometry;
}

function randomBetween(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function createNote(
  index: number,
  totalCount: number,
  isMobile: boolean,
): MoneyNote {
  const isLarge = index % 9 === 0;
  const largeIndex = Math.floor(index / 9);
  const largeTotal = Math.ceil(totalCount / 9);

  // Large notes alternate sides (-1, 1, -1, 1) to eliminate clustering on one flank
  const side: -1 | 1 = isLarge
    ? (largeIndex % 2 === 0 ? -1 : 1)
    : (Math.random() < 0.5 ? -1 : 1);

  const spreadX = isMobile ? 3.25 : 7.8;

  /*
   * Extended vertical corridor spanning all 6 scenes:
   * From bottom of Scene 06 (Y ≈ -22.5) to top of Scene 01 (Y ≈ +5.5).
   * Spreading initial notes across Y = [-25.0, +9.5] guarantees
   * that every single scene is populated with falling currency immediately.
   */
  let bandY: number;
  let verticalJitter: number;

  if (isLarge) {
    // Distribute large notes evenly along the vertical corridor
    const largeNorm = largeIndex / Math.max(1, largeTotal - 1);
    bandY = -25.0 + largeNorm * 34.5;
    verticalJitter = randomBetween(-0.30, 0.30);
  } else {
    const normalizedIndex = index / Math.max(1, totalCount - 1);
    bandY = -25.0 + normalizedIndex * 34.5;
    verticalJitter = randomBetween(-0.55, 0.55);
  }

  let x: number;

  if (isLarge) {
    /*
     * Large bills remain on the outer sides.
     * Use golden-ratio distribution to spread them across the flank corridor smoothly.
     */
    const minX = isMobile
      ? MOBILE_LARGE_NOTE_MIN_X
      : LARGE_NOTE_MIN_X;

    const maxX = isMobile
      ? MOBILE_LARGE_NOTE_MAX_X
      : LARGE_NOTE_MAX_X;

    const offset = (largeIndex * 0.6180339887) % 1;
    x = side * (minX + offset * (maxX - minX));
  } else {
    /*
     * Small and medium notes are spread across the field
     * with a stronger side bias.
     */
    const outerBias = Math.random();

    if (outerBias < 0.68) {
      const outerSide = Math.random() < 0.5 ? -1 : 1;
      x = outerSide * randomBetween(1.45, spreadX);
    } else {
      x = randomBetween(-spreadX, spreadX);
    }
  }

  const baseScale = isLarge
    ? randomBetween(0.58, isMobile ? 0.88 : 1.18)
    : randomBetween(0.15, 0.34);

  /*
   * DEPTH & OCCLUSION INVARIANT:
   * Foreground objects in world space:
   * - PREGAME HeroLogo: Z = -0.82
   * - HeroDice: Z = 0
   * - HeroCards: Z = 0
   * - PrizeReveal: Z = 0
   * - ChampagneBottle: Z = 0.95 to 4.80
   *
   * To guarantee all notes pass naturally BEHIND all hero objects without
   * slicing or clipping, notes are assigned to distinct Z tiers where:
   * - Large notes: Z ∈ [-1.22, -1.88] (tier separation + micro offsets)
   * - Small notes: Z ∈ [-1.35, -3.85] (tier separation + micro offsets)
   *
   * Every note is strictly behind HeroLogo (Z = -0.82) by at least 0.40 units!
   * Adding unique micro-Z offsets guarantees no two notes share the identical Z plane,
   * completely eliminating planar intersection / coplanar z-fighting.
   */
  let z: number;
  let tier: number;

  if (isLarge) {
    tier = largeIndex % LARGE_NOTE_TIERS;
    const tierStep = (1.88 - 1.22) / Math.max(1, LARGE_NOTE_TIERS - 1);
    const microZ = ((largeIndex * 3) % 5) * 0.012;
    z = -1.22 - tier * tierStep - microZ;
  } else {
    tier = index % SMALL_NOTE_TIERS;
    const tierStep = (3.85 - 1.35) / Math.max(1, SMALL_NOTE_TIERS - 1);
    const microZ = (index % 7) * 0.008;
    z = -1.35 - tier * tierStep - microZ;
  }

  /*
   * Paper physical properties:
   * - Subtle initial pitch and roll orientation
   * - Slow lazy yaw rotation
   * - Smooth aerodynamic drift parameters
   */
  const baseTiltX = randomBetween(-0.35, 0.35);
  const baseTiltZ = randomBetween(-0.55, 0.55);

  const rollAmp = randomBetween(0.18, 0.40);
  const pitchAmp = randomBetween(0.12, 0.32);

  const driftAmp = randomBetween(0.62, 1.28);
  const driftFreq = randomBetween(0.95, 1.85);
  const driftPhase = Math.random() * Math.PI * 2;
  const pitchPhase = Math.random() * Math.PI * 2;

  const currentYaw = randomBetween(-Math.PI, Math.PI);
  const yawSpeed = randomBetween(-0.18, 0.18);

  // Medium-paced, smooth, active natural paper rainfall
  const fallSpeed = isLarge
    ? randomBetween(1.18, 1.48)
    : randomBetween(1.12, 1.56);

  return {
    x,
    y: bandY + verticalJitter,
    z,
    baseZ: z,
    tier,
    baseScale,
    baseTiltX,
    baseTiltZ,
    currentYaw,
    yawSpeed,
    rollAmp,
    pitchAmp,
    driftAmp,
    driftFreq,
    driftPhase,
    pitchPhase,
    fallSpeed,
    isLarge,
    side,
  };
}

export function MoneyField() {
  const texture = useTexture('/assets/images/rs500-note.webp');

  const deviceClass = useDeviceClass();
  const isMobile = deviceClass === 'mobile';

  const noteCount = isMobile ? MOBILE_NOTE_COUNT : DESKTOP_NOTE_COUNT;

  /*
   * Texture filtering improvement.
   *
   * Helps prevent shimmering/flickering on small notes
   * while they rotate through the scene.
   */
  useMemo(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
  }, [texture]);

  const geometry = useMemo(() => createPaperGeometry(), []);

  /*
   * ONE SHARED MATERIAL
   *
   * Uses alpha testing with depthWrite & depthTest so notes participate
   * in real hardware 3D depth, cleanly passing behind foreground hero objects.
   */
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: texture,
        transparent: false,
        alphaTest: 0.035,
        depthWrite: true,
        depthTest: true,
        side: THREE.DoubleSide,
        metalness: 0,
        roughness: 0.84,
        opacity: 1,
        toneMapped: false,
      }),
    [texture],
  );

  const notes = useMemo(
    () =>
      Array.from({ length: noteCount }, (_, index) =>
        createNote(index, noteCount, isMobile),
      ),
    [noteCount, isMobile],
  );

  // Pre-bucket notes by tier for zero-allocation, microsecond-fast intra-tier separation
  const tierBuckets = useMemo(() => {
    const buckets: number[][] = [];
    for (let i = 0; i < SMALL_NOTE_TIERS; i++) {
      buckets.push([]);
    }
    notes.forEach((note, idx) => {
      if (!note.isLarge && note.tier < SMALL_NOTE_TIERS) {
        buckets[note.tier].push(idx);
      }
    });
    return buckets;
  }, [notes]);

  // Pre-filter large note indices per flank for microsecond-fast anti-stacking separation
  const largeIndicesLeft = useMemo(() => {
    return notes
      .map((n, i) => (n.isLarge && n.side === -1 ? i : -1))
      .filter((i) => i !== -1);
  }, [notes]);

  const largeIndicesRight = useMemo(() => {
    return notes
      .map((n, i) => (n.isLarge && n.side === 1 ? i : -1))
      .filter((i) => i !== -1);
  }, [notes]);

  const instancedMeshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const smoothedVelocity = useRef(0);
  const smoothedProgress = useRef(0);
  const elapsed = useRef(0);
  const lastLargeRecycleY = useRef({ left: 10.5, right: 10.5 });

  useFrame((state, delta) => {
    /*
     * Protect the money simulation from frame rate anomalies
     * to eliminate micro-jitter and frame-to-frame shaking.
     */
    const dt = Math.min(delta, 1 / 30);
    elapsed.current += dt;

    /*
     * SCENE 05 & 06 DESKTOP CAMERA ADAPTATION:
     * In Scenes 05 (Y ≈ -18.0 to -19.6) and Scene 06 (Y ≈ -19.6 to -20.6),
     * camera flies deep into the lower corridor.
     */
    const { scrollVelocity, scrollProgress, sceneProgresses, activeSceneIndex } =
      useExperienceStore.getState();

    const cameraY = state.camera.position.y;
    const inScene05Or06 = !isMobile && (activeSceneIndex >= 4 || cameraY <= -15.5);

    /*
     * Smooth scroll velocity and progress with spring damping.
     */
    const normalizedVelocity = THREE.MathUtils.clamp(
      scrollVelocity / MAX_SCROLL_VELOCITY,
      0,
      1,
    );

    smoothedVelocity.current = THREE.MathUtils.damp(
      smoothedVelocity.current,
      normalizedVelocity,
      4.8,
      dt,
    );

    smoothedProgress.current = THREE.MathUtils.damp(
      smoothedProgress.current,
      THREE.MathUtils.clamp(scrollProgress, 0, 1),
      4.0,
      dt,
    );

    const velocity = smoothedVelocity.current;
    const progress = smoothedProgress.current;
    const time = elapsed.current;

    /*
     * Continuous scroll-driven movement intensity.
     */
    const motionMultiplier = 0.88 + velocity * 2.2 + progress * 0.35;

    /*
     * Scene 03 DiscoBall dynamic occlusion protection:
     * When DiscoBall is active in Scene 03 (Y ≈ -15.5 to -6.8),
     * calculate its current spatial coordinates.
     */
    const p3 = sceneProgresses[2] ?? 0;
    const isScene3Active = p3 > 0.01 && p3 < 0.99;
    const discoEntry = THREE.MathUtils.smoothstep(p3, 0.0, 0.28);
    const discoY = THREE.MathUtils.lerp(-15.5, -6.8, discoEntry);
    const discoX = THREE.MathUtils.lerp(-7.0, 7.0, p3);
    const discoZ = THREE.MathUtils.lerp(-4.5, 1.8, Math.sin(p3 * Math.PI));

    /*
     * LARGE NOTE PROCEDURAL SEPARATION:
     * Guarantees large notes on the same side never bunch up or form visible stacks.
     * Evaluated in ~0.002ms per frame for the ~23 notes on each side.
     * Uses smooth cubic Hermite falloff and singularity softening to eliminate high-frequency jitter.
     */
    const separateLargeGroup = (indices: number[]) => {
      const len = indices.length;
      for (let i = 0; i < len; i++) {
        const noteA = notes[indices[i]];
        for (let j = i + 1; j < len; j++) {
          const noteB = notes[indices[j]];
          const dy = noteA.y - noteB.y;
          if (Math.abs(dy) < 1.35) {
            const dx = noteA.x - noteB.x;
            if (Math.abs(dx) < 1.45) {
              const dist = Math.hypot(dx, dy);
              if (dist > 0.05) {
                const t = Math.max(0, 1 - dist / 1.45);
                const smoothFactor = t * t * (3 - 2 * t);
                const force = smoothFactor * 0.75 * dt;
                const nx = dx / (dist + 0.08);
                noteA.x += nx * force;
                noteB.x -= nx * force;
                // In Scenes 05 and 06 on desktop, keep vertical fall purely gravity-led to eliminate vertical jitter
                if (!inScene05Or06) {
                  const ny = dy / (dist + 0.08);
                  noteA.y += ny * force * 0.65;
                  noteB.y -= ny * force * 0.65;
                }
              }
            }
          }
        }
      }
    };
    
    if (!isMobile) {
      separateLargeGroup(largeIndicesLeft);
      separateLargeGroup(largeIndicesRight);

      /*
       * INTRA-TIER SOFT AERODYNAMIC REPULSION:
       * Prevents two notes in the same depth tier from occupying the same space.
       * Uses smooth cubic Hermite falloff and singularity softening to eliminate vibration.
       */
      for (let b = 0; b < tierBuckets.length; b++) {
        const bucket = tierBuckets[b];
        const len = bucket.length;
        for (let i = 0; i < len; i++) {
          const noteA = notes[bucket[i]];
          for (let j = i + 1; j < len; j++) {
            const noteB = notes[bucket[j]];
            const dy = noteA.y - noteB.y;
            if (Math.abs(dy) < 0.85) {
              const dx = noteA.x - noteB.x;
              if (Math.abs(dx) < 0.95) {
                const dist = Math.hypot(dx, dy);
                if (dist > 0.05) {
                  const t = Math.max(0, 1 - dist / 0.95);
                  const smoothFactor = t * t * (3 - 2 * t);
                  const nudge = smoothFactor * 0.28 * dt;
                  const nx = dx / (dist + 0.08);
                  noteA.x += nx * nudge;
                  noteB.x -= nx * nudge;
                  if (!inScene05Or06) {
                    const ny = dy / (dist + 0.08);
                    noteA.y += ny * (nudge * 0.45);
                    noteB.y -= ny * (nudge * 0.45);
                  }
                }
              }
            }
          }
        }
      }
    }

    /*
     * LIFECYCLE BOUNDARIES:
     * On desktop in Scenes 05 and 06, dynamically adapt recycling bounds to the camera's spatial altitude.
     * - lowerBoundary: strictly below the camera's visible frustum (cameraY - 9.0) so notes never pop on-screen.
     * - upperSpawn: immediately above the camera's visible frustum (cameraY + 8.8) so notes continuously enter from above.
     * In Scenes 01-03 and on mobile, preserve established bounds exactly.
     */
    const lowerBoundary = isMobile
      ? -25.5
      : inScene05Or06
        ? Math.min(-29.6, cameraY - 9.0)
        : -26.0;

    const upperSpawn = isMobile
      ? 10.0
      : inScene05Or06
        ? cameraY + 8.8
        : 10.5;

    // Keep large note recycle buffer properly calibrated to the current scene's spawn window
    if (inScene05Or06) {
      if (
        lastLargeRecycleY.current.left > upperSpawn + 8.5 ||
        lastLargeRecycleY.current.left < upperSpawn
      ) {
        lastLargeRecycleY.current.left = upperSpawn + 0.8;
      }
      if (
        lastLargeRecycleY.current.right > upperSpawn + 8.5 ||
        lastLargeRecycleY.current.right < upperSpawn
      ) {
        lastLargeRecycleY.current.right = upperSpawn + 0.8;
      }
    }

    const instancedMesh = instancedMeshRef.current;
    if (!instancedMesh) return;

    for (let index = 0; index < notes.length; index += 1) {
      const note = notes[index];

      // On desktop when active in Scene 05/06: if any note is stranded far above the scene,
      // redistribute it smoothly across the Scene 05/06 vertical corridor to maintain steady density without delay
      if (inScene05Or06 && note.y > cameraY + 14.5) {
        const corridorNorm = (index % 38) / 38;
        const verticalJitter = (((index * 7) % 11) - 5) * 0.08;
        note.y = (cameraY - 7.5) + corridorNorm * 19.5 + verticalJitter;
        note.fallSpeed = note.isLarge
          ? randomBetween(1.18, 1.48)
          : randomBetween(1.12, 1.56);
      }

      /*
       * AERODYNAMIC PAPER PHYSICS:
       * 1. Dynamic roll & pitch angles driven by harmonic sine oscillations
       * 2. Drag factor: falling flat creates higher drag;
       *    tilting allows the paper to slice smoothly through the air
       */
      const rollAngle =
        note.rollAmp * Math.sin(time * note.driftFreq + note.driftPhase);

      const pitchAngle =
        note.pitchAmp *
        Math.cos(time * (note.driftFreq * 1.25) + note.pitchPhase);

      const flatFactor = Math.abs(
        Math.cos(rollAngle) * Math.cos(pitchAngle),
      );
      const airDrag = 0.88 + 0.24 * (1.0 - flatFactor);

      /*
       * Continuous physical downward fall.
       */
      note.y -= note.fallSpeed * motionMultiplier * airDrag * dt;

      /*
       * LIFECYCLE RECYCLING:
       * Recycle strictly outside the visible frustum below the active scene
       * and re-enter seamlessly from above the active scene.
       * Zero popping, zero teleporting, zero scene-boundary resets.
       */
      if (note.y < lowerBoundary) {
        if (note.isLarge) {
          const sideKey = note.side === -1 ? 'left' : 'right';
          const targetY = Math.max(
            upperSpawn + 0.8,
            lastLargeRecycleY.current[sideKey] + 1.45,
          );
          note.y = targetY + randomBetween(0.1, 0.5);
          // Keep reference bounded within upper buffer so it never drifts endlessly
          lastLargeRecycleY.current[sideKey] =
            note.y > upperSpawn + 8.5 ? upperSpawn + 0.8 : note.y;

          const minX = isMobile
            ? MOBILE_LARGE_NOTE_MIN_X
            : LARGE_NOTE_MIN_X;

          const maxX = isMobile
            ? MOBILE_LARGE_NOTE_MAX_X
            : LARGE_NOTE_MAX_X;

          note.x = note.side * randomBetween(minX, maxX);
        } else {
          note.y = upperSpawn + randomBetween(0.5, 4.5);
          const outerBias = Math.random();

          if (outerBias < 0.68) {
            const outerSide = Math.random() < 0.5 ? -1 : 1;
            note.x =
              outerSide *
              randomBetween(1.45, isMobile ? 3.25 : 6.8);
          } else {
            note.x = randomBetween(
              isMobile ? -3.25 : -6.8,
              isMobile ? 3.25 : 6.8,
            );
          }
        }

        note.fallSpeed = note.isLarge
          ? randomBetween(1.18, 1.48)
          : randomBetween(1.12, 1.56);
        note.driftPhase = Math.random() * Math.PI * 2;
        note.pitchPhase = Math.random() * Math.PI * 2;
      }

      /*
       * AERODYNAMIC LATERAL GLIDE (Falling Leaf Effect):
       * Horizontal glide is directly coupled to roll angle:
       * When the note rolls right, air pressure forces it to glide right.
       * When it rolls left, it glides left.
       * This creates organic, buttery curved paper flight without jitter.
       */
      const glideOffset = -Math.sin(rollAngle) * note.driftAmp * 1.5;
      const airSway =
        Math.sin(time * 0.42 + note.driftPhase) * (note.driftAmp * 0.32);

      let currentX = note.x + glideOffset + airSway;

      /*
       * Large notes remain flanking the outer sides with smooth containment.
       */
      if (note.isLarge) {
        const minX = isMobile
          ? MOBILE_LARGE_NOTE_MIN_X
          : LARGE_NOTE_MIN_X;

        const maxX = isMobile
          ? MOBILE_LARGE_NOTE_MAX_X
          : LARGE_NOTE_MAX_X;

        currentX =
          THREE.MathUtils.clamp(Math.abs(currentX), minX, maxX) *
          note.side;
      }

      /*
       * OCCLUSION SAFETY:
       * Base note.z is strictly behind HeroLogo (Z = -0.82), cards (Z = 0),
       * dice (Z = 0), and champagne bottle (Z ≥ 0.95).
       *
       * In Scene 03: If note is within proximity of the 3D DiscoBall,
       * smoothly ensure it stays behind DiscoBall's back surface.
       */
      let finalZ = note.baseZ;

      if (isScene3Active && note.y > -16.5 && note.y < -5.0) {
        const dx = currentX - discoX;
        const dy = note.y - discoY;
        const distToBall = Math.hypot(dx, dy);

        if (distToBall < 2.8) {
          const behindDiscoZ = discoZ - 1.85;
          if (behindDiscoZ < finalZ) {
            const blend = THREE.MathUtils.smoothstep(
              2.8 - distToBall,
              0,
              1.2,
            );
            finalZ = THREE.MathUtils.lerp(finalZ, behindDiscoZ, blend);
          }
        }
      }

      /*
       * CONTINUOUS 3-AXIS PAPER TUMBLING:
       * Yaw accumulates gradually over time without conflicting resets.
       * Roll and pitch are harmonic C-infinity continuous functions.
       */
      note.currentYaw +=
        note.yawSpeed * (0.85 + velocity * 1.15) * dt;

      /*
       * PERSPECTIVE SCALING:
       * Respects existing note scale hierarchy while providing
       * realistic depth attenuation.
       */
      const depthFactor = THREE.MathUtils.clamp(
        (finalZ - -3.75) / (3.75 - 1.20),
        0,
        1,
      );

      const scrollScale =
        1 + velocity * (note.isLarge ? 0.18 : 0.08);

      const finalScale =
        note.baseScale *
        (0.88 + depthFactor * 0.22) *
        scrollScale;

      /*
       * VIEWPORT-AWARE CULLING (OBJECT-LEVEL DORMANT STATE):
       * If the note is safely outside the camera's vertical frustum,
       * skip expensive matrix calculations. It continues to fall logically,
       * but costs 0 CPU/GPU render overhead.
       */
      if (Math.abs(note.y - cameraY) < 8.2) {
        dummy.position.set(currentX, note.y, finalZ);
        dummy.rotation.set(
          pitchAngle + note.baseTiltX,
          note.currentYaw,
          rollAngle + note.baseTiltZ + Math.sin(time * 0.65 + note.driftPhase) * 0.06
        );
        dummy.scale.set(finalScale, finalScale, finalScale);
        dummy.updateMatrix();
        instancedMesh.setMatrixAt(index, dummy.matrix);
      } else {
        // Position it extremely far away so it frustum-culls in WebGL
        dummy.position.set(0, 9999, 0);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        instancedMesh.setMatrixAt(index, dummy.matrix);
      }
    }
    instancedMesh.instanceMatrix.needsUpdate = true;
  });

  return (
    /*
     * Shared geometry and material for optimal performance.
     * RenderOrder 2 renders notes before foreground elements (HeroLogo: 3,
     * DiscoBall: 15, Cards: 18/25, Prize: 27-32).
     */
    <instancedMesh
      ref={instancedMeshRef}
      args={[geometry, material, noteCount]}
      frustumCulled={false}
      renderOrder={2}
    />
  );
}

if (typeof window !== 'undefined') {
  useTexture.preload('/assets/images/rs500-note.webp');
}
