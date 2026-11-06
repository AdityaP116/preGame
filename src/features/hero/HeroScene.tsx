import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useRef, useEffect, Suspense } from 'react';

import { HERO_SCENE_CONFIG } from '../../config/scene.config';
import { useDeviceClass } from '../../hooks/useDeviceClass';
import { useExperienceStore } from '../../store/useExperienceStore';
import { hasPerfFlag } from '../../utils/perfFlags';

import { HeroCamera } from './HeroCamera';
import { HeroLighting } from './HeroLighting';
import { HeroObjects } from './HeroObjects';
import { HeroAtmosphere } from './HeroAtmosphere';
import { initScenePipeline, registerPipelineRenderer } from '../story/scenePipeline';

/**
 * RenderController (Priority 1 Render Manager)
 *
 * Handles manual rendering at priority 1 (runs after all other useFrame hooks):
 * - Renders every frame at the native refresh rate on both desktop and mobile.
 * - When the page/tab is backgrounded (document.hidden), skips rendering completely (0% CPU/GPU).
 */
function RenderController() {
  const frameCount = useRef(0);

  useFrame((state) => {
    if (typeof document !== 'undefined' && document.hidden) {
      return;
    }

    state.gl.setClearColor(0x000000, 0);
    state.gl.render(state.scene, state.camera);

    // DEV: Log renderer info every 60 frames when ?perf=render-info
    if (hasPerfFlag('render-info')) {
      frameCount.current++;
      if (frameCount.current % 60 === 0) {
        const info = state.gl.info;
        const db = state.gl.domElement;
        console.log(
          `[PERF] frame=${frameCount.current} calls=${info.render.calls} tris=${info.render.triangles} ` +
          `drawBuf=${db.width}x${db.height} dpr=${state.gl.getPixelRatio()}`
        );
      }
    }
  }, 1);

  return null;
}

function GpuWarmup() {
  const { gl, scene, camera } = useThree();
  const warmedUp = useRef(false);

  useEffect(() => {
    registerPipelineRenderer(gl, scene, camera);
    const teardownPipeline = initScenePipeline();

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
      teardownPipeline();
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
        dpr={hasPerfFlag('half-dpr') ? [1, 1] : (isMobile ? [1, 1.5] : [1, 1.5])}
        camera={{
          position: camera.position,
          fov: camera.fov,
          near: camera.near,
          far: camera.far,
        }}
        gl={{
          antialias: !hasPerfFlag('no-antialias'),
          alpha: true,
          powerPreference: 'high-performance',
          stencil: false,
        }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
        }}
      >
        {!hasPerfFlag('no-fog') && <fog attach="fog" args={['#020202', 8, 26]} />}

        <HeroCamera />
        {!hasPerfFlag('no-lighting') && <HeroLighting />}
        <Suspense fallback={null}>
          <HeroObjects />
          {!hasPerfFlag('no-warmup') && <GpuWarmup />}
        </Suspense>
        {!hasPerfFlag('no-atmosphere') && <HeroAtmosphere />}
        <RenderController />
      </Canvas>
    </div>
  );
}