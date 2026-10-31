import { lazy, Suspense, useEffect } from 'react';
import { Scene01Hero } from './Scene01Hero';
import { Scene02Prize } from './Scene02Prize';
import { useExperienceStore } from '../../../store/useExperienceStore';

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

  // Background idle & scroll-triggered prefetch of off-screen narrative scenes
  useEffect(() => {
    let idleId: number | null = null;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    const prefetchNextScenes = () => {
      import('./Scene03Manifesto');
      import('./Scene04HowItWorks');
      import('./Scene05Dares');
      import('./Scene06Apply');
    };

    if (typeof window !== 'undefined') {
      if ('requestIdleCallback' in window) {
        idleId = (window as any).requestIdleCallback(prefetchNextScenes, { timeout: 2500 });
      } else {
        timerId = setTimeout(prefetchNextScenes, 1200);
      }
    }

    // Also trigger prefetch if user scrolls before idle fires
    const unsubscribe = useExperienceStore.subscribe((state) => {
      if (state.scrollProgress > 0.02 || state.activeSceneIndex >= 1) {
        prefetchNextScenes();
        unsubscribe();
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
      {activeSceneIndex === 0 && <Scene01Hero />}
      {activeSceneIndex >= 0 && activeSceneIndex <= 2 && <Scene02Prize />}
      <Suspense fallback={null}>
        {activeSceneIndex >= 1 && activeSceneIndex <= 3 && <Scene03Manifesto />}
        {activeSceneIndex >= 2 && activeSceneIndex <= 4 && <Scene04HowItWorks />}
        {activeSceneIndex >= 3 && activeSceneIndex <= 5 && <Scene05Dares />}
        {activeSceneIndex >= 4 && <Scene06Apply />}
      </Suspense>
    </div>
  );
}
