import { useFrame, useThree } from '@react-three/fiber';
import { lazy, Suspense, useRef, useEffect, useState } from 'react';
import type { Group } from 'three';
import { MathUtils } from 'three';

import { useExperienceStore } from '../../store/useExperienceStore';
import { useDeviceClass } from '../../hooks/useDeviceClass';
import { hasPerfFlag } from '../../utils/perfFlags';

import { HeroDice } from './HeroDice';
import { HeroEnvironment } from './HeroEnvironment';
import { HeroCards } from './HeroCards';
import { HeroLogo } from './HeroLogo';
import { HeroParticles } from './HeroParticles';

import { MoneyTransition } from '../prize/MoneyTransition';
import { PrizeReveal, preloadPrizeAssets } from '../prize/PrizeReveal';

const DiscoBall = lazy(() => import('../story/3d/DiscoBall').then((m) => ({ default: m.DiscoBall })));
const ChampagneBottle = lazy(() => import('../story/3d/ChampagneBottle').then((m) => ({ default: m.ChampagneBottle })));
const Scene06Stage3D = lazy(() => import('../story/3d/Scene06Stage3D').then((m) => ({ default: m.Scene06Stage3D })));

/* ==============================================================
 * SCENE MOUNT MANAGER (Viewport-aware Scene Lifecycle)
 * ==============================================================
 * Prevents expensive 3D objects from initializing on initial page load.
 * Only mounts them when the user scrolls near their respective scenes.
 * Once mounted, they stay mounted but enter a DORMANT state via their
 * own internal isActive checks when scrolled away.
 */
function SceneMountManager({ 
  targetIndices, 
  children 
}: { 
  targetIndices: number[], 
  children: React.ReactNode 
}) {
  const [hasMounted, setHasMounted] = useState(() => {
    const state = useExperienceStore.getState();
    const idx = state.activeSceneIndex;
    for (let i = 0; i < targetIndices.length; i++) {
      const target = targetIndices[i];
      if (idx === target) return true;
      if (idx === target - 1 && (state.sceneProgresses[idx] ?? 0) > 0.4) return true;
      if (idx === target + 1 && (state.sceneProgresses[idx] ?? 0) < 0.6) return true;
    }
    return false;
  });
  
  useEffect(() => {
    if (hasMounted) return;

    let idleTimer: ReturnType<typeof setTimeout> | null = null;
    let idleCallbackId: number | null = null;

    const minTarget = Math.min(...targetIndices);

    // Only warm up Scene 01 objects during extended idle if not yet mounted.
    // Scenes 02+ (minTarget >= 1) mount responsively when user approaches their respective scenes (target - 1 at > 40% progress).
    if (minTarget === 0) {
      const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 768;
      const delay = isDesktop ? 2200 : 3500;

      idleTimer = setTimeout(() => {
        if ('requestIdleCallback' in window) {
          idleCallbackId = (window as any).requestIdleCallback(
            () => {
              setHasMounted(true);
            },
            { timeout: 2000 }
          );
        } else {
          setHasMounted(true);
        }
      }, delay);
    }

    const unsubscribe = useExperienceStore.subscribe((state) => {
      const idx = state.activeSceneIndex;
      
      let shouldMount = false;
      for (let i = 0; i < targetIndices.length; i++) {
        const target = targetIndices[i];
        if (idx === target) {
          shouldMount = true;
          break;
        }
        // Preload next scene if current scene is > 40% finished
        if (idx === target - 1 && (state.sceneProgresses[idx] ?? 0) > 0.4) {
          shouldMount = true;
          break;
        }
        // Preload previous scene if current scene is < 60% started
        if (idx === target + 1 && (state.sceneProgresses[idx] ?? 0) < 0.6) {
          shouldMount = true;
          break;
        }
      }
      
      if (shouldMount) {
        setHasMounted(true);
      }
    });

    return () => {
      if (idleTimer) clearTimeout(idleTimer);
      if (idleCallbackId !== null && 'cancelIdleCallback' in window) {
        (window as any).cancelIdleCallback(idleCallbackId);
      }
      unsubscribe();
    };
  }, [hasMounted, targetIndices]);

  if (!hasMounted) return null;

  return <Suspense fallback={null}>{children}</Suspense>;
}

/*
 * ==============================================================
 * DICE TRANSITION WRAPPER
 * ==============================================================
 *
 * The existing HeroDice physics remain untouched.
 *
 * This wrapper only controls:
 * - spatial exit movement
 * - scene visibility gating
 *
 * The dice themselves continue running their normal:
 * - idle rotation
 * - startup roll
 * - hover behavior
 * - click momentum
 *
 * without opacity fading.
 */

function DiceFadeWrapper() {
  const group =
    useRef<Group>(null);

  const smoothedProgress =
    useRef(0);

  const isInitiallyActive = useRef(
    (() => {
      const state = useExperienceStore.getState();
      return (
        state.activeSceneIndex === 0 ||
        (state.activeSceneIndex === 1 && state.scrollProgress < 0.65)
      );
    })()
  );

  const wasRendered = useRef(isInitiallyActive.current);

  useFrame((_, delta) => {
    if (!group.current) {
      return;
    }

    const state = useExperienceStore.getState();
    const shouldRender =
      state.activeSceneIndex === 0 ||
      (state.activeSceneIndex === 1 && state.scrollProgress < 0.65);

    if (!shouldRender) {
      group.current.visible = false;
      wasRendered.current = false;
      return;
    }
    group.current.visible = true;

    const dt = wasRendered.current ? delta : 100;
    wasRendered.current = true;

    const scrollProgress =
      useExperienceStore.getState()
        .scrollProgress;

    /*
     * Smooth the scroll value before using it.
     *
     * This prevents wheel/touch spikes from creating
     * abrupt movement changes.
     */

    smoothedProgress.current =
      MathUtils.damp(
        smoothedProgress.current,
        MathUtils.clamp(
          scrollProgress,
          0,
          1,
        ),
        18.0,
        dt,
      );

    /*
     * ==========================================================
     * DICE EXIT TIMING
     * ==========================================================
     *
     * The hero gets its enlargement moment first.
     * The dice then exit upward.
     */

    const exitProgress =
      MathUtils.smoothstep(
        smoothedProgress.current,
        0.05,
        0.55,
      );

    /*
     * ==========================================================
     * SPATIAL EXIT MOVEMENT
     * ==========================================================
     *
     * Dice lift upward (+Y) alongside the Hero logo and exit
     * through the top of the viewport at full natural opacity.
     */

    group.current.position.y =
      MathUtils.lerp(
        0,
        5.8,
        exitProgress,
      );

    group.current.position.x =
      MathUtils.lerp(
        0,
        0.12,
        exitProgress,
      );

    group.current.position.z =
      MathUtils.lerp(
        0,
        -0.35,
        exitProgress,
      );
  });

  return (
    <group ref={group} visible={isInitiallyActive.current}>
      <HeroDice />
    </group>
  );
}

/*
 * ==============================================================
 * HERO OBJECTS
 * ==============================================================
 *
 * Render order:
 *
 * 1. Environment
 * 2. Constant particles
 * 3. Existing logo
 * 4. Existing dice
 * 5. Constant cash field
 * 6. Two image-based hero cards
 * 7. Grand-prize reveal
 *
 * Cash rain and particles are intentionally NOT connected
 * to the prize transition.
 */

export function HeroObjects() {
  const { gl } = useThree();
  const deviceClass = useDeviceClass();
  const isMobile = deviceClass === 'mobile';

  // Targeted one-step-ahead 3D asset preloader
  useEffect(() => {
    let idleId: number | null = null;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    const preloaded = new Set<string>();

    const prefetchStage = (sceneIdx: number) => {
      // Scene 00 (Hero initial) -> Preload Prize Reveal textures
      if (sceneIdx === 0 && !preloaded.has('prize')) {
        preloaded.add('prize');
        preloadPrizeAssets(isMobile);
      }
      // Scene 01 (Prize) -> Preload DiscoBall
      else if (sceneIdx === 1 && !preloaded.has('disco')) {
        preloaded.add('disco');
        import('../story/3d/DiscoBall').then((m) => {
          m.preloadDiscoBallAssets?.(isMobile);
        });
      }
      // Scene 02 (Manifesto) -> Preload ChampagneBottle textures and geometries
      else if (sceneIdx === 2 && !preloaded.has('champagne')) {
        preloaded.add('champagne');
        import('../story/3d/ChampagneBottle').then((m) => {
          m.preloadChampagneBottleAssets?.(isMobile, gl);
        });
      }
      // Scene 04 (Dares) -> Preload Scene06Stage3D
      else if (sceneIdx === 4 && !preloaded.has('scene06')) {
        preloaded.add('scene06');
        import('../story/3d/Scene06Stage3D');
      }
    };

    const schedulePrefetch = (sceneIdx: number, delay = 400) => {
      if (idleId !== null && 'cancelIdleCallback' in window) {
        (window as any).cancelIdleCallback(idleId);
        idleId = null;
      }
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }

      const runPrefetch = (deadline?: any) => {
        // Yield to user interactions if scrolling or thread is busy
        const currentVelocity = useExperienceStore.getState().scrollVelocity;
        if (
          currentVelocity > 0.02 ||
          (deadline && typeof deadline.timeRemaining === 'function' && deadline.timeRemaining() < 4 && !deadline.didTimeout)
        ) {
          schedulePrefetch(sceneIdx, 500);
          return;
        }
        prefetchStage(sceneIdx);
      };

      if (typeof window !== 'undefined') {
        if ('requestIdleCallback' in window) {
          idleId = (window as any).requestIdleCallback(
            (deadline: any) => runPrefetch(deadline),
            { timeout: 2000 }
          );
        } else {
          timerId = setTimeout(() => runPrefetch(), delay);
        }
      }
    };

    // Stagger initial prefetch so Scene 01's first usable frame renders with zero contention
    timerId = setTimeout(() => {
      if (typeof window !== 'undefined' && (window as any).__PREGAME_SCENE_READY) {
        schedulePrefetch(useExperienceStore.getState().activeSceneIndex, 400);
      }
    }, 4500);

    let lastScene = useExperienceStore.getState().activeSceneIndex;
    let hasTriggeredScrollPrefetch = false;
    const unsub = useExperienceStore.subscribe((state) => {
      if (state.activeSceneIndex !== lastScene) {
        lastScene = state.activeSceneIndex;
        schedulePrefetch(lastScene);
      } else if (!hasTriggeredScrollPrefetch && (state.scrollProgress > 0.05 || state.storyProgress > 0.05)) {
        hasTriggeredScrollPrefetch = true;
        schedulePrefetch(state.activeSceneIndex, 200);
      }
    });

    return () => {
      if (idleId !== null && 'cancelIdleCallback' in window) {
        (window as any).cancelIdleCallback(idleId);
      }
      if (timerId !== null) {
        clearTimeout(timerId);
      }
      unsub();
    };
  }, [gl, isMobile]);

  return (
    <group>
      {/* ======================================================
          ENVIRONMENT
          ====================================================== */}

      {!hasPerfFlag('no-environment') && <HeroEnvironment />}

      {/* ======================================================
          CONSTANT ATMOSPHERE
          ======================================================
          
          DO NOT ALTER.
          Particles stay alive throughout the transition.
          */}

      {!hasPerfFlag('no-particles') && <HeroParticles />}

      {/* ======================================================
          EXISTING HERO LOGO
          ====================================================== */}

      {!hasPerfFlag('no-logo') && (
        <Suspense fallback={null}>
          <HeroLogo />
        </Suspense>
      )}

      {/* ======================================================
          EXISTING DICE
          ======================================================
          
          Existing physics remain inside HeroDice.
          Only the visual fade is applied here.
          */}

      {!hasPerfFlag('no-dice') && <DiceFadeWrapper />}

      {/* ======================================================
          CONSTANT CASH RAIN
          ======================================================
          
          DO NOT ALTER.
          Cash continues falling throughout the transition.
          */}

      {!hasPerfFlag('no-money') && (
        <Suspense fallback={null}>
          <MoneyTransition />
        </Suspense>
      )}

      {/* ======================================================
          OFF-SCREEN / DEFERRED SCENES
          ======================================================
          
          Instead of a single Suspense boundary that mounts all heavy
          procedural textures immediately on page load, we use SceneMountManager
          to conditionally mount them ONLY when the user approaches that scene.
          */}
      {!hasPerfFlag('no-cards') && (
        <SceneMountManager targetIndices={[0, 1]}>
          <HeroCards />
        </SceneMountManager>
      )}

      {!hasPerfFlag('no-prize') && (
        <SceneMountManager targetIndices={[1]}>
          <PrizeReveal />
        </SceneMountManager>
      )}

      <Suspense fallback={null}>
        <SceneMountManager targetIndices={[2]}>
          <DiscoBall />
        </SceneMountManager>
      </Suspense>

      <SceneMountManager targetIndices={[3]}>
        <ChampagneBottle />
      </SceneMountManager>

      <SceneMountManager targetIndices={[5]}>
        <Scene06Stage3D />
      </SceneMountManager>
    </group>
  );
}