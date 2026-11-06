import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group, MeshStandardMaterial } from 'three';
import { MathUtils } from 'three';

import { useExperienceStore } from '../../store/useExperienceStore';
import { ReflectiveFloor } from '../world/ReflectiveFloor';
import { CinematicSmokeFloor } from '../story/3d/Scene06SmokeFloor';

export function HeroEnvironment() {
  const floorGroup =
    useRef<Group>(null);
  const rearWallMatRef =
    useRef<MeshStandardMaterial>(null);

  useFrame((_, delta) => {
    if (!floorGroup.current) {
      return;
    }

    const dt = Math.min(delta, 1 / 30);

    const { scrollProgress, sceneProgresses, activeSceneIndex } =
      useExperienceStore.getState();

    const p3 = sceneProgresses[2] ?? 0;
    const p4 = sceneProgresses[3] ?? 0;
    const p5 = sceneProgresses[4] ?? 0;
    const p6 = sceneProgresses[5] ?? 0;

    if (rearWallMatRef.current) {
      let wallOpacity = 1;
      if (activeSceneIndex === 2 && p3 > 0.90) {
        wallOpacity = 1 - (p3 - 0.90) / 0.10;
      } else if (activeSceneIndex === 3) {
        wallOpacity = p4 > 0.90 ? (p4 - 0.90) / 0.10 : 0;
      } else if (activeSceneIndex === 4) {
        wallOpacity = Math.min(1, p5 / 0.16);
      }
      rearWallMatRef.current.opacity = wallOpacity;
      rearWallMatRef.current.visible = wallOpacity > 0.005;
    }

    const eased =
      scrollProgress *
      scrollProgress *
      (3 - 2 * scrollProgress);

    const easedP3 =
      p3 *
      p3 *
      (3 - 2 * p3);

    const easedP4Exit = MathUtils.smoothstep(p4, 0.88, 1.0);
    const easedP5Exit = MathUtils.smoothstep(p5, 0.88, 1.0);
    const easedP6Entry = MathUtils.smoothstep(p6, 0.0, 0.24);

    /*
     * SPATIAL CONTINUITY:
     * Ground smoke plane smoothly descends with camera flight path:
     * Hero level (0) -> Prize level (-6.8) -> Scene 03/04 Villa Party & Mechanics (-14.2)
     * -> Scene 05 Dares (-18.8) -> Scene 06 Platform (-21.5).
     */
    const heroToPrizeFloorY =
      MathUtils.lerp(
        0,
        -6.8,
        eased,
      );

    const prizeToP3FloorY =
      MathUtils.lerp(
        heroToPrizeFloorY,
        -14.2,
        easedP3,
      );

    const daresFloorY =
      MathUtils.lerp(
        prizeToP3FloorY,
        -18.8,
        easedP4Exit,
      );

    const finalTargetFloorY =
      MathUtils.lerp(
        daresFloorY,
        -21.5,
        Math.max(easedP5Exit, easedP6Entry),
      );

    floorGroup.current.position.y =
      MathUtils.damp(
        floorGroup.current.position.y,
        finalTargetFloorY,
        20.0,
        dt,
      );
  });

  return (
    <group>
      {/* ======================================================
          CONTINUOUS LOW-LYING CINEMATIC SMOKE FLOOR
          ====================================================== */}
      <group ref={floorGroup}>
        {/* Existing reflective hero floor */}
        <ReflectiveFloor />
        {/* Replaced grey circular disc/stage with approved cinematic low-lying smoke floor */}
        <CinematicSmokeFloor
          baseY={-0.3}
          mode="shared"
        />
      </group>

      {/* Deep rear wall covering full vertical corridor */}
      <mesh position={[0, -8.5, -8]}>
        <planeGeometry args={[44, 46]} />

        <meshStandardMaterial
          ref={rearWallMatRef}
          color="#030303"
          metalness={0.18}
          roughness={0.9}
          transparent
        />
      </mesh>

      {/* Left architectural pillar */}
      <RoundedBox
        args={[
          0.24,
          5.4,
          0.34,
        ]}
        radius={0.04}
        smoothness={5}
        position={[
          -5.15,
          1.45,
          -4.2,
        ]}
        rotation={[
          0,
          0.035,
          -0.018,
        ]}
      >
        <meshStandardMaterial
          color="#0a0a0a"
          metalness={0.84}
          roughness={0.24}
        />
      </RoundedBox>

      {/* Right architectural pillar */}
      <RoundedBox
        args={[
          0.24,
          5.1,
          0.34,
        ]}
        radius={0.04}
        smoothness={5}
        position={[
          5.15,
          1.25,
          -4.1,
        ]}
        rotation={[
          0,
          -0.035,
          0.018,
        ]}
      >
        <meshStandardMaterial
          color="#0a0a0a"
          metalness={0.84}
          roughness={0.24}
        />
      </RoundedBox>
    </group>
  );
}