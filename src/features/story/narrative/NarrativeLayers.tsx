import { lazy, Suspense, useEffect, useState } from 'react';
import { Scene01Hero } from './Scene01Hero';
import { useExperienceStore } from '../../../store/useExperienceStore';
import { useDeviceClass } from '../../../hooks/useDeviceClass';

const Scene02Prize = lazy(() =>
  import('./Scene02Prize').then((m) => ({ default: m.Scene02Prize }))
);
const Scene03Manifesto = lazy(() =>
  import('./Scene03Manifesto').then((m) => ({ default: m.Scene03Manifesto }))
);
const Scene04HowItWorks = lazy(() =>
  import('./Scene04HowItWorks').then((m) => ({ default: m.Scene04HowItWorks }))
);
const Scene05Dares = lazy(() =>
  import('./Scene05Dares').then((m) => ({ default: m.Scene05Dares }))
);
const Scene06Apply = lazy(() =>
  import('./Scene06Apply').then((m) => ({ default: m.Scene06Apply }))
);

/* ==============================================================
 * SIX-SCENE DOM NARRATIVE LAYERS
 * ==============================================================
 *
 * Coordinates editorial DOM layers across the 6-scene story:
 * 01 — ENTER PREGAME
 * 02 — ₹10,00,000 PRIZE REVEAL
 * 03 — WHAT IS PREGAME?
 * 04 — HOW IT WORKS
 * 05 — DARES / CHALLENGES
 * 06 — ENTER / APPLY
 *
 * Keeps initial startup focused on Scene 01 and 02.
 * Defers off-screen scenes (03-06) and prefetches them cleanly
 * during background idle time or on scroll to ensure zero-lag transitions.
 */

export function NarrativeLayers() {
  const activeSceneIndex = useExperienceStore((state) => state.activeSceneIndex);
  const isMobile = useDeviceClass() === 'mobile';

  // Defer Scene02 mounting during initial frame 0 cold load (Scene 02 only reveals at scrollProgress 0.38)
  const [mountScene02, setMountScene02] = useState(() => {
    const s = useExperienceStore.getState();
    return s.activeSceneIndex >= 1 || s.scrollProgress >= 0.20;
  });

  useEffect(() => {
    if (mountScene02) return;
    const unsub = useExperienceStore.subscribe((state) => {
      if (state.activeSceneIndex >= 1 || state.scrollProgress >= 0.20) {
        setMountScene02(true);
      }
    });
    const idleId = typeof window !== 'undefined' && 'requestIdleCallback' in window
      ? (window as any).requestIdleCallback(() => setMountScene02(true), { timeout: 5500 })
      : setTimeout(() => setMountScene02(true), 5000);
    return () => {
      unsub();
      if (typeof window !== 'undefined' && 'cancelIdleCallback' in window && typeof idleId === 'number') {
        (window as any).cancelIdleCallback(idleId);
      } else {
        clearTimeout(idleId as any);
      }
    };
  }, [mountScene02]);

  // Targeted one-step-ahead cancellable prefetch of off-screen narrative scenes
  useEffect(() => {
    let idleId: number | null = null;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    const preloaded = new Set<number>();

    const prefetchForScene = (sceneIndex: number) => {
      // One step ahead: prefetch next scene's DOM narrative chunk
      if (sceneIndex === 0 && !preloaded.has(1)) {
        preloaded.add(1);
        import('./Scene02Prize');
      } else if (sceneIndex === 1 && !preloaded.has(2)) {
        preloaded.add(2);
        import('./Scene03Manifesto');
      } else if (sceneIndex === 2 && !preloaded.has(3)) {
        preloaded.add(3);
        import('./Scene04HowItWorks');
      } else if (sceneIndex === 3 && !preloaded.has(4)) {
        preloaded.add(4);
        import('./Scene05Dares');
      } else if (sceneIndex === 4 && !preloaded.has(5)) {
        preloaded.add(5);
        import('./Scene06Apply');
      }
    };

    const schedulePrefetch = (sceneIndex: number, delay = 800) => {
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
          schedulePrefetch(sceneIndex, 500);
          return;
        }
        prefetchForScene(sceneIndex);
      };

      if (typeof window !== 'undefined') {
        if ('requestIdleCallback' in window) {
          idleId = (window as any).requestIdleCallback(
            (deadline: any) => runPrefetch(deadline),
            { timeout: 2500 }
          );
        } else {
          timerId = setTimeout(() => runPrefetch(), delay);
        }
      }
    };

    // Stagger initial check so Scene 01 startup and overlay clearance take absolute priority
    timerId = setTimeout(() => {
      schedulePrefetch(useExperienceStore.getState().activeSceneIndex, 600);
    }, 5500);

    // Subscribe to scene transitions and scroll initiation to preload the subsequent scene
    let lastScene = useExperienceStore.getState().activeSceneIndex;
    let hasTriggeredScrollPrefetch = false;
    const unsubscribe = useExperienceStore.subscribe((state) => {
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
      unsubscribe();
    };
  }, []);

  return (
    <div
      className="story-narrative-layers"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
        zIndex: 20,
      }}
    >
      {activeSceneIndex <= 1 && <Scene01Hero />}
      <Suspense fallback={null}>
        {mountScene02 && activeSceneIndex <= 2 && <Scene02Prize />}
        {activeSceneIndex >= 1 && activeSceneIndex <= 3 && <Scene03Manifesto />}
        {activeSceneIndex >= 2 && activeSceneIndex <= 4 && <Scene04HowItWorks />}
        {activeSceneIndex >= 3 && activeSceneIndex <= 5 && (
          isMobile && activeSceneIndex === 3 ? (
            // Scene 05 is mounted as Scene 04 enters. Isolate its cold lazy load so
            // its Suspense fallback cannot replace/remount Scene 04 on first visit.
            <Suspense fallback={null}>
              <Scene05Dares />
            </Suspense>
          ) : (
            <Scene05Dares />
          )
        )}
        {activeSceneIndex >= 4 && <Scene06Apply />}
      </Suspense>
    </div>
  );
}
