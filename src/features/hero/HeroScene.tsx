import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { useRef, useEffect, Suspense } from 'react';

import { HERO_SCENE_CONFIG } from '../../config/scene.config';
import { useDeviceClass } from '../../hooks/useDeviceClass';
import { useExperienceStore } from '../../store/useExperienceStore';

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
const RENDERED_SCENES = new Set([0, 1, 3]);
const MOBILE_FRAME_INTERVAL = 1000 / 30;

function RenderController({ isMobile }: { isMobile: boolean }) {
  const renderedOnce = useRef(false);
  const lastRenderTimeRef = useRef(0);

  useFrame((state) => {
    if (typeof document !== 'undefined' && document.hidden) {
      return;
    }

    const activeScene = useExperienceStore.getState().activeSceneIndex;
    if (!RENDERED_SCENES.has(activeScene)) {
      return;
    }

    if (isMobile) {
      const now = performance.now();
      if (now - lastRenderTimeRef.current < MOBILE_FRAME_INTERVAL) {
        return;
      }
      lastRenderTimeRef.current = now;
    }

    state.gl.setClearColor(0x000000, 0);
    state.gl.render(state.scene, state.camera);

    if (!renderedOnce.current) {
      renderedOnce.current = true;
      if (typeof window !== 'undefined') {
        (window as any).__PREGAME_SCENE_READY = true;
        window.dispatchEvent(new Event('pregame:scene-ready'));
      }
    }
  }, 1);

  return null;
}

function GpuWarmup() {
  const { gl, scene, camera } = useThree();

  useEffect(() => {
    registerPipelineRenderer(gl, scene, camera);
    const teardownPipeline = initScenePipeline();

    return () => {
      teardownPipeline();
    };
  }, [gl, scene, camera]);

  return null;
}

/**
 * Preserve the full scene while lowering raster cost only on devices that
 * cannot sustain a smooth frame rate. Geometry, lighting and animation stay
 * unchanged; the original pixel ratio is retained on capable devices.
 */
function MobileAdaptiveResolution() {
  const { gl, setDpr } = useThree();
  const initialDpr = useRef(gl.getPixelRatio());
  const hasReduced = useRef(false);

  return (
    <PerformanceMonitor
      iterations={4}
      ms={250}
      threshold={0.6}
      flipflops={0}
      bounds={() => [45, 60]}
      onDecline={() => {
        if (hasReduced.current) return;
        hasReduced.current = true;
        // Never drop below the native 1x pixel ratio: sub-1x renders blur the
        // prize artwork and reflective props on high-density mobile screens.
        setDpr(Math.max(1, initialDpr.current * 0.75));
      }}
    />
  );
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
        dpr={isMobile ? [1, 1.25] : [1, 1.5]}
        camera={{
          position: camera.position,
          fov: camera.fov,
          near: camera.near,
          far: camera.far,
        }}
        gl={{
          antialias: !isMobile,
          alpha: true,
          powerPreference: 'high-performance',
          stencil: false,
        }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
        }}
      >
        <fog attach="fog" args={['#020202', 8, 26]} />

        {isMobile && <MobileAdaptiveResolution />}
        <HeroCamera />
        <HeroLighting />
        <Suspense fallback={null}>
          <HeroObjects />
          <GpuWarmup />
        </Suspense>
        <HeroAtmosphere />
        <RenderController isMobile={isMobile} />
      </Canvas>
    </div>
  );
}
