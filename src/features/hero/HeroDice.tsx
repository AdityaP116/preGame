import { RoundedBox } from '@react-three/drei';
import {
  useFrame,
  type ThreeEvent,
} from '@react-three/fiber';
import {
  useRef,
  useState,
  useEffect,
  useMemo,
} from 'react';
import * as THREE from 'three';

import { useDeviceClass } from '../../hooks/useDeviceClass';
import { useExperienceStore } from '../../store/useExperienceStore';
import { soundManager } from '../../lib/soundManager';

type FaceName =
  | 'front'
  | 'back'
  | 'right'
  | 'left'
  | 'top'
  | 'bottom';

interface DieProps {
  position: [
    number,
    number,
    number,
  ];

  scale: number;

  rotation: [
    number,
    number,
    number,
  ];

  values: Record<
    FaceName,
    number
  >;
}

const pipOffset = 0.19;
const faceOffset = 0.505;

const layouts: Record<
  number,
  [number, number][]
> = {
  1: [
    [0, 0],
  ],

  2: [
    [
      -pipOffset,
      pipOffset,
    ],
    [
      pipOffset,
      -pipOffset,
    ],
  ],

  3: [
    [
      -pipOffset,
      pipOffset,
    ],
    [0, 0],
    [
      pipOffset,
      -pipOffset,
    ],
  ],

  4: [
    [
      -pipOffset,
      -pipOffset,
    ],
    [
      -pipOffset,
      pipOffset,
    ],
    [
      pipOffset,
      -pipOffset,
    ],
    [
      pipOffset,
      pipOffset,
    ],
  ],

  5: [
    [
      -pipOffset,
      -pipOffset,
    ],
    [
      -pipOffset,
      pipOffset,
    ],
    [0, 0],
    [
      pipOffset,
      -pipOffset,
    ],
    [
      pipOffset,
      pipOffset,
    ],
  ],

  6: [
    [
      -pipOffset,
      -pipOffset,
    ],
    [
      -pipOffset,
      0,
    ],
    [
      -pipOffset,
      pipOffset,
    ],
    [
      pipOffset,
      -pipOffset,
    ],
    [
      pipOffset,
      0,
    ],
    [
      pipOffset,
      pipOffset,
    ],
  ],
};

const sharedMobilePipGeom = new THREE.SphereGeometry(0.09, 20, 16);
const sharedDesktopPipGeom = new THREE.SphereGeometry(0.09, 28, 28);
const sharedMobilePipMat = new THREE.MeshPhysicalMaterial({
  color: '#020202',
  metalness: 0,
  roughness: 0.08,
  clearcoat: 1.0,
  clearcoatRoughness: 0.03,
  specularIntensity: 1.0,
  specularColor: '#ffffff',
  envMapIntensity: 4.0,
  transparent: true,
});
const sharedDesktopPipMat = new THREE.MeshPhysicalMaterial({
  color: '#020202',
  metalness: 0,
  roughness: 0.07,
  clearcoat: 1,
  clearcoatRoughness: 0.025,
  specularIntensity: 1,
  specularColor: '#ffffff',
  envMapIntensity: 4.5,
  transparent: true,
});

function Pip({
  position,
  rotation,
  isMobile,
}: {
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

  isMobile?: boolean;
}) {
  return (
    <mesh
      position={position}
      rotation={rotation}
      scale={0.96}
      geometry={isMobile ? sharedMobilePipGeom : sharedDesktopPipGeom}
      material={isMobile ? sharedMobilePipMat : sharedDesktopPipMat}
    />
  );
}

function FacePips({
  face,
  value,
  isMobile,
}: {
  face: FaceName;
  value: number;
  isMobile?: boolean;
}) {
  const layout =
    layouts[value] ??
    layouts[1];

  return (
    <>
      {layout.map(
        ([u, v], index) => {
          let position:
            | [
              number,
              number,
              number,
            ];

          let rotation:
            | [
              number,
              number,
              number,
            ];

          switch (face) {
            case 'front':
              position = [
                u,
                v,
                faceOffset,
              ];

              rotation = [
                Math.PI / 2,
                0,
                0,
              ];

              break;

            case 'back':
              position = [
                -u,
                v,
                -faceOffset,
              ];

              rotation = [
                Math.PI / 2,
                0,
                0,
              ];

              break;

            case 'right':
              position = [
                faceOffset,
                v,
                -u,
              ];

              rotation = [
                0,
                0,
                Math.PI / 2,
              ];

              break;

            case 'left':
              position = [
                -faceOffset,
                v,
                u,
              ];

              rotation = [
                0,
                0,
                Math.PI / 2,
              ];

              break;

            case 'top':
              position = [
                u,
                faceOffset,
                -v,
              ];

              rotation = [
                0,
                0,
                0,
              ];

              break;

            case 'bottom':
              position = [
                u,
                -faceOffset,
                v,
              ];

              rotation = [
                0,
                0,
                0,
              ];

              break;
          }

          return (
            <Pip
              key={`${face}-${index}`}
              position={position}
              rotation={rotation}
              isMobile={isMobile}
            />
          );
        },
      )}
    </>
  );
}

function Die({
  position,
  scale,
  rotation,
  values,
}: DieProps) {
  const isMobile = useDeviceClass() === 'mobile';

  const root =
    useRef<THREE.Group>(null);

  const hovered =
    useRef(false);

  /*
   * ============================================================
   * CONTINUOUS IDLE ROLL
   * ============================================================
   */
  const angularVelocity =
    useRef(
      new THREE.Vector3(
        0.30,
        0.85,
        0.18,
      ),
    );

  /*
   * Single-shot physical click momentum.
   */
  const momentum =
    useRef(
      new THREE.Vector3(),
    );

  /*
   * ============================================================
   * FAST STARTUP ROLL
   * ============================================================
   */
  const startupMomentum =
    useMemo(
      () =>
        new THREE.Vector3(
          THREE.MathUtils.randFloat(
            -2.8,
            2.8,
          ),
          THREE.MathUtils.randFloat(
            5.5,
            8.5,
          ),
          THREE.MathUtils.randFloat(
            -2.4,
            2.4,
          ),
        ),
      [],
    );

  const startupDuration =
    useMemo(
      () =>
        THREE.MathUtils.randFloat(
          1.25,
          1.8,
        ),
      [],
    );

  const startupElapsed =
    useRef(0);

  /*
   * ============================================================
   * RESTING ROLL
   * ============================================================
   */
  const restVelocity =
    useMemo(
      () =>
        new THREE.Vector3(
          0.45,
          1.20,
          0.28,
        ),
      [],
    );

  /*
   * ============================================================
   * HOVER ROLL
   * ============================================================
   */
  const hoverVelocity =
    useMemo(
      () =>
        new THREE.Vector3(
          0.40,
          0.98,
          0.25,
        ),
      [],
    );

  const [isHovered, setIsHovered] =
    useState(false);


  const wasRendered = useRef(true);
  const isActive = useRef(true);

  useEffect(() => {
    return useExperienceStore.subscribe((state) => {
      const idx = state.activeSceneIndex;
      isActive.current = idx === 0 || idx === 1;
    });
  }, []);

  useFrame(
    (state, delta) => {
      if (!root.current) {
        return;
      }

      if (!isActive.current) {
        if (root.current.visible) root.current.visible = false;
        wasRendered.current = false;
        return;
      }
      if (!root.current.visible) root.current.visible = true;

      /*
       * Prevent giant frame jumps.
       */
      const dt = wasRendered.current
        ? Math.min(
          delta,
          0.033,
        )
        : 100;
      wasRendered.current = true;


      /*
       * ========================================================
       * STARTUP ROLL
       * ========================================================
       */

      startupElapsed.current +=
        dt;

      /*
       * ========================================================
       * IDLE / HOVER VELOCITY
       * ========================================================
       */

      const desiredVelocity =
        hovered.current
          ? hoverVelocity
          : restVelocity;

      const velocityResponse =
        1 -
        Math.exp(
          -dt * 8,
        );

      angularVelocity.current.lerp(
        desiredVelocity,
        velocityResponse,
      );

      /*
       * ========================================================
       * CLICK MOMENTUM DECAY
       * ========================================================
       */

      momentum.current.multiplyScalar(
        Math.exp(
          -dt * 1.65,
        ),
      );

      /*
       * ========================================================
       * STARTUP ROLL DECAY
       * ========================================================
       */

      const startupProgress =
        THREE.MathUtils.clamp(
          startupElapsed.current /
          startupDuration,
          0,
          1,
        );

      const startupEase =
        1 -
        THREE.MathUtils.smoothstep(
          startupProgress,
          0,
          1,
        );

      /*
       * ========================================================
       * FINAL PHYSICAL VELOCITY
       * ========================================================
       *
       * Existing physics is preserved.
       */
      const finalVelocity =
        angularVelocity.current
          .clone()
          .add(momentum.current)
          .addScaledVector(
            startupMomentum,
            startupEase,
          );

      /*
       * ========================================================
       * ACTUAL ROTATION
       * ========================================================
       */

      root.current.rotation.x +=
        finalVelocity.x * dt;

      root.current.rotation.y +=
        finalVelocity.y * dt;

      root.current.rotation.z +=
        finalVelocity.z * dt;

      /*
       * ========================================================
       * EXISTING FLOATING MOTION
       * ========================================================
       */

      root.current.position.y =
        position[1] +
        Math.sin(
          state.clock.elapsedTime *
          0.46,
        ) *
        0.035;

      /*
       * ========================================================
       * HOVER SCALE
       * ========================================================
       */

      const targetScale =
        isHovered
          ? scale * 1.045
          : scale;

      const scaleResponse =
        1 -
        Math.exp(
          -dt * 8,
        );

      const currentScale =
        root.current.scale.x;

      root.current.scale.setScalar(
        THREE.MathUtils.lerp(
          currentScale,
          targetScale,
          scaleResponse,
        ),
      );
    },
  );

  const handlePointerEnter = (
    event: ThreeEvent<PointerEvent>,
  ) => {
    event.stopPropagation();

    hovered.current = true;

    setIsHovered(true);

    document.body.style.cursor =
      'pointer';

    soundManager.playDiceTick();
  };

  const handlePointerLeave = () => {
    hovered.current = false;

    setIsHovered(false);

    document.body.style.cursor =
      'default';
  };

  const handlePointerDown = (
    event: ThreeEvent<PointerEvent>,
  ) => {
    event.stopPropagation();

    /*
     * ========================================================
     * STRONG TAP / CLICK ROLL
     * ========================================================
     */

    momentum.current.x +=
      THREE.MathUtils.randFloat(
        2.8,
        4.2,
      );

    momentum.current.y +=
      THREE.MathUtils.randFloat(
        7.0,
        10.0,
      );

    momentum.current.z +=
      THREE.MathUtils.randFloat(
        1.7,
        2.8,
      );

    soundManager.playDiceRoll();
  };

  return (
    <group
      ref={root}
      position={position}
      scale={scale}
      rotation={rotation}
      onPointerOver={
        handlePointerEnter
      }
      onPointerOut={
        handlePointerLeave
      }
      onPointerDown={
        handlePointerDown
      }
    >
      {/*
       * ======================================================
       * WHITE OPTICAL CRYSTAL BODY
       * ======================================================
       *
       * Existing material preserved.
       */}

      <RoundedBox
        args={[
          1.1,
          1.1,
          1.1,
        ]}
        radius={0.17}
        smoothness={isMobile ? 8 : 10}
        castShadow={!isMobile}
        receiveShadow={!isMobile}
      >
        <meshPhysicalMaterial
          color={
            isHovered
              ? '#ffffff'
              : '#f8fbff'
          }
          transmission={isMobile ? 0 : 0.18}
          thickness={1.15}
          ior={1.52}
          roughness={isMobile ? 0.035 : 0.045}
          metalness={0}
          clearcoat={1}
          clearcoatRoughness={0.02}
          specularIntensity={1}
          specularColor="#ffffff"
          attenuationColor="#ffffff"
          attenuationDistance={5.5}
          emissive="#edf4fa"
          emissiveIntensity={0.04}
          envMapIntensity={isMobile ? 6.5 : 6}
          transparent
          opacity={isMobile ? 0.96 : 1}
        />
      </RoundedBox>

      <FacePips
        face="front"
        value={values.front}
        isMobile={isMobile}
      />

      <FacePips
        face="back"
        value={values.back}
        isMobile={isMobile}
      />

      <FacePips
        face="right"
        value={values.right}
        isMobile={isMobile}
      />

      <FacePips
        face="left"
        value={values.left}
        isMobile={isMobile}
      />

      <FacePips
        face="top"
        value={values.top}
        isMobile={isMobile}
      />

      <FacePips
        face="bottom"
        value={values.bottom}
        isMobile={isMobile}
      />
    </group>
  );
}

export function HeroDice() {
  const deviceClass =
    useDeviceClass();

  /*
   * ============================================================
   * MOBILE
   * ============================================================
   *
   * Existing composition preserved.
   */

  if (
    deviceClass === 'mobile'
  ) {
    return (
      <group>
        <Die         // TOP-LEFT DIE
          position={[
            -1.25,
            2.9,
            0,
          ]}
          scale={0.75}
          rotation={[
            0.12,
            0.2,
            -0.08,
          ]}
          values={{
            front: 5,
            back: 2,
            right: 6,
            left: 1,
            top: 4,
            bottom: 3,
          }}
        />

        <Die                 // BOTTOM-RIGHT DIE
          position={[
            1.30,
            -0.01,
            0,
          ]}
          scale={0.70}
          rotation={[
            -0.15,
            -0.22,
            0.12,
          ]}
          values={{
            front: 6,
            back: 1,
            right: 4,
            left: 3,
            top: 5,
            bottom: 2,
          }}
        />
      </group>
    );
  }

  /*
   * ============================================================
   * DESKTOP
   * ============================================================
   *
   * Existing positions and sizes preserved.
   */

  return (
    <group>
      {/* LEFT / TOP DIE */}
      <Die
        position={[
          -4.0,
          1.85,
          0,
        ]}
        scale={0.8}
        rotation={[
          0.12,
          0.2,
          -0.08,
        ]}
        values={{
          front: 5,
          back: 2,
          right: 6,
          left: 1,
          top: 4,
          bottom: 3,
        }}
      />

      {/* RIGHT / LOWER DIE */}
      <Die
        position={[
          3.48,
          -0.72,
          0,
        ]}
        scale={0.74}
        rotation={[
          -0.15,
          -0.22,
          0.12,
        ]}
        values={{
          front: 6,
          back: 1,
          right: 4,
          left: 3,
          top: 5,
          bottom: 2,
        }}
      />
    </group>
  );
}