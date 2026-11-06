import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useRef, useEffect, Suspense } from 'react';

import { HERO_SCENE_CONFIG } from '../../config/scene.config';
import { useDeviceClass } from '../../hooks/useDeviceClass';
import { useExperienceStore } from '../../store/useExperienceStore';

import { HeroCamera } from './HeroCamera';
import { HeroLighting } from './HeroLighting';
import { HeroObjects } from './HeroObjects';
import { HeroAtmosphere } from './HeroAtmosphere';

/**
 * MobileFrameRateController (Priority 1 Render Manager)
 * 
 * Regulates the mobile WebGL render loop:
 * - On 90Hz displays (like Samsung Galaxy A13 5G), uncapped rendering attempts 90 draws/sec (11.1ms frame budget),
 *   which starves the dual-core Mali GPU, causing Android SurfaceFlinger compositor locks and whole-phone lag.
 * - By pacing mobile rendering to ~45 fps (20.8ms interval), every render aligns cleanly with 90Hz VSync (every 2nd tick),
 *   doubling the GPU budget per frame, keeping temperatures cool, and preventing Android UI freezes.
 * - Desktops run at uncapped native refresh rates (60Hz, 120Hz, 144Hz+).
 * - When the page/tab is backgrounded (document.hidden), skips rendering completely (0% CPU/GPU).
 */
function MobileFrameRateController({ isMobile }: { isMobile: boolean }) {
  const lastRenderTime = useRef(0);

  useFrame((state) => {
    if (typeof document !== 'undefined' && document.hidden) {
      return;
    }

    // Do not run continuous render loop behind the opaque loading overlay before the scene is ready
    if (typeof window !== 'undefined' && !(window as any).__PREGAME_SCENE_READY) {
      return;
    }

    state.gl.setClearColor(0x000000, 0);

    if (!isMobile) {
      state.gl.render(state.scene, state.camera);
      return;
    }

    const scrollVelocity = useExperienceStore.getState().scrollVelocity;
    const isScrolling = scrollVelocity > 0.005;
    // Paced cadence: ~45 fps during active scroll/interaction, ~30 fps when idle on mobile to keep main thread responsive
    const minInterval = isScrolling ? 1 / 48 : 1 / 30;

    const now = performance.now();
    const elapsed = (now - lastRenderTime.current) / 1000;

    if (elapsed >= minInterval) {
      lastRenderTime.current = now;
      state.gl.render(state.scene, state.camera);
    }
  }, 1);

  return null;
}

function GpuWarmup() {
  const { gl, scene, camera } = useThree();
  const warmedUp = useRef(false);

  useEffect(() => {
    if (warmedUp.current) return;
    warmedUp.current = true;

    let isMounted = true;

    const performWarmup = async () => {
      try {
        const yieldControl = () => {
          if (
            typeof window !== 'undefined' &&
            'scheduler' in window &&
            typeof (window as any).scheduler.yield === 'function'
          ) {
            return (window as any).scheduler.yield();
          }
          return new Promise<void>((resolve) => {
            setTimeout(resolve, 0);
          });
        };

        // 1. Traverse scene and collect all unique material textures
        const texturesToInit = new Set<any>();
        scene.traverse((object: any) => {
          if (object.isMesh && object.material) {
            const materials = Array.isArray(object.material)
              ? object.material
              : [object.material];
            for (const mat of materials) {
              if (!mat) continue;
              const textureSlots = [
                mat.map,
                mat.normalMap,
                mat.roughnessMap,
                mat.metalnessMap,
                mat.emissiveMap,
                mat.aoMap,
                mat.envMap,
                mat.alphaMap,
                mat.bumpMap,
                mat.displacementMap,
                mat.clearcoatMap,
                mat.clearcoatRoughnessMap,
                mat.transmissionMap,
                mat.thicknessMap,
                mat.sheenColorMap,
                mat.sheenRoughnessMap,
                mat.specularIntensityMap,
                mat.specularColorMap,
              ];
              for (const tex of textureSlots) {
                if (tex && tex.isTexture) {
                  texturesToInit.add(tex);
                }
              }
              // Also collect textures in ShaderMaterial custom uniforms
              if (mat.uniforms) {
                for (const key of Object.keys(mat.uniforms)) {
                  const val = mat.uniforms[key]?.value;
                  if (val && val.isTexture) {
                    texturesToInit.add(val);
                  }
                }
              }
            }
          }
        });

        // 2. Upload textures to GPU cooperatively in micro-slices (1 per frame/slice)
        for (const tex of texturesToInit) {
          if (!isMounted) return;
          try {
            gl.initTexture(tex);
          } catch {
            // Ignore texture init failure for individual slot
          }
          await yieldControl();
        }

        await yieldControl();

        // 3. Asynchronously compile shader programs for scene and camera
        if (typeof gl.compileAsync === 'function') {
          await gl.compileAsync(scene, camera);
        } else if (typeof gl.compile === 'function') {
          gl.compile(scene, camera);
        }

        await yieldControl();

        // 4. Render one frame to prime framebuffers and GPU pipeline
        gl.render(scene, camera);
      } catch (err) {
        console.warn('[PREGAME] GPU warm-up encountered an error, proceeding:', err);
      } finally {
        if (isMounted) {
          requestAnimationFrame(() => {
            if (typeof window !== 'undefined') {
              (window as any).__PREGAME_SCENE_READY = true;
              window.dispatchEvent(new Event('pregame:scene-ready'));
            }
          });
        }
      }
    };

    performWarmup();

    return () => {
      isMounted = false;
    };
  }, [gl, scene, camera]);

  return null;
}

export function HeroScene() {
  const deviceClass = useDeviceClass();
  const camera = HERO_SCENE_CONFIG.camera[deviceClass];
  const formOpen = useExperienceStore((s) => s.formOpen);
  const isMobile = deviceClass === 'mobile';

  return (
    <div className="hero__scene" aria-hidden="true">
      <Canvas
        shadows={!isMobile}
        frameloop={formOpen ? 'never' : 'always'}
        dpr={isMobile ? [1, 1.5] : [1, 1.5]}
        camera={{
          position: camera.position,
          fov: camera.fov,
          near: camera.near,
          far: camera.far,
        }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
          stencil: false,
        }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
        }}
      >
        <fog attach="fog" args={['#020202', 8, 26]} />

        <HeroCamera />
        <HeroLighting />
        <Suspense fallback={null}>
          <HeroObjects />
          <GpuWarmup />
        </Suspense>
        <HeroAtmosphere />
        <MobileFrameRateController isMobile={isMobile} />
      </Canvas>
    </div>
  );
}