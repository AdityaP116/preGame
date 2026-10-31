import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

import { useExperienceStore } from '../../store/useExperienceStore';
import { useDeviceClass } from '../../hooks/useDeviceClass';

export function HeroCamera() {
  const { camera } = useThree();
  const deviceClass = useDeviceClass();
  const isMobile = deviceClass === 'mobile';

  const lookTarget = useRef(
    new THREE.Vector3(0, 0.35, -0.9),
  );

  const smoothedPointerX = useRef(0);
  const smoothedPointerY = useRef(0);
  const initialized = useRef(false);

  useFrame((state, delta) => {
    // Clamp delta to protect against frame rate anomalies or tab suspension
    const dt = Math.min(delta, 1 / 30);

    const { sceneProgresses, scrollVelocity, scrollProgress } =
      useExperienceStore.getState();

    const p2 = sceneProgresses[2] ?? 0;
    const p3 = sceneProgresses[3] ?? 0;
    const p4 = sceneProgresses[4] ?? 0;
    const p5 = sceneProgresses[5] ?? 0;

    // Smooth pointer interaction with subtle device scaling
    const pointerInfluence = isMobile ? 0.02 : 1.0;
    smoothedPointerX.current = THREE.MathUtils.damp(
      smoothedPointerX.current,
      state.pointer.x * pointerInfluence,
      4.5,
      dt,
    );
    smoothedPointerY.current = THREE.MathUtils.damp(
      smoothedPointerY.current,
      state.pointer.y * pointerInfluence,
      4.5,
      dt,
    );

    const normalizedVelocity = THREE.MathUtils.clamp(
      scrollVelocity / 2.8,
      0,
      1,
    );

    /*
     * SPATIAL CONTINUOUS 6-SCENE CAMERA FLIGHT PATH:
     *
     * Scene 01 (Hero): Y = +1.35
     *   - LookAt: [0, +0.35, -0.9]
     *   - Dominant Subject: PREGAME Hero mark & dice
     *
     * Scene 02 (Prize Reveal): Y = -6.80
     *   - LookAt: [0, -6.80, -0.9]
     *   - Dominant Subject: ₹10,00,000 Grand Prize & cards
     *
     * Scene 03 (What is PREGAME?): Y = -6.80
     *   - LookAt: [0.12, -6.80, -0.9]
     *   - Dominant Subject: 3D Faceted Mirrored Disco Ball & Manifesto
     *
     * Scene 04 (How It Works): Y = -12.20
     *   - LookAt: [0, -12.20, -0.9]
     *   - Dominant Subject: 3D Physical Champagne Bottle & 3 Operational Pillars
     *
     * Scene 05 (Dares / Challenges): Y = -18.00
     *   - LookAt: [0, -18.00, -0.9]
     *   - Dominant Subject: Tactile Dare Cards Reel
     *
     * Scene 06 (Enter / Apply): Y = -20.60
     *   - LookAt: [0, -20.40, -1.0]
     *   - Dominant Subject: Wet Obsidian Platform, Cloud Floor & APPLY NOW Portal
     */

    // 1. Scene 01 -> 02 descent (Hermite smooth curve)
    const easedS1toS2 =
      scrollProgress * scrollProgress * (3 - 2 * scrollProgress);
    const heroToPrizeY = THREE.MathUtils.lerp(1.35, -6.80, easedS1toS2);

    // 2. Scene 03 -> 04 descent (breaching bottle space)
    const easedP4Entry = THREE.MathUtils.smoothstep(p3, 0.0, 0.28);
    // 3. Scene 04 -> 05 descent (exiting bottle space into dare arena)
    const easedP4Exit = THREE.MathUtils.smoothstep(p3, 0.84, 1.0);
    // 4. Scene 05 -> 06 descent (descending onto wet obsidian stage)
    const easedP5Exit = THREE.MathUtils.smoothstep(p4, 0.88, 1.0);
    const easedP6Entry = THREE.MathUtils.smoothstep(p5, 0.0, 0.24);

    const spatialY =
      heroToPrizeY -
      easedP4Entry * 5.40 -
      easedP4Exit * 5.80 -
      easedP5Exit * 1.60 -
      easedP6Entry * 1.00;

    // Lateral camera dolly and framing
    let sceneDollyX = 0;
    if (p2 > 0.01 && p2 < 0.99) {
      // Scene 03: subtle lateral drift framing disco ball & manifesto
      sceneDollyX = -Math.sin(p2 * Math.PI) * 0.22;
    } else if (p3 > 0.01 && p3 < 0.99) {
      // Scene 04: subtle parallax with bottle sweep
      sceneDollyX = (p3 - 0.5) * 0.26;
    } else if (p4 > 0.01 && p4 < 0.99) {
      // Scene 05: subtle drift following horizontal reel momentum
      sceneDollyX = (p4 - 0.5) * 0.22;
    }

    const targetX =
      sceneDollyX + smoothedPointerX.current * 0.12;
    const targetY =
      spatialY + smoothedPointerY.current * 0.06;

    // Depth & Dolly (Z)
    const baseZ = isMobile ? 9.3 : 8.0;

    // Dolly in on Prize (Scene 02) for grand scale
    const prizeDollyIn = easedS1toS2 * (1.0 - easedP4Entry) * 1.4;
    // Pullback in Scene 03 to reveal full party room scale
    const discoPullback =
      THREE.MathUtils.smoothstep(p2, 0.0, 0.35) * (1.0 - easedP4Entry) * 1.5;
    // Dolly in on Champagne Bottle at center hero moment (Scene 04)
    const bottleDollyIn =
      THREE.MathUtils.smoothstep(p3, 0.25, 0.58) *
      (1.0 - THREE.MathUtils.smoothstep(p3, 0.72, 1.0)) *
      1.1;
    // Dolly into Scene 06 climactic entrance portal
    const scene6DollyIn = easedP5Exit * 0.6 + easedP6Entry * 0.7;

    // Dynamic scroll velocity pullback
    const velocityZ = normalizedVelocity * 0.28;

    const targetZ =
      baseZ -
      prizeDollyIn +
      discoPullback -
      bottleDollyIn -
      scene6DollyIn +
      velocityZ;

    // LOOK-AT TARGET CHOREOGRAPHY
    const heroToPrizeLookY = THREE.MathUtils.lerp(0.35, -6.80, easedS1toS2);
    const spatialLookY =
      heroToPrizeLookY -
      easedP4Entry * 5.40 -
      easedP4Exit * 5.80 -
      easedP5Exit * 1.50 -
      easedP6Entry * 0.90;

    let sceneLookX = 0;
    if (p2 > 0.01 && p2 < 0.99) {
      sceneLookX = Math.sin(p2 * Math.PI) * 0.14;
    } else if (p3 > 0.01 && p3 < 0.99) {
      sceneLookX = (p3 - 0.5) * 0.18;
    } else if (p4 > 0.01 && p4 < 0.99) {
      sceneLookX = (p4 - 0.5) * 0.15;
    }

    const targetLookX = sceneLookX + smoothedPointerX.current * 0.03;
    const targetLookY = spatialLookY + smoothedPointerY.current * 0.02;
    const targetLookZ = -0.9;

    /*
     * Buttery, immediate exponential damping:
     * Eliminates sluggish double-lag and provides instant directional reversal.
     */
    camera.position.x = THREE.MathUtils.damp(
      camera.position.x,
      targetX,
      20.0,
      dt,
    );
    camera.position.y = THREE.MathUtils.damp(
      camera.position.y,
      targetY,
      20.0,
      dt,
    );
    camera.position.z = THREE.MathUtils.damp(
      camera.position.z,
      targetZ,
      20.0,
      dt,
    );

    lookTarget.current.x = THREE.MathUtils.damp(
      lookTarget.current.x,
      targetLookX,
      20.0,
      dt,
    );
    lookTarget.current.y = THREE.MathUtils.damp(
      lookTarget.current.y,
      targetLookY,
      20.0,
      dt,
    );
    lookTarget.current.z = THREE.MathUtils.damp(
      lookTarget.current.z,
      targetLookZ,
      20.0,
      dt,
    );

    camera.lookAt(lookTarget.current);

    /*
     * Preserve the initial camera position exactly on
     * the first frame so there is no startup interpolation flash.
     */
    if (!initialized.current) {
      initialized.current = true;

      camera.position.set(targetX, targetY, targetZ);
      lookTarget.current.set(targetLookX, targetLookY, targetLookZ);
      camera.lookAt(lookTarget.current);
    }
  });

  return null;
}