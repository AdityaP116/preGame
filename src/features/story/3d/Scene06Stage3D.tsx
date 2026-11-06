import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { Group, PointLight } from 'three';
import { MathUtils } from 'three';
import { useExperienceStore } from '../../../store/useExperienceStore';
import { Scene06SmokeFloor } from './Scene06SmokeFloor';

/* ==============================================================
 * SCENE 06 — 3D STAGE: WET OBSIDIAN FLOOR, PLATFORM & ENVIRONMENT
 * ==============================================================
 *
 * Implements the physical 3D environment for Scene 06 matching the reference:
 * 1. Stepped architectural dark obsidian platform with glowing red rim
 * 2. Wet black reflective floor with subtle continuous concentric ripples
 * 3. Soft crimson illumination casting realistic reflections on the wet floor
 * 4. Flanking dark obsidian rock monoliths framing the peripheral edges
 * 5. Horizontal entrance travel from RIGHT (+X -> 0) during Scene 05 -> 06 handoff
 */

export function Scene06Stage3D() {
  const { gl, camera } = useThree();
  const compiledRef = useRef(false);
  const groupRef = useRef<Group>(null);
  const portalLightRef = useRef<PointLight>(null);
  const floorLightRef = useRef<PointLight>(null);

  useEffect(() => {
    if (compiledRef.current || !groupRef.current) return;
    let idleId: number | null = null;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    const doCompile = () => {
      if (groupRef.current && !compiledRef.current) {
        try {
          gl.compile(groupRef.current, camera);
          compiledRef.current = true;
        } catch {
          // Graceful fallback
        }
      }
    };

    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      idleId = (window as any).requestIdleCallback(doCompile, { timeout: 1500 });
    } else {
      timerId = setTimeout(doCompile, 200);
    }

    return () => {
      if (idleId !== null && typeof window !== 'undefined' && 'cancelIdleCallback' in window) {
        (window as any).cancelIdleCallback(idleId);
      }
      if (timerId !== null) {
        clearTimeout(timerId);
      }
    };
  }, [gl, camera]);

  useFrame((state) => {
    const { activeSceneIndex, sceneProgresses } = useExperienceStore.getState();
    const p5 = sceneProgresses[4] ?? 0;
    const p6 = sceneProgresses[5] ?? 0;

    /* ============================================================
     * UNIFIED SCENE 05 -> SCENE 06 CONTINUOUS HANDOFF PROGRESS
     * ============================================================ */
    let handoffT = 0;
    if (activeSceneIndex === 4) {
      if (p5 >= 0.88) {
        handoffT = 0.5 * ((p5 - 0.88) / 0.12);
      }
    } else if (activeSceneIndex === 5) {
      if (p6 <= 0.24) {
        handoffT = 0.5 + 0.5 * (p6 / 0.24);
      } else {
        handoffT = 1.0;
      }
    } else if (activeSceneIndex > 5) {
      handoffT = 1.0;
    }

    if (handoffT <= 0.08) {
      if (groupRef.current && groupRef.current.visible) groupRef.current.visible = false;
      return;
    }

    if (groupRef.current && !groupRef.current.visible) groupRef.current.visible = true;

    const easeHandoff = handoffT * handoffT * (3 - 2 * handoffT);
    const enterFactor = MathUtils.smoothstep(easeHandoff, 0.08, 1.0);
    const targetX = (1 - enterFactor) * 7.5;

    if (groupRef.current) {
      groupRef.current.position.x = targetX;
      groupRef.current.visible = true;
    }

    const t = state.clock.getElapsedTime();
    if (portalLightRef.current) {
      portalLightRef.current.intensity = 11 + Math.sin(t * 2.5) * 1.8;
    }
    if (floorLightRef.current) {
      floorLightRef.current.intensity = 8 + Math.cos(t * 2.0) * 1.2;
    }
  });

  const floorY = -21.5;

  return (
    <group ref={groupRef} position={[22, 0, 0]} visible={false}>


      {/* ========================================================
          2. PROCEDURAL VOLUMETRIC LOW-LYING CLOUD / SMOKE FLOOR
          ======================================================== */}
      <Scene06SmokeFloor />



      {/* ========================================================
          3. CRIMSON ILLUMINATION FOR FLOOR REFLECTIONS
          ======================================================== */}
      {/* Downward light illuminating the platform and floor under CTA */}
      <pointLight
        ref={floorLightRef}
        position={[0, -18.6, -0.6]}
        color="#ff1c1c"
        intensity={8}
        distance={9}
        decay={2}
      />

      {/* Volumetric soft red spotlight for specular floor bounce */}
      <spotLight
        position={[0, -17.5, 0.5]}
        target-position={[0, floorY, -1.2]}
        color="#ff2525"
        intensity={14}
        angle={0.65}
        penumbra={0.85}
        distance={7}
        decay={2}
      />


    </group>
  );
}
