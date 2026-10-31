import { useFrame } from '@react-three/fiber';
import {
  useMemo,
  useRef,
  useEffect,
} from 'react';
import * as THREE from 'three';

import { useExperienceStore } from '../../store/useExperienceStore';

const DESKTOP_PARTICLE_COUNT = 220;
const MOBILE_PARTICLE_COUNT = 60;

type ParticleData = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  phase: number;
  size: number;
  red: boolean;
};

export function HeroParticles() {
  const pointsRef =
    useRef<THREE.Points>(null);

  const particleData =
    useMemo<ParticleData[]>(() => {
      const count =
        window.innerWidth <= 768
          ? MOBILE_PARTICLE_COUNT
          : DESKTOP_PARTICLE_COUNT;

      const particles: ParticleData[] = [];

      for (let i = 0; i < count; i += 1) {
        /*
         * Keep the title/logo region relatively open.
         */
        let x =
          THREE.MathUtils.randFloat(
            -8,
            8,
          );

        if (
          Math.abs(x) < 2.5
        ) {
          x =
            x < 0
              ? THREE.MathUtils.randFloat(
                  -8,
                  -3,
                )
              : THREE.MathUtils.randFloat(
                  3,
                  8,
                );
        }

        particles.push({
          x,

          y:
            THREE.MathUtils.randFloat(
              -12.0,
              7.5,
            ),

          z:
            THREE.MathUtils.randFloat(
              -4.5,
              1.5,
            ),

          vx:
            THREE.MathUtils.randFloat(
              -0.003,
              0.003,
            ),

          vy:
            THREE.MathUtils.randFloat(
              0.002,
              0.008,
            ),

          vz:
            THREE.MathUtils.randFloat(
              -0.0015,
              0.0015,
            ),

          phase:
            Math.random() *
            Math.PI *
            2,

          size:
            THREE.MathUtils.randFloat(
              1.8,
              4.2,
            ),

          red:
            Math.random() < 0.07,
        });
      }

      return particles;
    }, []);

  const geometry =
    useMemo(() => {
      const positions =
        new Float32Array(
          particleData.length * 3,
        );

      const colors =
        new Float32Array(
          particleData.length * 3,
        );

      const sizes =
        new Float32Array(
          particleData.length,
        );

      particleData.forEach(
        (particle, index) => {
          const offset =
            index * 3;

          positions[offset] =
            particle.x;

          positions[offset + 1] =
            particle.y;

          positions[offset + 2] =
            particle.z;

          sizes[index] =
            particle.size;

          if (particle.red) {
            colors[offset] =
              1.0;

            colors[offset + 1] =
              0.12;

            colors[offset + 2] =
              0.07;
          } else {
            const brightness =
              THREE.MathUtils.randFloat(
                0.65,
                1.0,
              );

            colors[offset] =
              brightness;

            colors[offset + 1] =
              brightness;

            colors[offset + 2] =
              brightness *
              0.96;
          }
        },
      );

      geometry:
      undefined;

      const buffer =
        new THREE.BufferGeometry();

      buffer.setAttribute(
        'position',
        new THREE.BufferAttribute(
          positions,
          3,
        ),
      );

      buffer.setAttribute(
        'color',
        new THREE.BufferAttribute(
          colors,
          3,
        ),
      );

      buffer.setAttribute(
        'aSize',
        new THREE.BufferAttribute(
          sizes,
          1,
        ),
      );

      return buffer;
    }, [particleData]);

  const material =
    useMemo(
      () =>
        new THREE.ShaderMaterial({
          transparent: true,

          depthWrite: false,

          /*
           * Prevent the dark environment from completely
           * hiding the atmospheric particles.
           */
          depthTest: false,

          vertexColors: true,

          blending:
            THREE.AdditiveBlending,

          uniforms: {
            uPixelRatio: {
              value:
                Math.min(
                  window.devicePixelRatio,
                  2,
                ),
            },

            uOpacity: {
              value: 0.78,
            },
          },

          vertexShader: `
            attribute float aSize;

            varying vec3 vColor;

            uniform float uPixelRatio;

            void main() {
              vColor = color;

              vec4 mvPosition =
                modelViewMatrix *
                vec4(position, 1.0);

              float depth =
                max(
                  1.0,
                  -mvPosition.z
                );

              gl_PointSize =
                aSize *
                uPixelRatio *
                (
                  18.0 /
                  depth
                );

              gl_PointSize =
                clamp(
                  gl_PointSize,
                  1.8,
                  8.0
                );

              gl_Position =
                projectionMatrix *
                mvPosition;
            }
          `,

          fragmentShader: `
            varying vec3 vColor;

            uniform float uOpacity;

            void main() {
              vec2 uv =
                gl_PointCoord -
                vec2(0.5);

              float distance =
                length(uv);

              /*
               * Soft atmospheric particle.
               */
              float outer =
                smoothstep(
                  0.52,
                  0.0,
                  distance
                );

              float core =
                smoothstep(
                  0.20,
                  0.0,
                  distance
                );

              float alpha =
                outer *
                (
                  0.58 +
                  core * 0.42
                ) *
                uOpacity;

              gl_FragColor =
                vec4(
                  vColor *
                  (
                    0.82 +
                    core * 0.65
                  ),
                  alpha
                );
            }
          `,
        }),
      [],
    );

  const wasRendered = useRef(true);
  const frameCount = useRef(0);
  const isMobile = typeof window !== 'undefined' && window.innerWidth <= 768;
  const isActive = useRef(
    useExperienceStore.getState().activeSceneIndex <= 2
  );

  useEffect(() => {
    return useExperienceStore.subscribe((state) => {
      isActive.current = state.activeSceneIndex <= 2;
    });
  }, []);

  useFrame((state, delta) => {
    const points =
      pointsRef.current;

    if (!points) {
      return;
    }

    if (!isActive.current) {
      if (points.visible) points.visible = false;
      wasRendered.current = false;
      return;
    }
    if (!points.visible) points.visible = true;

    const dt = wasRendered.current ? delta : 100;
    wasRendered.current = true;

    frameCount.current++;
    if (isMobile && frameCount.current % 2 !== 0) {
      return;
    }

    const time =
      state.clock.getElapsedTime();

    const scrollProgress =
      useExperienceStore.getState()
        .scrollProgress;

    const position =
      geometry.getAttribute(
        'position',
      ) as THREE.BufferAttribute;

    const speedMult = isMobile ? 2.0 : 1.0;

    particleData.forEach(
      (particle, index) => {
        particle.x +=
          (particle.vx +
          Math.sin(
            time * 0.25 +
            particle.phase,
          ) *
            0.0007) * speedMult;

        particle.y +=
          (particle.vy +
          Math.sin(
            time * 0.35 +
            particle.phase,
          ) *
            0.0012) * speedMult;

        particle.z +=
          particle.vz;

        /*
         * Slow upward drift wrapping across full spatial flight path down to Villa Party level.
         */
        if (
          particle.y > 8.5
        ) {
          particle.y = -23.5;

          particle.x =
            THREE.MathUtils.randFloat(
              -8.5,
              8.5,
            );
        }

        /*
         * Horizontal recycling.
         */
        if (
          particle.x > 8.5
        ) {
          particle.x = -8.5;
        }

        if (
          particle.x < -8.5
        ) {
          particle.x = 8.5;
        }

        /*
         * Depth recycling.
         */
        if (
          particle.z > 2
        ) {
          particle.z = -4.8;
        }

        position.setXYZ(
          index,
          particle.x,
          particle.y,
          particle.z,
        );
      },
    );

    position.needsUpdate = true;

    /*
     * Very subtle cursor parallax.
     */
    const targetRotationY =
      state.pointer.x * 0.025;

    const targetRotationX =
      state.pointer.y * 0.014;

    points.rotation.y +=
      (
        targetRotationY -
        points.rotation.y
      ) * 0.025;

    points.rotation.x +=
      (
        targetRotationX -
        points.rotation.x
      ) * 0.025;

    /*
     * Very subtle scroll movement.
     */
    points.position.y =
      THREE.MathUtils.damp(
        points.position.y,
        scrollProgress * 0.14,
        2.0,
        dt,
      );
  });

  return (
    <points
      ref={pointsRef}
      geometry={geometry}
      material={material}
      frustumCulled={false}
      renderOrder={10}
    />
  );
}