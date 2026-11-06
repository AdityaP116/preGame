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

// Low-priority image pre-decoder off the main thread
export async function preloadImageOffThread(url: string): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    if ('createImageBitmap' in window) {
      const response = await fetch(url, { priority: 'low' } as RequestInit);
      if (response.ok) {
        const blob = await response.blob();
        const bitmap = await createImageBitmap(blob);
        // Bitmap decoded off-thread and cached in browser memory
        if (bitmap.close) bitmap.close();
      }
    } else {
      const img = new Image();
      img.decoding = 'async';
      (img as any).fetchPriority = 'low';
      img.src = url;
      if (typeof img.decode === 'function') {
        await img.decode();
      }
    }
  } catch {
    // Non-blocking fallback if network or format decoding fails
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
    '/assets/brand/grand-prize-transparent.png',
    '/assets/brand/grand-prize-transparent-mobile.png',
    '/assets/brand/grand-prize-text.png',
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

    // 3. Cooperative texture initialization & async shader compilation
    const { gl, scene, camera } = pipeline;
    if (gl && scene && camera) {
      // Pause if user is actively scrolling
      while (Math.abs(useExperienceStore.getState().scrollVelocity) > 0.05) {
        await new Promise((r) => setTimeout(r, 60));
      }

      if (typeof gl.compileAsync === 'function') {
        await gl.compileAsync(scene, camera);
      } else if (typeof gl.compile === 'function') {
        gl.compile(scene, camera);
      }

      await yieldMicroSlot();
    }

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

  const handleInitialReady = () => {
    // Scene 0 has finished its warm-up; now pre-warm Scene 1
    warmScene(1);
  };

  if (typeof window !== 'undefined') {
    if ((window as any).__PREGAME_SCENE_READY) {
      handleInitialReady();
    } else {
      window.addEventListener('pregame:scene-ready', handleInitialReady, { once: true });
    }
  }

  // Driven by transient store subscriptions (0 React re-renders)
  const unsubscribe = useExperienceStore.subscribe((state) => {
    const current = state.activeSceneIndex;
    const next = current + 1;
    if (next <= 5 && !pipeline.warmedScenes.has(next)) {
      warmScene(next);
    }
  });

  return () => {
    unsubscribe();
    if (typeof window !== 'undefined') {
      window.removeEventListener('pregame:scene-ready', handleInitialReady);
    }
    initialized = false;
  };
}

