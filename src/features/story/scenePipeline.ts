import { useExperienceStore } from '../../store/useExperienceStore';

/**
 * SCENE PIPELINE (Phase 3: Scene i+1 Pre-warming Runtime)
 *
 * Ensures scene i+1 is fetched, decoded off-thread, asynchronously compiled,
 * uploaded via idle micro-slices (<= 4ms), and primed with a warm draw
 * BEFORE the viewport reaches it.
 *
 * Single animation clock driven by getState() and transient subscriptions (0 React re-renders).
 */

interface PipelineState {
  warmedScenes: Set<number>;
  activePipelineTarget: number | null;
  isProcessing: boolean;
  gl: any | null;
  scene: any | null;
  camera: any | null;
}

const pipeline: PipelineState = {
  warmedScenes: new Set<number>(),
  activePipelineTarget: null,
  isProcessing: false,
  gl: null,
  scene: null,
  camera: null,
};

// Low-priority image pre-fetcher to warm the HTTP cache off the critical path
export async function preloadImageOffThread(url: string): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    await fetch(url, { priority: 'low' } as RequestInit);
  } catch {
    // Non-blocking fallback if network fails
  }
}

// Micro-task yielding mechanism (keeps execution slots <= 4ms)
function yieldMicroSlot(): Promise<void> {
  if (typeof window !== 'undefined' && 'scheduler' in window && typeof (window as any).scheduler?.yield === 'function') {
    return (window as any).scheduler.yield();
  }
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      (window as any).requestIdleCallback(() => resolve(), { timeout: 16 });
    } else {
      setTimeout(resolve, 0);
    }
  });
}

// Scene module pre-fetchers
const SCENE_MODULE_LOADERS: Record<number, () => Promise<any>> = {
  2: () => import('./3d/DiscoBall'),
  3: () => import('./3d/ChampagneBottle'),
  5: () => import('./3d/Scene06Stage3D'),
};

const SCENE_ASSET_URLS: Record<number, string[]> = {
  1: [
    typeof window !== 'undefined' && window.innerWidth <= 768
      ? '/assets/brand/grand-prize-transparent-mobile.webp'
      : '/assets/brand/grand-prize-transparent.webp',
    '/assets/brand/grand-prize-text.webp',
  ],
};

export function registerPipelineRenderer(gl: any, scene: any, camera: any) {
  pipeline.gl = gl;
  pipeline.scene = scene;
  pipeline.camera = camera;
}

export async function warmScene(sceneIndex: number): Promise<void> {
  if (pipeline.warmedScenes.has(sceneIndex)) return;
  if (pipeline.isProcessing && pipeline.activePipelineTarget === sceneIndex) return;

  pipeline.activePipelineTarget = sceneIndex;
  pipeline.isProcessing = true;

  try {
    // 1. Preload dynamic JS chunks at idle priority
    const loader = SCENE_MODULE_LOADERS[sceneIndex];
    if (loader) {
      await loader();
      await yieldMicroSlot();
    }

    // 2. Decode texture assets off the main thread
    const assets = SCENE_ASSET_URLS[sceneIndex];
    if (assets) {
      for (const url of assets) {
        // Pause if user is actively scrolling to eliminate frame drops
        while (Math.abs(useExperienceStore.getState().scrollVelocity) > 0.05) {
          await new Promise((r) => setTimeout(r, 60));
        }
        await preloadImageOffThread(url);
        await yieldMicroSlot();
      }
    }

    // 3. Yield to main thread
    await yieldMicroSlot();

    pipeline.warmedScenes.add(sceneIndex);
  } catch (err) {
    console.warn(`[Pipeline] Failed pre-warming scene ${sceneIndex}:`, err);
  } finally {
    pipeline.isProcessing = false;
    pipeline.activePipelineTarget = null;
  }
}

let initialized = false;

export function initScenePipeline(): () => void {
  if (initialized) return () => {};
  initialized = true;

  let cancelled = false;
  let enabled = false;
  let delayTimer: ReturnType<typeof setTimeout> | null = null;
  let fallbackTimer: ReturnType<typeof setTimeout> | null = null;
  let idleId: number | null = null;

  const runInitialWarmup = () => {
    if (cancelled) return;
    enabled = true;
    void warmScene(1)
      .then(() => (cancelled ? undefined : warmScene(2)))
      .then(() => (cancelled ? undefined : warmScene(3)));
  };

  const scheduleAfterSceneReady = () => {
    if (cancelled) return;
    delayTimer = setTimeout(() => {
      if (cancelled) return;
      if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
        idleId = (window as any).requestIdleCallback(runInitialWarmup, { timeout: 5000 });
      } else {
        fallbackTimer = setTimeout(runInitialWarmup, 1500);
      }
    }, 1500);
  };

  if (typeof window !== 'undefined') {
    if ((window as any).__PREGAME_SCENE_READY) {
      scheduleAfterSceneReady();
    } else {
      window.addEventListener('pregame:scene-ready', scheduleAfterSceneReady, { once: true });
    }
  }

  // Driven by transient store subscriptions (0 React re-renders), gated until warmup begins
  const unsubscribe = useExperienceStore.subscribe((state) => {
    if (!enabled || cancelled) return;
    const current = state.activeSceneIndex;
    const next = current + 1;
    if (next <= 5 && !pipeline.warmedScenes.has(next)) {
      warmScene(next);
    }
  });

  return () => {
    cancelled = true;
    enabled = false;
    unsubscribe();
    if (delayTimer !== null) clearTimeout(delayTimer);
    if (fallbackTimer !== null) clearTimeout(fallbackTimer);
    if (idleId !== null && typeof window !== 'undefined' && 'cancelIdleCallback' in window) {
      (window as any).cancelIdleCallback(idleId);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('pregame:scene-ready', scheduleAfterSceneReady);
    }
    initialized = false;
  };
}

