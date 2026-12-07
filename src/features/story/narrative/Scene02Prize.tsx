import { useRef, useEffect } from 'react';
import { useExperienceStore } from '../../../store/useExperienceStore';
import { useDeviceClass } from '../../../hooks/useDeviceClass';
import { MOBILE_TARGETS } from '../story.types';

/* ==============================================================
 * SCENE 02 — ₹10,00,000 PRIZE REVEAL (DOM NARRATIVE LAYER)
 * ==============================================================
 *
 * Editorial HUD layer framing the subterranean 3D mirror prize.
 * Visible while exploring Scene 02 in the story runway.
 */

export function Scene02Prize() {
  const deviceClass = useDeviceClass();
  const isMobile = deviceClass === 'mobile';
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    let prevOpacity = -1;
    let prevTranslateY = -999;

    const unsubscribe = useExperienceStore.subscribe((state) => {
      const activeSceneIndex = state.activeSceneIndex;
      const scrollProgress = state.scrollProgress;
      const p2 = state.sceneProgresses[2] ?? 0;

      let currentOpacity = 0;
      let currentTranslateY = 0;

      if (isMobile) {
        if (activeSceneIndex > 2) {
          currentOpacity = 0;
          currentTranslateY = 0;
        } else {
          // Entrance envelope: Hermite smooth curve as camera descends into Scene 02 vault (0.38 -> 0.70).
          // Keeps Scene 02 HUD strictly hidden in Scene 01 so it never bleeds or overlaps Scene 01 content.
          const enterProgress = Math.min(1, Math.max(0, (scrollProgress - 0.38) / 0.32));
          const smoothEnter = enterProgress * enterProgress * (3 - 2 * enterProgress);

          // Exit envelope: smooth handoff gliding up into Scene 03
          const sp = state.storyProgress;
          const mobileHandoff = Math.min(
            1,
            Math.max(0, (sp - MOBILE_TARGETS[1]) / (MOBILE_TARGETS[2] - MOBILE_TARGETS[1])),
          );
          const easeT = mobileHandoff * mobileHandoff * (3 - 2 * mobileHandoff);
          const exitOpacity = Math.min(1, Math.max(0, 1 - easeT));

          currentOpacity = Math.min(1, Math.max(0, smoothEnter * exitOpacity));
          currentTranslateY = -easeT * 100;
        }
      } else {
        // Desktop smooth Hermite entrance as camera arrives in Scene 02 vault (0.38 -> 0.70)
        const enterProgress = Math.min(1, Math.max(0, (scrollProgress - 0.38) / 0.32));
        const smoothEnter = enterProgress * enterProgress * (3 - 2 * enterProgress);
        const exitProgress = activeSceneIndex >= 2 ? Math.min(1, p2 * 3.5) : 0;
        currentOpacity = Math.min(1, Math.max(0, smoothEnter * (1 - exitProgress)));
        currentTranslateY = 0;
      }

      if (
        Math.abs(currentOpacity - prevOpacity) < 0.0001 &&
        Math.abs(currentTranslateY - prevTranslateY) < 0.01
      ) {
        return;
      }

      prevOpacity = currentOpacity;
      prevTranslateY = currentTranslateY;

      el.style.opacity = currentOpacity.toFixed(4);
      if (isMobile) {
        el.style.transform = `translate3d(0, ${currentTranslateY.toFixed(2)}%, 0)`;
      }
      el.style.visibility = currentOpacity <= 0.005 ? 'hidden' : 'visible';
    });

    return unsubscribe;
  }, [isMobile]);

  // Initial render styles from state
  const initialOpacity = (() => {
    const state = useExperienceStore.getState();
    const idx = state.activeSceneIndex;
    if (idx === 1) return 1;
    if (idx === 0) {
      const enter = Math.min(1, Math.max(0, (state.scrollProgress - 0.38) / 0.32));
      return enter * enter * (3 - 2 * enter);
    }
    return 0;
  })();

  return (
    <div
      ref={rootRef}
      className="scene-layer scene-layer--02"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: isMobile ? '16px 20px' : 'clamp(20px, 4vw, 48px)',
        paddingTop: isMobile ? '80px' : 'clamp(80px, 10vh, 120px)',
        opacity: initialOpacity,
        visibility: initialOpacity <= 0.005 ? 'hidden' : 'visible',
        zIndex: 24,
      }}
    >
      {/* Top Header HUD */}
      <div
        style={{
          display: 'flex',
          flexDirection: isMobile ? 'column' : 'row',
          justifyContent: isMobile ? 'center' : 'flex-end',
          alignItems: isMobile ? 'center' : 'flex-start',
          gap: isMobile ? 8 : 0,
          width: '100%',
          position: 'relative',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            width: isMobile ? '100%' : 'auto',
            alignItems: 'center',
            position: isMobile ? 'relative' : 'absolute',
            left: isMobile ? 'auto' : '50%',
            transform: isMobile ? 'none' : 'translateX(-50%)',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: isMobile ? '5px 14px' : '6px 18px',
              borderRadius: 9999,
              background: 'rgba(225, 6, 0, 0.16)',
              border: '1.5px solid rgba(225, 6, 0, 0.50)',
              boxShadow: '0 0 18px rgba(225, 6, 0, 0.35)',
              alignSelf: 'center',
            }}
          >
            <span
              style={{
                width: isMobile ? 6 : 8,
                height: isMobile ? 6 : 8,
                borderRadius: '50%',
                background: '#e10600',
                boxShadow: '0 0 10px #e10600',

              }}
            />
            <span
              style={{
                fontFamily: 'Arial Narrow, Arial, sans-serif',
                fontSize: isMobile ? '11px' : 'clamp(12px, 0.9vw, 15px)',
                fontWeight: 900,
                letterSpacing: isMobile ? '0.18em' : '0.24em',
                textTransform: 'uppercase',
                color: '#e10600',
                textShadow: '0 0 14px rgba(225, 6, 0, 0.45)',
                whiteSpace: 'nowrap',
              }}
            >
              02 // AND FOR THE LAST ONE STANDING
            </span>
          </div>
          <span
            style={{
              fontFamily: 'Arial Narrow, Arial, sans-serif',
              fontSize: isMobile ? '11px' : 'clamp(12px, 0.95vw, 15px)',
              fontWeight: 600,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: '#888888',
              paddingLeft: isMobile ? 0 : 4,
              textAlign: 'center',
            }}
          >
            PRIZE POOL
          </span>
        </div>

        <div
          style={{
            textAlign: isMobile ? 'center' : 'right',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
            marginTop: isMobile ? 2 : 0,
          }}
        >
          <span
            style={{
              fontFamily: 'Arial Narrow, Arial, sans-serif',
              fontSize: isMobile ? '11px' : 'clamp(11px, 0.85vw, 13px)',
              fontWeight: 700,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: '#d4d4d8',
            }}
          >
            HIGH VELOCITY SURVIVAL
          </span>
          <span
            style={{
              fontFamily: 'Arial Narrow, Arial, sans-serif',
              fontSize: isMobile ? '10px' : 'clamp(10px, 0.8vw, 12px)',
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: '#71717a',
            }}
          >
            ONLY ONE SURVIVOR CLAIMS
          </span>
        </div>
      </div>

      {/* Bottom Sub-Narrative Indicator */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          width: isMobile ? 'auto' : '100%',
          position: isMobile ? 'absolute' : 'relative',
          bottom: isMobile ? 'var(--mobile-scene-nav-bottom, clamp(16px, 3vh, 32px))' : undefined,
          left: isMobile ? '50%' : undefined,
          transform: isMobile ? 'translateX(-50%)' : undefined,
          paddingBottom: isMobile ? 0 : 'clamp(12px, 2vh, 24px)',
          zIndex: isMobile ? 25 : undefined,
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            padding: '8px 18px',
            borderRadius: 9999,
            background: isMobile ? 'rgba(10, 10, 10, 0.92)' : 'rgba(10, 10, 10, 0.75)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            backdropFilter: isMobile ? 'none' : 'blur(8px)',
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
            }}
          >
            SCROLL DOWN // 03: WHAT IS PREGAME?
          </span>
        </div>
      </div>
    </div>
  );
}
