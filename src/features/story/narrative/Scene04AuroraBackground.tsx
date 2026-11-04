import { useExperienceStore } from '../../../store/useExperienceStore';
import { useRef, useLayoutEffect } from 'react';
import { MOBILE_TARGETS } from '../story.types';

const smoothstep = (min: number, max: number, value: number) => {
  const x = Math.max(0, Math.min(1, (value - min) / (max - min)));
  return x * x * (3 - 2 * x);
};

/* ==============================================================
 * SCENE 04 AURORA AMBIENT LIGHTING BACKGROUND
 * ==============================================================
 * Subtle red, blue, and violet aurora-like glows behind the
 * cards, text, bottle, and cash rain. Pure lightweight CSS
 * radial gradients with zero canvas, WebGL, or per-frame JS.
 * Rendered behind HeroScene so the 3D champagne bottle remains
 * clearly in the foreground with soft lights visible around it.
 * ============================================================== */
export function Scene04AuroraBackground() {
  const bgRef = useRef<HTMLDivElement>(null);
  const prevOpacity = useRef(-1);
  const prevHidden = useRef(true);

  useLayoutEffect(() => {
    const update = () => {
      const state = useExperienceStore.getState();
      const activeSceneIndex = state.activeSceneIndex;

      // Early exit: Scene 04 is index 3. Only process when scene 2/3/4 are active.
      if (activeSceneIndex < 2 || activeSceneIndex > 4) {
        if (!prevHidden.current && bgRef.current) {
          bgRef.current.style.opacity = '0';
          bgRef.current.style.visibility = 'hidden';
          prevHidden.current = true;
          prevOpacity.current = 0;
        }
        return;
      }

      const isMobile = window.innerWidth < 768;
      const pPrev = state.sceneProgresses[2] ?? 0;
      const pNext = state.sceneProgresses[4] ?? 0;
      const p = state.sceneProgresses[3] ?? 0;

      let opacity = 0;
      if (isMobile) {
        const sp = state.storyProgress;
        if (sp >= MOBILE_TARGETS[2] && sp <= MOBILE_TARGETS[3]) {
          const progress03To04 = Math.min(
            1,
            Math.max(0, (sp - MOBILE_TARGETS[2]) / (MOBILE_TARGETS[3] - MOBILE_TARGETS[2]))
          );
          opacity = progress03To04;
        } else if (sp >= MOBILE_TARGETS[6]) {
          const progress04To05 = Math.min(
            1,
            Math.max(0, (sp - MOBILE_TARGETS[6]) / (MOBILE_TARGETS[7] - MOBILE_TARGETS[6]))
          );
          opacity = Math.max(0, 1 - progress04To05);
        } else if (activeSceneIndex === 3) {
          opacity = 1;
        }
      } else {
        if (activeSceneIndex === 2 && pPrev > 0.90) {
          opacity = (pPrev - 0.90) / 0.10;
        } else if (activeSceneIndex === 3) {
          if (p > 0.90) {
            opacity = Math.max(0, 1 - smoothstep(0.90, 1.0, p));
          } else {
            opacity = 1;
          }
        }
      }

      if (!bgRef.current) return;

      if (opacity <= 0.005) {
        if (!prevHidden.current) {
          bgRef.current.style.opacity = '0';
          bgRef.current.style.visibility = 'hidden';
          prevHidden.current = true;
          prevOpacity.current = 0;
        }
        return;
      }

      if (prevHidden.current) {
        bgRef.current.style.visibility = 'visible';
        prevHidden.current = false;
      }

      if (Math.abs(opacity - prevOpacity.current) > 0.002) {
        bgRef.current.style.opacity = opacity.toFixed(3);
        prevOpacity.current = opacity;
      }
    };

    update();
    return useExperienceStore.subscribe(update);
  }, []);

  return (
    <div
      ref={bgRef}
      className="scene04-aurora-bg"
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 0,
        opacity: 0,
        visibility: 'hidden',
        overflow: 'hidden',
      }}
    >
      <div
        className="scene04-aurora-glow"
        style={{
          position: 'absolute',
          inset: '-8%',
          width: '116%',
          height: '116%',
          pointerEvents: 'none',
          background: [
            /* Left crimson/red aurora ribbon */
            'radial-gradient(ellipse 46% 66% at 16% 36%, rgba(225, 10, 30, 0.24) 0%, rgba(180, 0, 45, 0.12) 42%, transparent 70%)',
            /* Upper-left crimson flare */
            'radial-gradient(ellipse 34% 44% at 10% 12%, rgba(225, 6, 0, 0.18) 0%, rgba(160, 0, 30, 0.08) 48%, transparent 72%)',
            /* Electric blue/cyan vertical ribbon */
            'radial-gradient(ellipse 32% 76% at 65% 38%, rgba(0, 160, 255, 0.26) 0%, rgba(0, 95, 235, 0.14) 45%, transparent 72%)',
            /* Lower curving blue aurora sweep (below card 03) */
            'radial-gradient(ellipse 36% 54% at 35% 82%, rgba(0, 180, 255, 0.22) 0%, rgba(10, 110, 230, 0.10) 48%, transparent 72%)',
            /* Rich violet/magenta blending ribbon across cards 02 & 03 */
            'radial-gradient(ellipse 45% 52% at 46% 54%, rgba(160, 35, 215, 0.22) 0%, rgba(185, 20, 140, 0.10) 44%, transparent 68%)',
            /* Upper violet/purple ambient atmosphere */
            'radial-gradient(ellipse 40% 40% at 54% 16%, rgba(130, 30, 200, 0.16) 0%, transparent 62%)',
            /* Subtle dark vignette to preserve edge contrast */
            'radial-gradient(ellipse 88% 88% at 50% 50%, transparent 45%, rgba(2, 2, 2, 0.55) 80%, rgba(2, 2, 2, 0.92) 100%)',
          ].join(', '),
          willChange: 'transform, opacity',
        }}
      />
    </div>
  );
}
