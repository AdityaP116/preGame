import { useRef, useEffect } from 'react';
import { HeroCopy } from '../../hero/HeroCopy';
import { HeroCTA } from '../../hero/HeroCTA';
import { HeroInteractionManager } from '../../hero/HeroInteractionManager';
import { useExperienceStore } from '../../../store/useExperienceStore';
import { useDeviceClass } from '../../../hooks/useDeviceClass';

/* ==============================================================
 * SCENE 01 — ENTER PREGAME (DOM NARRATIVE LAYER)
 * ==============================================================
 *
 * Houses the locked Hero narrative elements:
 * - PREGAME brand title & subline ("PLAY. DARE. CONNECT.")
 * - "ENTER PREGAME" CTA button with liquidglass styling
 * - Pointer interaction gesture manager
 *
 * Connected directly to the verified Chunk 1 transition logic.
 */

export function Scene01Hero() {
  const deviceClass = useDeviceClass();
  const isMobile = deviceClass === 'mobile';
  const rootRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleSceneReady = () => {
      if (typeof window !== 'undefined') {
        const dismissAfterWarmup = () => {
          const warmup = (window as any).__PREGAME_INITIAL_WARMUP;
          if (warmup && typeof warmup.finally === 'function') {
            void warmup.finally(() => (window as any).__PREGAME_DISMISS_LOADER?.());
            return;
          }

          // The scene-ready frame can beat the pipeline effect by a tick.
          window.addEventListener('pregame:initial-warmup-ready', () => {
            (window as any).__PREGAME_DISMISS_LOADER?.();
          }, { once: true });
        };

        dismissAfterWarmup();
      }
    };

    // If GPU warm-up already finished, dismiss immediately
    if (typeof window !== 'undefined' && (window as any).__PREGAME_SCENE_READY) {
      handleSceneReady();
      return;
    }

    // Dismiss overlay once GPU warm-up completes and Scene 01 is fully ready
    window.addEventListener('pregame:scene-ready', handleSceneReady, { once: true });

    // Safety fallback (8000ms) only in case WebGL initialization fails or hangs
    const fallbackTimer = setTimeout(() => {
      handleSceneReady();
    }, 8000);

    return () => {
      window.removeEventListener('pregame:scene-ready', handleSceneReady);
      clearTimeout(fallbackTimer);
    };
  }, []);

  useEffect(() => {
    return useExperienceStore.subscribe((state) => {
      const scrollProgress = state.scrollProgress;
      const isScene01 = state.activeSceneIndex === 0;
      const fade = isScene01 ? Math.max(0, 1 - Math.max(0, (scrollProgress - 0.08) / 0.20)) : 0;
      
      if (indicatorRef.current) {
        indicatorRef.current.style.opacity = fade.toString();
        indicatorRef.current.style.visibility = fade <= 0.005 ? 'hidden' : 'visible';
      }

      const layerVisible = isScene01 || (state.activeSceneIndex === 1 && state.scrollProgress < 0.28);
      if (rootRef.current) {
        rootRef.current.style.visibility = layerVisible ? 'visible' : 'hidden';
      }
    });
  }, []);

  const nextSceneIndicator = (
    <div
      ref={indicatorRef}
      style={{
        position: isMobile ? 'relative' : 'absolute',
        bottom: isMobile ? 'auto' : 'var(--mobile-scene-nav-bottom, clamp(16px, 3vh, 32px))',
        left: isMobile ? 'auto' : '50%',
        transform: isMobile ? 'none' : 'translateX(-50%)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        opacity: 1, // Controlled imperatively by indicatorRef
        visibility: 'visible',
        pointerEvents: 'none',
        zIndex: 25,
      }}
    >
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 10,
          padding: '8px 18px',
          borderRadius: 9999,
          background: 'rgba(10, 10, 10, 0.75)',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          backdropFilter: 'blur(8px)',
        }}
      >
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: '#e10600',
            boxShadow: '0 0 8px #e10600',
          }}
        />
        <span
          style={{
            fontFamily: 'Arial Narrow, Arial, sans-serif',
            fontSize: 'clamp(11px, 0.85vw, 13px)',
            fontWeight: 700,
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            color: '#d1d5db',
            whiteSpace: 'nowrap',
          }}
        >
          SCROLL DOWN // 02: ₹10,00,000 PRIZE REVEAL
        </span>
      </div>
    </div>
  );

  return (
    <div
      ref={rootRef}
      className="scene-layer scene-layer--01"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
      }}
    >
      <HeroInteractionManager />

      {isMobile ? (
        <div
          className="scene-01-mobile-bottom"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'flex-end',
            paddingBottom: 'var(--mobile-scene-nav-bottom, clamp(16px, 3vh, 32px))',
            gap: 'clamp(8px, 1.5vh, 16px)',
            pointerEvents: 'none',
            zIndex: 25,
            boxSizing: 'border-box',
          }}
        >
          <HeroCopy />
          <HeroCTA />
          {nextSceneIndicator}
        </div>
      ) : (
        <>
          <HeroCopy />
          <HeroCTA />
          {nextSceneIndicator}
        </>
      )}
    </div>
  );
}
