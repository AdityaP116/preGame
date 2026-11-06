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
  const minInterval = isMobile ? 1 / 48 : 0; // ~45 fps cadence on mobile (20.8ms interval)

  useFrame((state) => {
    if (typeof document !== 'undefined' && document.hidden) {
      return;
    }

    state.gl.setClearColor(0x000000, 0);

    if (!isMobile) {
      state.gl.render(state.scene, state.camera);
      return;
    }

    const now = performance.now();
    const elapsed = (now - lastRenderTime.current) / 1000;

    if (elapsed >= minInterval) {
      lastRenderTime.current = now;
      state.gl.render(state.scene, state.camera);
    }
  }, 1);

  return null;
}

function Scene01ReadySignaler() {
  const signaled = useRef(false);
  useFrame(() => {
    if (!signaled.current) {
      signaled.current = true;
      if (typeof window !== 'undefined') {
        (window as any).__PREGAME_DISMISS_LOADER?.();
      }
    }
  });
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
        </Suspense>
        <HeroAtmosphere />
        <MobileFrameRateController isMobile={isMobile} />
        <Scene01ReadySignaler />
      </Canvas>
    </div>
  );
}