import { useState, useRef, useCallback, useEffect } from 'react';
import { useExperienceStore } from '../../../store/useExperienceStore';
import { useDeviceClass } from '../../../hooks/useDeviceClass';
import { MOBILE_TARGETS } from '../story.types';

/* ==============================================================
 * SCENE 03 — WHAT IS PREGAME? (THE VILLA PARTY WORLD)
 * ==============================================================
 *
 * Cinematic scroll-driven editorial narrative:
 *
 * Phase 1 (p: 0.00 -> 0.14):
 * - Title "WHAT IS PREGAME?" rises smoothly from below into viewport center.
 *
 * Phase 2 (p: 0.14 -> 0.24):
 * - Title settles FIRMLY and REMAINS LOCKED at viewport center.
 * - Zero points visible. Absolute priority to the core identity question.
 *
 * Phase 3 (p: 0.24 -> 0.34):
 * - Title glides upward smoothly into its top editorial anchor position.
 * - Points remain dormant until title has fully arrived at top.
 *
 * Phase 4 (p: 0.34 -> 0.88):
 * - Clean one-step-per-scroll sequencing across the 6 narrative points.
 * - Point 01 begins ONLY at p = 0.34 (zero overlap with centered heading).
 * - Exact equal 0.09 stride per point:
 *   * Point 01: 0.34 -> 0.43
 *   * Point 02: 0.43 -> 0.52
 *   * Point 03: 0.52 -> 0.61
 *   * Point 04: 0.61 -> 0.70
 *   * Point 05: 0.70 -> 0.79
 *   * Point 06: 0.79 -> 0.88
 * - Perfect reversible symmetry: reverse scrolling reverses points 06 -> 01,
 *   and heading returns to center only AFTER Point 01 has reversed out.
 *
 * Phase 5 (p: 0.88 -> 1.00):
 * - Scene 04 upward physical exit transition.
 */

const smoothstep = (min: number, max: number, value: number) => {
  const x = Math.max(0, Math.min(1, (value - min) / (max - min)));
  return x * x * (3 - 2 * x);
};

interface NarrativeChapter {
  indexLabel: string;
  tag: string;
  quote: string;
  statement: string;
}

const CHAPTERS: readonly NarrativeChapter[] = [
  {
    indexLabel: '01',
    tag: '100 DARES',
    quote: 'You’ve got one chance to prove you’re the most chaotic person in the room.',
    statement: '100 DARES. Do whatever it takes to get noticed.',
  },
  {
    indexLabel: '02',
    tag: 'WILD AUDITIONS',
    quote: 'Think you can handle the pressure? Let’s see.',
    statement: 'WILD AUDITIONS. Unpredictable. Competitive. Pressure-heavy.',
  },
  {
    indexLabel: '03',
    tag: 'ONE VILLA PARTY',
    quote: '',
    statement:
      'Games. Music. Mayhem. Competition. And a bunch of people who definitely should not be left unsupervised together.',
  },
  {
    indexLabel: '04',
    tag: '₹10,00,000',
    quote: '',
    statement: 'Survive every round and you’re playing for ₹10,00,000.',
  },
  {
    indexLabel: '05',
    tag: 'PURE CHAOS',
    quote: '',
    statement:
      'No boring contestants. No predictable moments. Just pure chaos from start to finish.',
  },
  {
    indexLabel: '06',
    tag: 'ENTER PREGAME',
    quote: 'Got the guts? Got the personality?',
    statement: 'Then get in the PREGAME.',
  },
] as const;

const MOBILE_SWIPE_INSTRUCTIONS = [
  'SWIPE LEFT // 02: WILD AUDITIONS',
  'SWIPE LEFT // 03: ONE VILLA PARTY',
  'SWIPE LEFT // 04: ₹10,00,000',
  'SWIPE LEFT // 05: PURE CHAOS',
  'SWIPE LEFT // 06: ENTER PREGAME',
  'SWIPE UP // 04: HOW IT WORKS',
] as const;

export function Scene03Manifesto() {
  const deviceClass = useDeviceClass();
  const isMobile = deviceClass === 'mobile';
  const rootRef = useRef<HTMLDivElement>(null);
  const indicatorCapsuleRef = useRef<HTMLDivElement>(null);
  const shakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isCard1SettledAndShakenRef = useRef(false);

  const triggerIndicatorShake = useCallback(() => {
    const el = indicatorCapsuleRef.current;
    if (!el) return;
    el.classList.remove('scene03-swipe-indicator-attention');
    void el.offsetWidth;
    el.classList.add('scene03-swipe-indicator-attention');
  }, []);

  const clearIndicatorShake = useCallback(() => {
    const el = indicatorCapsuleRef.current;
    if (!el) return;
    el.classList.remove('scene03-swipe-indicator-attention');
  }, []);

  const cancelPendingShakeAndGlow = useCallback(() => {
    if (shakeTimerRef.current !== null) {
      clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = null;
    }
    clearIndicatorShake();
    isCard1SettledAndShakenRef.current = false;
  }, [clearIndicatorShake]);

  const updateCard1SettledState = useCallback(
    (isSettled: boolean, settleDelayMs = 120) => {
      if (!isMobile) return;
      if (isSettled) {
        if (isCard1SettledAndShakenRef.current) return;
        if (shakeTimerRef.current !== null) return;
        shakeTimerRef.current = setTimeout(() => {
          shakeTimerRef.current = null;
          isCard1SettledAndShakenRef.current = true;
          triggerIndicatorShake();
        }, settleDelayMs);
      } else {
        cancelPendingShakeAndGlow();
      }
    },
    [isMobile, triggerIndicatorShake, cancelPendingShakeAndGlow],
  );

  const activeMobileIndex = useExperienceStore((state) => state.scene03MobileIndex);

  const activeSceneIndex = useExperienceStore(
    (state) => state.activeSceneIndex,
  );

  // Retrigger when returning to Card 1 within settled Scene 03 (e.g. swiping back horizontally from Card 2)
  useEffect(() => {
    if (!isMobile) return;
    const sp = useExperienceStore.getState().storyProgress;
    const handoff = Math.min(
      1,
      Math.max(0, (sp - MOBILE_TARGETS[1]) / (MOBILE_TARGETS[2] - MOBILE_TARGETS[1])),
    );
    const exitProg = Math.min(
      1,
      Math.max(0, (sp - MOBILE_TARGETS[2]) / (MOBILE_TARGETS[3] - MOBILE_TARGETS[2])),
    );
    const isScene03Settled = activeSceneIndex === 2 && handoff >= 0.999 && exitProg <= 0.001;
    const isCard1 = activeMobileIndex === 0;

    if (isScene03Settled && isCard1) {
      // Returning horizontally to Card 1 within settled Scene 03:
      // Wait for Card 1's 0.45s entrance/slide motion to settle before shaking
      updateCard1SettledState(true, 450);
    } else if (!isCard1) {
      updateCard1SettledState(false);
    }
  }, [isMobile, activeSceneIndex, activeMobileIndex, updateCard1SettledState]);

  // Clean up attention class once shake animation completes, preserving resting state
  useEffect(() => {
    if (!isMobile) return;
    const el = indicatorCapsuleRef.current;
    if (!el) return;
    const handleAnimEnd = (e: AnimationEvent) => {
      if (e.animationName === 'scene03SwipeIndicatorAttention') {
        el.classList.remove('scene03-swipe-indicator-attention');
      }
    };
    el.addEventListener('animationend', handleAnimEnd);
    return () => {
      el.removeEventListener('animationend', handleAnimEnd);
    };
  }, [isMobile]);

  // On mobile, progress-driven scroll scrubbing is eliminated to avoid 60fps re-renders;
  // transitions are driven directly via rootRef styles.
  const p = useExperienceStore((state) => isMobile ? 0 : (state.sceneProgresses[2] ?? 0));

  // Initial mobile transition from Scene 02 and exit transition to Scene 04
  const currentStoryProgress = isMobile ? useExperienceStore.getState().storyProgress : 0;
  const initialHandoff = isMobile
    ? Math.min(1, Math.max(0, (currentStoryProgress - MOBILE_TARGETS[1]) / (MOBILE_TARGETS[2] - MOBILE_TARGETS[1])))
    : 0;
  const initialEaseT = initialHandoff * initialHandoff * (3 - 2 * initialHandoff);

  const initialExitProgress = isMobile
    ? Math.min(1, Math.max(0, (currentStoryProgress - MOBILE_TARGETS[2]) / (MOBILE_TARGETS[3] - MOBILE_TARGETS[2])))
    : 0;
  const initialExitEaseT = initialExitProgress * initialExitProgress * (3 - 2 * initialExitProgress);

  // Physical scene exit travel upward as Scene 04 approaches (desktop)
  const exitTravelY = Math.max(0, (p - 0.88) / 0.12) * -120;

  // Master fade & handoff envelope
  let masterOpacity = 0;
  let transform = `translateY(${exitTravelY}px)`;

  if (isMobile) {
    if (activeSceneIndex < 2) {
      masterOpacity = Math.min(1, initialEaseT * 1.5);
      const mobileEntryY = (1 - initialEaseT) * 100;
      transform = `translate3d(0, ${mobileEntryY.toFixed(2)}%, 0)`;
    } else if (activeSceneIndex === 2) {
      if (initialHandoff < 1) {
        masterOpacity = Math.min(1, initialEaseT * 1.5);
        const mobileEntryY = (1 - initialEaseT) * 100;
        transform = `translate3d(0, ${mobileEntryY.toFixed(2)}%, 0)`;
      } else if (initialExitProgress > 0) {
        masterOpacity = Math.max(0, 1 - initialExitEaseT * 1.25);
        const mobileGlideY = -initialExitEaseT * 70;
        transform = `translate3d(0, ${mobileGlideY.toFixed(1)}vh, 0)`;
      } else {
        masterOpacity = 1;
        transform = 'translate3d(0, 0px, 0)';
      }
    } else if (activeSceneIndex === 3) {
      masterOpacity = Math.max(0, 1 - initialExitEaseT * 1.25);
      const mobileGlideY = -initialExitEaseT * 70;
      transform = `translate3d(0, ${mobileGlideY.toFixed(1)}vh, 0)`;
    }
  } else {
    if (activeSceneIndex < 2) {
      masterOpacity = Math.min(1, p * 4.0);
    } else if (activeSceneIndex === 2) {
      masterOpacity = p > 0.90 ? Math.max(0, 1 - (p - 0.90) / 0.10) : 1;
    }
  }

  // Heading logic
  const headingEntryP = isMobile ? 1.0 : smoothstep(0.0, 0.12, p);
  const headingEntryY = isMobile ? 0 : (1 - headingEntryP) * (isMobile ? 80 : 120);
  const headingEntryOpacity = isMobile ? 1.0 : headingEntryP;

  const headingUpwardP = isMobile ? 1.0 : smoothstep(0.2, 0.28, p);
  const targetUpwardY = isMobile ? -280 : -320;
  const headingY = isMobile ? targetUpwardY : (headingEntryY + headingUpwardP * targetUpwardY);
  const headingScale = isMobile ? 0.8 : (1.0 - headingUpwardP * (isMobile ? 0.2 : 0.25));

  const footerOpacity = Math.min(1, Math.max(0, (p - 0.74) / 0.10));

  useEffect(() => {
    if (!isMobile) return;
    const el = rootRef.current;
    if (!el) return;

    let prevHandoff = -1;
    let prevExitProgress = -1;

    // Check if user is already visiting settled Scene 03 on mount
    const initialSp = useExperienceStore.getState().storyProgress;
    const initialSceneIdx = useExperienceStore.getState().activeSceneIndex;
    const initialCardIdx = useExperienceStore.getState().scene03MobileIndex;
    const initialHandoffProgress = Math.min(
      1,
      Math.max(0, (initialSp - MOBILE_TARGETS[1]) / (MOBILE_TARGETS[2] - MOBILE_TARGETS[1]))
    );
    const initialExitProg = Math.min(
      1,
      Math.max(0, (initialSp - MOBILE_TARGETS[2]) / (MOBILE_TARGETS[3] - MOBILE_TARGETS[2]))
    );

    const isInitialSettledScene03 =
      initialSceneIdx === 2 && initialHandoffProgress >= 0.999 && initialExitProg <= 0.001;

    if (isInitialSettledScene03 && initialCardIdx === 0) {
      updateCard1SettledState(true, 300);
    }

    const unsubscribe = useExperienceStore.subscribe((state) => {
      const activeIdx = state.activeSceneIndex;
      if (activeIdx < 1 || activeIdx > 3) {
        if (activeIdx > 3) {
          el.style.opacity = '0';
          el.style.visibility = 'hidden';
          el.style.pointerEvents = 'none';
        }
        updateCard1SettledState(false);
        return;
      }

      const sp = state.storyProgress;

      // Handle Scene 03 -> Scene 04 exit glide
      if (sp >= MOBILE_TARGETS[2]) {
        const exitProgress = Math.min(
          1,
          Math.max(0, (sp - MOBILE_TARGETS[2]) / (MOBILE_TARGETS[3] - MOBILE_TARGETS[2]))
        );

        const isScene03Settled = activeIdx === 2 && exitProgress <= 0.001;
        updateCard1SettledState(isScene03Settled && state.scene03MobileIndex === 0, 120);

        if (Math.abs(exitProgress - prevExitProgress) < 0.0001) return;
        prevExitProgress = exitProgress;
        prevHandoff = 1;

        const easeT = exitProgress * exitProgress * (3 - 2 * exitProgress);
        const currentOpacity = Math.max(0, 1 - easeT * 1.25);
        const currentGlideY = -easeT * 70;

        if (currentOpacity <= 0.005) {
          el.style.opacity = '0';
          el.style.visibility = 'hidden';
          el.style.pointerEvents = 'none';
        } else {
          el.style.opacity = currentOpacity.toFixed(4);
          el.style.visibility = 'visible';
          el.style.pointerEvents = exitProgress <= 0.15 ? 'auto' : 'none';
          el.style.transform = `translate3d(0, ${currentGlideY.toFixed(1)}vh, 0)`;
        }
        return;
      }

      // Handle Scene 02 -> Scene 03 entry handoff (sp < MOBILE_TARGETS[2])
      prevExitProgress = 0;
      const mobileHandoff = Math.min(
        1,
        Math.max(0, (sp - MOBILE_TARGETS[1]) / (MOBILE_TARGETS[2] - MOBILE_TARGETS[1]))
      );

      // Keep indicator still while entering; trigger shake only after Scene 03 is fully in viewport and settled
      const isScene03Settled = activeIdx === 2 && mobileHandoff >= 0.999;
      updateCard1SettledState(isScene03Settled && state.scene03MobileIndex === 0, 120);

      if (Math.abs(mobileHandoff - prevHandoff) < 0.0001) return;
      prevHandoff = mobileHandoff;

      const easeT = mobileHandoff * mobileHandoff * (3 - 2 * mobileHandoff);
      const currentOpacity = mobileHandoff >= 1 ? 1 : Math.min(1, easeT * 1.5);
      const currentEntryY = (1 - easeT) * 100;

      if (currentOpacity <= 0.005) {
        el.style.opacity = '0';
        el.style.visibility = 'hidden';
        el.style.pointerEvents = 'none';
      } else {
        el.style.opacity = currentOpacity.toFixed(4);
        el.style.visibility = 'visible';
        el.style.pointerEvents = mobileHandoff >= 0.85 ? 'auto' : 'none';

        if (mobileHandoff < 1) {
          el.style.transform = `translate3d(0, ${currentEntryY.toFixed(2)}%, 0)`;
        } else {
          el.style.transform = 'translate3d(0, 0px, 0)';
        }
      }
    });

    return () => {
      unsubscribe();
      cancelPendingShakeAndGlow();
    };
  }, [isMobile, updateCard1SettledState, cancelPendingShakeAndGlow]);

  if (masterOpacity <= 0.01 && !isMobile) {
    return null;
  }

  return (
    <div
      ref={rootRef}
      className="scene-layer scene-layer--03"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: isMobile ? (initialHandoff >= 0.85 && initialExitProgress <= 0.15 ? 'auto' : 'none') : 'none',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 'clamp(20px, 4vw, 56px)',
        opacity: masterOpacity,
        transform,
        visibility: isMobile && masterOpacity <= 0.005 ? 'hidden' : 'visible',
        willChange: isMobile ? 'transform, opacity' : 'auto',
        zIndex: 25,
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at center, rgba(3, 3, 3, 0.78) 0%, rgba(3, 3, 3, 0.40) 55%, transparent 85%)',
          pointerEvents: 'none',
          opacity: Math.min(1, p * 2.2),
        }}
      />

      {/* Section Headline */}
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: `translate(-50%, calc(-50% + ${headingY}px)) scale(${headingScale})`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: isMobile ? 10 : 14,
          textAlign: 'center',
          opacity: headingEntryOpacity,
          zIndex: 30,
          width: 'max-content',
          maxWidth: '92vw',
          padding: isMobile ? '12px 18px' : '20px 36px',
          borderRadius: 20,
          background: isMobile
            ? 'radial-gradient(ellipse at center, rgba(3, 3, 3, 0.94) 0%, rgba(3, 3, 3, 0.72) 60%, transparent 100%)'
            : 'radial-gradient(ellipse at center, rgba(3, 3, 3, 0.82) 0%, rgba(3, 3, 3, 0.45) 60%, transparent 100%)',
          backdropFilter: isMobile ? 'none' : 'blur(14px)',
          WebkitBackdropFilter: isMobile ? 'none' : 'blur(14px)',
          willChange: 'transform, opacity',
        }}
      >
        {/* Section Pill Badge */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: isMobile ? 8 : 11,
            padding: isMobile ? '6px 16px' : '8px 22px',
            borderRadius: 9999,
            background: 'rgba(225, 6, 0, 0.16)',
            border: '1.5px solid rgba(225, 6, 0, 0.50)',
            boxShadow: '0 0 18px rgba(225, 6, 0, 0.35)',
          }}
        >
          <span
            style={{
              width: isMobile ? 7 : 9,
              height: isMobile ? 7 : 9,
              borderRadius: '50%',
              background: '#e10600',
              boxShadow: '0 0 10px #e10600',
            }}
          />
          <span
            style={{
              fontFamily: 'Arial Narrow, Arial, sans-serif',
              fontSize: isMobile ? '14px' : 'clamp(12px, 0.9vw, 15px)',
              fontWeight: 900,
              letterSpacing: isMobile ? '0.18em' : '0.24em',
              textTransform: 'uppercase',
              color: '#e10600',
              textShadow: '0 0 14px rgba(225, 6, 0, 0.45)',
            }}
          >
            03 // WHAT IS PREGAME?
          </span>
        </div>

        {/* Section Title */}
        <h2
          style={{
            margin: 0,
            fontFamily: 'Arial Black, Arial, sans-serif',
            fontSize: isMobile
              ? 'clamp(32px, 8vw, 42px)'
              : 'clamp(44px, 4.5vw, 68px)',
            fontWeight: 900,
            letterSpacing: '-0.04em',
            lineHeight: 0.96,
            color: '#ffffff',
            textTransform: 'uppercase',
            textShadow: `
              0 2px 4px rgba(0, 0, 0, 0.95),
              0 8px 32px rgba(0, 0, 0, 0.95)
            `,
          }}
        >
          WHAT IS PREGAME?
        </h2>
      </div>

      {/* Dynamic Narrative Points Container */}
      <div
        className="scene-03-cards-container"
        data-scene03-cards="true"
        style={{
          position: 'absolute',
          top: isMobile ? '48%' : '52%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: 'min(94vw, 980px)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          pointerEvents: isMobile ? 'auto' : 'none',
          zIndex: 28,
          touchAction: isMobile ? 'none' : 'auto',
        }}
      >
        {CHAPTERS.map((chapter, index) => {
          const POINTS_START = 0.28;
          const POINT_STRIDE = 0.10;

          const startP = POINTS_START + index * POINT_STRIDE;
          const enterEndP = startP + 0.025;
          const exitStartP = index === 5 ? 0.855 : startP + 0.075;
          const endP = index === 5 ? 0.88 : startP + POINT_STRIDE;

          let itemOpacity = 0;
          let translateY = 0;
          let translateX = 0;
          let shouldUnmount = false;

          if (isMobile) {
            const MOBILE_END = 0.88;

            if (p > MOBILE_END) {
              const exit = smoothstep(MOBILE_END, MOBILE_END + 0.05, p);
              itemOpacity = Math.max(0, 1 - exit);
              translateY = -exit * 24;
              shouldUnmount = p > MOBILE_END + 0.05;
            } else {
              // Immediately established and settled from the very first frame of Scene 03
              itemOpacity = 1;
              translateY = 0;
              shouldUnmount = false;
            }

            const offset = index - activeMobileIndex;
            translateX = offset * 110;

            if (Math.abs(offset) > 1) {
              itemOpacity = 0;
            }
          } else {
            if (p < startP) {
              itemOpacity = 0;
              translateY = 24;
            } else if (p >= startP && p < enterEndP) {
              const enterFactor = smoothstep(startP, enterEndP, p);
              itemOpacity = enterFactor;
              translateY = (1 - enterFactor) * 24;
            } else if (p >= enterEndP && p <= exitStartP) {
              itemOpacity = 1;
              translateY = 0;
            } else if (p > exitStartP && p <= endP) {
              const exitFactor = smoothstep(exitStartP, endP, p);
              itemOpacity = 1 - exitFactor;
              translateY = -exitFactor * 24;
            } else {
              itemOpacity = 0;
              translateY = -24;
            }
            if (itemOpacity <= 0.005) shouldUnmount = true;
          }

          if (shouldUnmount) {
            return null;
          }

          return (
            <div
              key={chapter.tag}
              style={{
                position: 'absolute',
                width: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: isMobile ? 12 : 'clamp(14px, 2.2vh, 24px)',
                transform: isMobile
                  ? `translate3d(${translateX}%, ${translateY.toFixed(1)}px, 0)`
                  : `translate3d(0, ${translateY.toFixed(1)}px, 0)`,
                opacity: itemOpacity,
                willChange: 'transform, opacity',
                transition: isMobile ? 'transform 0.45s cubic-bezier(0.25, 1, 0.5, 1)' : 'none',
              }}
            >
              {/* Chapter Tagline */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <span
                  style={{
                    fontFamily: 'Arial Narrow, Arial, sans-serif',
                    fontSize: isMobile
                      ? 'clamp(15px, 4.2vw, 18px)'
                      : 'clamp(22px, 2vw, 30px)',
                    fontWeight: 900,
                    letterSpacing: isMobile ? '0.18em' : '0.25em',
                    color: '#ff2020',
                    textTransform: 'uppercase',
                    textShadow:
                      '0 0 16px rgba(255, 32, 32, 0.5), 0 2px 8px rgba(0, 0, 0, 0.9)',
                  }}
                >
                  {chapter.indexLabel} — {chapter.tag}
                </span>
              </div>

              {/* Optional Introductory Quote */}
              {chapter.quote && (
                <p
                  style={{
                    margin: 0,
                    maxWidth: 860,
                    fontFamily: 'Arial Narrow, Arial, sans-serif',
                    fontSize: isMobile
                      ? 'clamp(15px, 4.2vw, 18px)'
                      : 'clamp(21px, 1.85vw, 30px)',
                    fontWeight: 700,
                    lineHeight: 1.35,
                    letterSpacing: '0.02em',
                    color: '#f0f0f0',
                    textTransform: 'uppercase',
                    textShadow: `
                      0 2px 4px rgba(0, 0, 0, 0.98),
                      0 8px 28px rgba(0, 0, 0, 0.95)
                    `,
                  }}
                >
                  “{chapter.quote}”
                </p>
              )}

              {/* Core Statement */}
              <p
                style={{
                  margin: 0,
                  maxWidth: 960,
                  fontFamily: 'Arial Black, Arial, sans-serif',
                  fontSize: isMobile
                    ? 'clamp(28px, 7.5vw, 36px)'
                    : 'clamp(28px, 2.75vw, 48px)',
                  fontWeight: 900,
                  lineHeight: 1.22,
                  letterSpacing: '-0.025em',
                  color: '#ffffff',
                  textTransform: 'uppercase',
                  textShadow: `
                    0 2px 4px rgba(0, 0, 0, 0.98),
                    0 8px 32px rgba(0, 0, 0, 0.95)
                  `,
                }}
              >
                {chapter.statement}
              </p>

              {/* Step indicator dots */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  marginTop: isMobile ? 8 : 12,
                  transform: isMobile ? 'translate3d(0, -1vh, 0)' : 'none',
                }}
              >
                {CHAPTERS.map((_, dotIdx) => {
                  const isActiveDot = isMobile ? dotIdx === activeMobileIndex : dotIdx === index;
                  return (
                    <div
                      key={dotIdx}
                      style={{
                        width: isActiveDot
                          ? isMobile ? 24 : 32
                          : isMobile ? 6 : 8,
                        height: isMobile ? 3 : 4,
                        borderRadius: 2,
                        background: isActiveDot
                          ? '#e10600'
                          : 'rgba(255, 255, 255, 0.25)',
                        boxShadow: isActiveDot
                          ? '0 0 10px rgba(225, 6, 0, 0.75)'
                          : 'none',
                        transition: 'all 0.25s ease',
                      }}
                    />
                  );
                })}
              </div>

            </div>
          );
        })}
      </div>

      {/* Mobile Fixed Screen Swipe Instruction */}
      {isMobile && (
        <div
          style={{
            position: 'absolute',
            bottom: 'calc(var(--mobile-scene-nav-bottom, clamp(16px, 3vh, 32px)) + 2vh)',
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            opacity: 1,
            pointerEvents: 'none',
            zIndex: 40,
            transition: 'opacity 0.25s ease-out',
          }}
        >
          <div
            ref={indicatorCapsuleRef}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 11,
              padding: '11px 22px',
              borderRadius: 9999,
              background: isMobile ? 'rgba(10, 10, 10, 0.94)' : 'rgba(10, 10, 10, 0.86)',
              border: '1px solid rgba(255, 255, 255, 0.20)',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.6), 0 0 14px rgba(225, 6, 0, 0.15)',
              backdropFilter: isMobile ? 'none' : 'blur(10px)',
              WebkitBackdropFilter: isMobile ? 'none' : 'blur(10px)',
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: '#e10600',
                boxShadow: '0 0 10px #e10600',
                flexShrink: 0,
              }}
            />
            <span
              style={{
                fontFamily: 'Arial Narrow, Arial, sans-serif',
                fontSize: 'clamp(12.5px, 3.4vw, 14px)',
                fontWeight: 800,
                letterSpacing: '0.15em',
                textTransform: 'uppercase',
                color: '#ffffff',
                whiteSpace: 'nowrap',
              }}
            >
              {MOBILE_SWIPE_INSTRUCTIONS[activeMobileIndex] ?? 'SWIPE LEFT // NEXT CARD'}
            </span>
          </div>
        </div>
      )}

      {/* Sub-narrative scroll indicator leading into Scene 04 (Desktop only) */}
      {!isMobile && footerOpacity > 0.01 && (
        <div
          style={{
            position: 'absolute',
            bottom: 'clamp(16px, 3vh, 32px)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 6,
            opacity: footerOpacity,
            pointerEvents: 'none',
          }}
        >
          <span
            style={{
              fontFamily: 'Arial Narrow, Arial, sans-serif',
              fontSize: 'clamp(10px, 0.8vw, 12px)',
              fontWeight: 700,
              letterSpacing: '0.22em',
              color: '#888888',
              textTransform: 'uppercase',
            }}
          >
            SCENE 03 COMPLETE
          </span>
          <span
            style={{
              fontFamily: 'Arial Narrow, Arial, sans-serif',
              fontSize: 'clamp(11px, 0.85vw, 13px)',
              fontWeight: 800,
              letterSpacing: '0.14em',
              color: '#e10600',
              textTransform: 'uppercase',
            }}
          >
            CONTINUE SCROLLING // 04: HOW IT WORKS
          </span>
        </div>
      )}
    </div>
  );
}
