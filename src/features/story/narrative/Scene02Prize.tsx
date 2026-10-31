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
  const isNearScene02 = useExperienceStore((state) =>
    state.activeSceneIndex === 1 ||
    (state.activeSceneIndex === 0 && state.scrollProgress > 0.35) ||
    (state.activeSceneIndex === 2 && (state.sceneProgresses[2] ?? 0) < 0.40)
  );

  if (!isNearScene02) {
    return null;
  }

  return <Scene02PrizeContent />;
}

function Scene02PrizeContent() {
  const deviceClass = useDeviceClass();
  const isMobile = deviceClass === 'mobile';
  const rootRef = useRef<HTMLDivElement>(null);

  const scrollProgress = useExperienceStore((state) => state.scrollProgress);
  const activeSceneIndex = useExperienceStore((state) => state.activeSceneIndex);
  const p2 = useExperienceStore((state) => state.sceneProgresses[2] ?? 0);

  // Smooth Hermite entrance as camera arrives in Scene 02 vault (0.38 -> 0.70)
  const enterProgress = Math.min(1, Math.max(0, (scrollProgress - 0.38) / 0.32));
  const smoothEnter = enterProgress * enterProgress * (3 - 2 * enterProgress);

  // Initial mobile transition state
  const initialStoryProgress = isMobile ? useExperienceStore.getState().storyProgress : 0;
  const initialHandoff = isMobile
    ? Math.min(1, Math.max(0, (initialStoryProgress - MOBILE_TARGETS[1]) / (MOBILE_TARGETS[2] - MOBILE_TARGETS[1])))
    : 0;
  const initialEaseT = initialHandoff * initialHandoff * (3 - 2 * initialHandoff);

  // Smooth exit when Scene 03 begins
  const exitProgress = isMobile
    ? initialEaseT
    : (activeSceneIndex >= 2 ? Math.min(1, p2 * 3.5) : 0);
  const opacity = Math.min(1, Math.max(0, smoothEnter * (1 - exitProgress)));

  const translateY = isMobile ? -initialEaseT * 100 : 0;

  useEffect(() => {
    if (!isMobile) return;
    const el = rootRef.current;
    if (!el) return;

    let prevEase = -1;

    const unsubscribe = useExperienceStore.subscribe((state) => {
      if (state.activeSceneIndex > 2) return;

      const sp = state.storyProgress;
      const mobileHandoff = Math.min(
        1,
        Math.max(0, (sp - MOBILE_TARGETS[1]) / (MOBILE_TARGETS[2] - MOBILE_TARGETS[1])),
      );
      const easeT = mobileHandoff * mobileHandoff * (3 - 2 * mobileHandoff);

      if (Math.abs(easeT - prevEase) < 0.0001) return;
      prevEase = easeT;

      const currentOpacity = Math.min(1, Math.max(0, 1 - easeT));
      const currentTranslateY = -easeT * 100;

      el.style.opacity = currentOpacity.toFixed(4);
      el.style.transform = `translate3d(0, ${currentTranslateY.toFixed(2)}%, 0)`;
      el.style.visibility = currentOpacity <= 0.005 ? 'hidden' : 'visible';
    });

    return unsubscribe;
  }, [isMobile]);

  if (opacity <= 0.005 && !isMobile) {
    return null;
  }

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
        opacity,
        transform: isMobile && translateY !== 0 ? `translate3d(0, ${translateY.toFixed(2)}%, 0)` : undefined,
        willChange: isMobile ? 'transform, opacity' : 'auto',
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
            }}
          >
            SCROLL DOWN // 03: WHAT IS PREGAME?
          </span>
        </div>
      </div>
    </div>
  );
}
