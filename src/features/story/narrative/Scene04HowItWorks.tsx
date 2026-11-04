import { useExperienceStore } from '../../../store/useExperienceStore';
import { useDeviceClass } from '../../../hooks/useDeviceClass';
import { useRef, useEffect, useLayoutEffect } from 'react';
import { MOBILE_TARGETS } from '../story.types';

/* ==============================================================
 * SCENE 04 — HOW IT WORKS (DOM NARRATIVE LAYER)
 * ==============================================================
 *
 * Cinematic scroll-driven editorial composition:
 * - Left-aligned editorial typography ("HOW IT WORKS"):
 *   * Enters smoothly from below with Scene 04 (p: 0.0 -> 0.16)
 *   * Settles firmly into its middle-left position
 *   * Remains rock-solid anchored throughout Container 01 -> 02 -> 03 (p: 0.16 -> 0.90)
 *   * Moves upward with Scene 04 only during the final exit (p: 0.90 -> 1.00)
 * - Three liquid-glass / frosted containers (01, 02, 03):
 *   * Container 03 100% matches Container 01 and 02 in width, height, padding,
 *     border treatment, blur, typography, and visual weight.
 *   * Calibrated scroll ranges giving Container 03 a full settled reading holding moment.
 *   * Cinematic layered spatial placement preserving negative space for the 3D champagne bottle.
 *   * Pure direct scroll scrubbing (zero laggy CSS transitions).
 */

const smoothstep = (min: number, max: number, value: number) => {
  const x = Math.max(0, Math.min(1, (value - min) / (max - min)));
  return x * x * (3 - 2 * x);
};

interface StepData {
  num: string;
  title: string;
  desc: string;
}

const STEPS: readonly StepData[] = [
  {
    num: '01',
    title: 'THE SELECTION',
    desc: 'Complete 10 crazy challenges, record them, and send us your videos. Your PREGAME journey starts here. Show us your boldest moves, wildest ideas, and most chaotic personality. Boring need not apply.',
  },
  {
    num: '02',
    title: 'THE CHAOS ',
    desc: 'Three wild rounds packed with mind games, dares, unpredictable people, and surprises. Bring your energy, and get ready for total chaos. Here, being normal is the real challenge!'
    ,
  },
  {
    num: '03',
    title: 'THE ₹10 LAKH TAKEOVER ',
    desc: 'A house party, crazy games, a treasure hunt, a pool, new friends, and ₹10,00,000 on the line. Everyone wants the prize, but only ONE takes it home. Will you be the last one standing—or watch someone else take your ₹10 lakh?',
  },
] as const;

export { Scene04AuroraBackground } from './Scene04AuroraBackground';

export function Scene04HowItWorks() {
  const deviceClass = useDeviceClass();
  const isMobile = deviceClass === 'mobile';
  const scene04Step = useExperienceStore((state) => state.scene04MobileStep);

  const rootRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const indicatorRef = useRef<HTMLDivElement>(null);

  // Dirty-flag cache refs: skip DOM writes when values haven't meaningfully changed
  const prevMasterOpacity = useRef(-1);
  const prevHidden = useRef(true);
  const prevCardX = useRef([-1, -1, -1]);
  const prevCardY = useRef([-1, -1, -1]);
  const prevCardOpacity = useRef([-1, -1, -1]);
  const prevDotState = useRef([-1, -1, -1]); // 0 = inactive, 1 = established
  const prevIndicatorOpacity = useRef(-1);
  const prevHeadingOpacity = useRef(-1);
  const prevHeadingY = useRef(-99999);

  // Invalidate dirty cache on render so that if React rewrites DOM attributes during
  // re-render, the subsequent layout update will unconditionally synchronize the DOM.
  prevMasterOpacity.current = -1;
  prevHidden.current = true;
  prevCardX.current = [-1, -1, -1];
  prevCardY.current = [-1, -1, -1];
  prevCardOpacity.current = [-1, -1, -1];
  prevDotState.current = [-1, -1, -1];
  prevIndicatorOpacity.current = -1;
  prevHeadingOpacity.current = -1;
  prevHeadingY.current = -99999;

  // Threshold for float comparison (sub-pixel precision)
  const EPS = 0.002;

  const update = () => {
    const state = useExperienceStore.getState();
    const activeSceneIndex = state.activeSceneIndex;

    // Early exit: Scene 04 is index 3. Only process when scene 2/3/4 are active.
    if (activeSceneIndex < 2 || activeSceneIndex > 4) {
      if (!prevHidden.current && rootRef.current) {
        rootRef.current.style.opacity = '0';
        rootRef.current.style.visibility = 'hidden';
        rootRef.current.style.pointerEvents = 'none';
        prevHidden.current = true;
        prevMasterOpacity.current = 0;
      }
      return;
    }

    if (isMobile) {
      const sp = state.storyProgress;

      // Synchronized mobile transition between Scene 03 and Scene 04
      // (sp between MOBILE_TARGETS[2] and MOBILE_TARGETS[3])
      if (sp >= MOBILE_TARGETS[2] && sp <= MOBILE_TARGETS[3]) {
        const transitionProgress = Math.min(
          1,
          Math.max(0, (sp - MOBILE_TARGETS[2]) / (MOBILE_TARGETS[3] - MOBILE_TARGETS[2]))
        );
        const easeT = transitionProgress * transitionProgress * (3 - 2 * transitionProgress);

        if (!rootRef.current) return;

        if (transitionProgress <= 0.005) {
          if (!prevHidden.current) {
            rootRef.current.style.opacity = '0';
            rootRef.current.style.visibility = 'hidden';
            rootRef.current.style.pointerEvents = 'none';
            prevHidden.current = true;
            prevMasterOpacity.current = 0;
          }
          if (headingRef.current) {
            headingRef.current.style.transition = 'none';
            headingRef.current.style.opacity = '0';
            headingRef.current.style.transform = 'translate3d(0, 74vh, 0)';
            prevHeadingY.current = 74;
            prevHeadingOpacity.current = 0;
          }
          return;
        }

        if (prevHidden.current) {
          rootRef.current.style.display = 'block';
          rootRef.current.style.visibility = 'visible';
          prevHidden.current = false;
        }

        rootRef.current.style.pointerEvents = transitionProgress >= 0.85 ? 'auto' : 'none';
        const masterOpacity = Math.min(1, easeT * 1.3);
        if (Math.abs(masterOpacity - prevMasterOpacity.current) > EPS) {
          rootRef.current.style.opacity = masterOpacity.toFixed(3);
          prevMasterOpacity.current = masterOpacity;
        }

        // Synchronized mobile heading entrance from below in sync with Scene 03 upward glide
        if (headingRef.current && state.scene04MobileStep === 0) {
          headingRef.current.style.transition = 'none';
          const headingOffsetVh = (1 - easeT) * 45;
          const headingY = 24 + headingOffsetVh;
          const headingOpacity = Math.min(1, easeT * 1.25);

          if (
            Math.abs(headingOpacity - prevHeadingOpacity.current) > EPS ||
            Math.abs(headingY - prevHeadingY.current) > 0.3
          ) {
            headingRef.current.style.opacity = headingOpacity.toFixed(3);
            headingRef.current.style.transform = `translate3d(0, ${headingY.toFixed(1)}vh, 0)`;
            prevHeadingOpacity.current = headingOpacity;
            prevHeadingY.current = headingY;
          }
        }
        return;
      }

      // If before Scene 03 / Scene 04 boundary (Scene 01, 02, early 03)
      if (sp < MOBILE_TARGETS[2]) {
        if (!prevHidden.current && rootRef.current) {
          rootRef.current.style.opacity = '0';
          rootRef.current.style.visibility = 'hidden';
          rootRef.current.style.pointerEvents = 'none';
          prevHidden.current = true;
          prevMasterOpacity.current = 0;
        }
        if (headingRef.current) {
          headingRef.current.style.transition = 'none';
          headingRef.current.style.opacity = '0';
          headingRef.current.style.transform = 'translate3d(0, 74vh, 0)';
          prevHeadingY.current = 74;
          prevHeadingOpacity.current = 0;
        }
        return;
      }

      // Synchronized mobile exit transition to Scene 05
      // (sp between MOBILE_TARGETS[6] and MOBILE_TARGETS[7])
      if (sp >= MOBILE_TARGETS[6]) {
        const exitProgress = Math.min(
          1,
          Math.max(0, (sp - MOBILE_TARGETS[6]) / (MOBILE_TARGETS[7] - MOBILE_TARGETS[6]))
        );
        const easeT = exitProgress * exitProgress * (3 - 2 * exitProgress);

        if (!rootRef.current) return;

        if (exitProgress >= 0.995) {
          if (!prevHidden.current) {
            rootRef.current.style.opacity = '0';
            rootRef.current.style.visibility = 'hidden';
            rootRef.current.style.pointerEvents = 'none';
            rootRef.current.style.display = 'none';
            rootRef.current.style.transform = 'translate3d(0, -70vh, 0)';
            prevHidden.current = true;
            prevMasterOpacity.current = 0;
          }
          return;
        }

        if (prevHidden.current) {
          rootRef.current.style.display = 'block';
          rootRef.current.style.visibility = 'visible';
          prevHidden.current = false;
        }

        const masterOpacity = Math.max(0, 1 - easeT * 1.25);
        const mobileGlideY = -easeT * 70;

        rootRef.current.style.pointerEvents = exitProgress <= 0.15 ? 'auto' : 'none';
        rootRef.current.style.transform = `translate3d(0, ${mobileGlideY.toFixed(1)}vh, 0)`;

        if (Math.abs(masterOpacity - prevMasterOpacity.current) > EPS) {
          rootRef.current.style.opacity = masterOpacity.toFixed(3);
          prevMasterOpacity.current = masterOpacity;
        }
        return;
      }

      // If at Scene 04 (sp between MOBILE_TARGETS[3] and MOBILE_TARGETS[6])
      if (activeSceneIndex === 3) {
        if (prevHidden.current && rootRef.current) {
          rootRef.current.style.display = 'block';
          rootRef.current.style.visibility = 'visible';
          prevHidden.current = false;
        }
        if (rootRef.current && Math.abs(1 - prevMasterOpacity.current) > EPS) {
          rootRef.current.style.opacity = '1';
          rootRef.current.style.pointerEvents = 'auto';
          prevMasterOpacity.current = 1;
        }
        if (rootRef.current) {
          rootRef.current.style.transform = 'translate3d(0, 0px, 0)';
        }
        if (headingRef.current && state.scene04MobileStep === 0) {
          headingRef.current.style.transition = '';
          if (prevHeadingY.current !== 24 || prevHeadingOpacity.current !== 1) {
            headingRef.current.style.opacity = '1';
            headingRef.current.style.transform = 'translate3d(0, 24vh, 0)';
            prevHeadingY.current = 24;
            prevHeadingOpacity.current = 1;
          }
        }
        return;
      }

      return;
    }

    const p = state.sceneProgresses[3] ?? 0;
    const pPrev = state.sceneProgresses[2] ?? 0;

    // Master opacity envelope: seamlessly crossfades with Scene 03's exit (0.90 - 1.00)
    // without dropping to 0 at the boundary, preventing background light flicker or double fades.
    let masterOpacity = 0;
    if (activeSceneIndex === 2 && pPrev > 0.90) {
      masterOpacity = (pPrev - 0.90) / 0.10;
    } else if (activeSceneIndex === 3) {
      if (p > 0.90) {
        masterOpacity = Math.max(0, 1 - smoothstep(0.90, 1.0, p));
      } else {
        masterOpacity = 1;
      }
    }
    // activeSceneIndex === 4: masterOpacity stays 0 (exit complete)

    if (!rootRef.current) return;

    if (masterOpacity <= 0.005) {
      if (!prevHidden.current) {
        rootRef.current.style.opacity = '0';
        rootRef.current.style.visibility = 'hidden';
        rootRef.current.style.pointerEvents = 'none';
        prevHidden.current = true;
        prevMasterOpacity.current = 0;
      }
      // Pre-position elements at arrival origin before entrance so initial appearance is seamless
      if (headingRef.current && (prevHeadingY.current !== 50 || prevHeadingOpacity.current !== 0)) {
        headingRef.current.style.transform = 'translate3d(0,50.0px,0)';
        headingRef.current.style.opacity = '0';
        prevHeadingY.current = 50;
        prevHeadingOpacity.current = 0;
      }
      for (let i = 0; i < 3; i++) {
        const cardEl = cardRefs.current[i];
        if (cardEl && (prevCardX.current[i] !== 34 || prevCardY.current[i] !== 20 || prevCardOpacity.current[i] !== 0)) {
          cardEl.style.transform = 'translate3d(34.0px,20.0px,0)';
          cardEl.style.opacity = '0';
          cardEl.style.visibility = 'hidden';
          cardEl.style.pointerEvents = 'none';
          prevCardX.current[i] = 34;
          prevCardY.current[i] = 20;
          prevCardOpacity.current[i] = 0;
        }
      }
      return;
    }

    if (prevHidden.current) {
      rootRef.current.style.visibility = 'visible';
      rootRef.current.style.pointerEvents = 'none';
      prevHidden.current = false;
    }

    if (Math.abs(masterOpacity - prevMasterOpacity.current) > EPS) {
      rootRef.current.style.opacity = masterOpacity.toFixed(3);
      prevMasterOpacity.current = masterOpacity;
    }

    // Physical exit travel upward as Scene 05 approaches
    const exitP = smoothstep(0.90, 1.0, p);
    const exitTravelY = exitP * -130;

    // Heading entry
    if (headingRef.current) {
      const headingEntryP = smoothstep(0.0, 0.14, p);
      const headingTranslateY = (1 - headingEntryP) * 50 + exitTravelY;
      const headingOpacity = headingEntryP;

      if (Math.abs(headingOpacity - prevHeadingOpacity.current) > EPS ||
        Math.abs(headingTranslateY - prevHeadingY.current) > 0.3) {
        headingRef.current.style.opacity = headingOpacity.toFixed(3);
        headingRef.current.style.transform = `translate3d(0,${headingTranslateY.toFixed(1)}px,0)`;
        prevHeadingOpacity.current = headingOpacity;
        prevHeadingY.current = headingTranslateY;
      }
    }

    // 2D Card slide entries — inline smoothstep to avoid array allocation
    const c1Progress = smoothstep(0.14, 0.28, p);
    const c2Progress = smoothstep(0.38, 0.52, p);
    const c3Progress = smoothstep(0.62, 0.76, p);

    const slideMultiplier = 34;

    // Unrolled tight loop for 3 cards
    for (let i = 0; i < 3; i++) {
      const progress = i === 0 ? c1Progress : i === 1 ? c2Progress : c3Progress;
      const slideX = (1 - progress) * slideMultiplier;
      const slideY = (1 - progress) * 20 + exitTravelY;
      const opacity = progress;

      const cardEl = cardRefs.current[i];
      if (cardEl) {
        // Only write to DOM when values changed meaningfully
        if (Math.abs(slideX - prevCardX.current[i]) > 0.3 ||
          Math.abs(slideY - prevCardY.current[i]) > 0.3 ||
          Math.abs(opacity - prevCardOpacity.current[i]) > EPS) {
          cardEl.style.transform = `translate3d(${slideX.toFixed(1)}px,${slideY.toFixed(1)}px,0)`;
          cardEl.style.opacity = opacity.toFixed(3);
          cardEl.style.visibility = opacity > 0.005 ? 'visible' : 'hidden';
          cardEl.style.pointerEvents = opacity > 0.8 ? 'auto' : 'none';
          prevCardX.current[i] = slideX;
          prevCardY.current[i] = slideY;
          prevCardOpacity.current[i] = opacity;
        }
      }

      // Dot indicator — only write on state transition
      const dotEl = dotRefs.current[i];
      if (dotEl) {
        const dotState = progress > 0.6 ? 1 : 0;
        if (dotState !== prevDotState.current[i]) {
          dotEl.style.backgroundColor = dotState ? '#e10600' : 'rgba(255, 255, 255, 0.2)';
          dotEl.style.transform = dotState ? 'scaleX(3.5)' : 'scaleX(1)';
          prevDotState.current[i] = dotState;
        }
      }
    }

    // Sub-narrative scroll indicator leading into Scene 05
    if (indicatorRef.current) {
      const indicatorOpacity =
        activeSceneIndex === 3
          ? smoothstep(0.72, 0.84, p) * (1 - smoothstep(0.94, 1.0, p))
          : 0;
      if (Math.abs(indicatorOpacity - prevIndicatorOpacity.current) > EPS) {
        indicatorRef.current.style.opacity = indicatorOpacity.toFixed(3);
        indicatorRef.current.style.visibility = indicatorOpacity > 0.01 ? 'visible' : 'hidden';
        prevIndicatorOpacity.current = indicatorOpacity;
      }
    }
  };

  // Synchronous layout effect: executes before paint on initial mount and re-renders
  useLayoutEffect(() => {
    update();
  });

  // Store subscription: updates DOM immediately during scrolling
  useEffect(() => {
    const unsubscribe = useExperienceStore.subscribe(() => {
      update();
    });

    return () => {
      unsubscribe();
    };
  }, [isMobile]);

  return (
    <div
      ref={rootRef}
      className="scene-layer scene-layer--04"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        opacity: 0,
        visibility: 'hidden',
        zIndex: 26,
        contain: 'layout style paint',
      }}
    >
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: isMobile ? 'column' : 'row',
          alignItems: isMobile ? 'center' : 'center',
          justifyContent: isMobile ? 'center' : 'space-between',
          gap: isMobile ? 8 : 0,
          padding: isMobile
            ? 'clamp(20px, 3.5vh, 36px) 16px 20px'
            : 'clamp(24px, 4.5vh, 64px) clamp(24px, 5.0vw, 84px)',
          boxSizing: 'border-box',
        }}
      >
        {/* Left Editorial Header */}
        <div
          ref={headingRef}
          style={{
            maxWidth: isMobile ? '100%' : 'min(480px, 38vw)',
            width: isMobile ? '100%' : 'auto',
            display: 'flex',
            flexDirection: 'column',
            alignItems: isMobile ? 'center' : 'flex-start',
            textAlign: isMobile ? 'center' : 'left',
            gap: isMobile ? 6 : 'clamp(14px, 2.2vh, 22px)',
            pointerEvents: 'none',
            zIndex: 30,
            padding: isMobile ? '8px 14px' : '20px 26px',
            borderRadius: 16,
            background:
              'radial-gradient(ellipse at 35% 50%, rgba(2, 2, 2, 0.88) 0%, rgba(2, 2, 2, 0.55) 65%, transparent 100%)',
            willChange: 'transform, opacity',
            opacity: isMobile ? undefined : 0,
            transform: isMobile
              ? scene04Step === 0
                ? 'translate3d(0, 24vh, 0)'
                : 'translate3d(0, -32px, 0)'
              : 'translate3d(0, 50px, 0)',
            transition: isMobile
              ? 'transform 0.50s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.4s ease'
              : undefined,
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: isMobile ? '4px 10px' : '6px 14px',
              borderRadius: 9999,
              background: 'rgba(225, 6, 0, 0.14)',
              border: '1px solid rgba(225, 6, 0, 0.42)',
              alignSelf: isMobile ? 'center' : 'flex-start',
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
                fontSize: isMobile ? '10px' : 'clamp(11px, 0.85vw, 13px)',
                fontWeight: 800,
                letterSpacing: '0.22em',
                textTransform: 'uppercase',
                color: '#e10600',
              }}
            >
              04 // THE MECHANICS
            </span>
          </div>

          <h2
            style={{
              margin: 0,
              fontFamily: 'Arial Black, Arial, sans-serif',
              fontSize: isMobile
                ? 'clamp(26px, 6.8vw, 38px)'
                : 'clamp(44px, 4.2vw, 68px)',
              fontWeight: 900,
              letterSpacing: isMobile ? '-0.03em' : '-0.04em',
              lineHeight: 1,
              color: '#ffffff',
              textTransform: 'uppercase',
              whiteSpace: isMobile ? 'nowrap' : 'normal',
              textShadow: `
                0 2px 4px rgba(0, 0, 0, 0.95),
                0 8px 32px rgba(0, 0, 0, 0.95)
              `,
            }}
          >
            {isMobile ? 'HOW IT WORKS' : (
              <>
                HOW IT
                <br />
                WORKS
              </>
            )}
          </h2>

          <p
            style={{
              margin: 0,
              fontFamily: 'Arial, sans-serif',
              fontSize: isMobile
                ? 'clamp(11px, 3.0vw, 13px)'
                : 'clamp(13px, 1.0vw, 16px)',
              lineHeight: isMobile ? 1.35 : 1.5,
              color: '#a0a0a0',
              maxWidth: isMobile ? 320 : undefined,
            }}
          >
            The road to ₹10 lakh gets wild from step one.
          </p>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: isMobile ? 'center' : 'flex-start',
              gap: 8,
              marginTop: 4,
            }}
          >
            {STEPS.map((step, idx) => (
              <div
                key={step.num}
                ref={(el) => {
                  dotRefs.current[idx] = el;
                }}
                style={{
                  width: 8,
                  height: 3,
                  borderRadius: 2,
                  background: isMobile
                    ? scene04Step > idx
                      ? '#e10600'
                      : 'rgba(255, 255, 255, 0.2)'
                    : 'rgba(255, 255, 255, 0.2)',
                  transform: isMobile
                    ? scene04Step > idx
                      ? 'scaleX(3.5)'
                      : 'scaleX(1)'
                    : 'scaleX(1)',
                  transformOrigin: 'left center',
                  willChange: 'transform, background-color',
                  transition: isMobile
                    ? 'transform 0.35s ease, background-color 0.35s ease'
                    : undefined,
                }}
              />
            ))}
          </div>
        </div>

        {/* Right 2D Cards Column */}
        <div
          style={{
            maxWidth: isMobile ? '100%' : 'clamp(460px, 40vw, 540px)',
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: isMobile ? 10 : 'clamp(16px, 2.2vh, 24px)',
            pointerEvents: isMobile ? (scene04Step > 0 ? 'auto' : 'none') : 'none',
            zIndex: 30,
            marginRight: isMobile ? 0 : 'clamp(28px, 4.5vw, 84px)',
            transform: isMobile ? 'translate3d(0, -26px, 0)' : undefined,
            transition: isMobile ? 'transform 0.48s cubic-bezier(0.22, 1, 0.36, 1)' : undefined,
          }}
        >
          {STEPS.map((step, idx) => {
            const isCardActive = idx === scene04Step - 1;
            const isCardRevealed = idx < scene04Step;

            const mobileCardOpacity = isCardRevealed ? (isCardActive ? 1 : 0.82) : 0;
            const mobileCardTransform = isCardRevealed
              ? 'translate3d(0, 0px, 0)'
              : 'translate3d(0, 36px, 0)';
            const mobileCardVisibility = isCardRevealed ? 'visible' : 'hidden';
            const mobileCardPointerEvents = isCardRevealed ? 'auto' : 'none';
            const mobileBorderLeft = isCardActive
              ? '3px solid #e10600'
              : '3px solid rgba(225, 6, 0, 0.55)';
            const mobileBoxShadow = isCardActive
              ? '0 0 24px rgba(225, 6, 0, 0.32), 0 16px 40px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255, 255, 255, 0.15)'
              : '0 12px 32px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.10)';

            return (
              <div
                key={step.num}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                style={{
                  width: '100%',
                  maxWidth: isMobile ? 380 : undefined,
                  minHeight: isMobile ? 102 : 132,
                  boxSizing: 'border-box',
                  background: 'rgba(10, 10, 10, 0.94)',
                  border: '1px solid rgba(255, 255, 255, 0.14)',
                  borderLeft: isMobile ? mobileBorderLeft : '3px solid rgba(225, 6, 0, 0.75)',
                  borderRadius: isMobile ? 12 : 10,
                  padding: isMobile
                    ? '14px 18px'
                    : 'clamp(18px, 2.0vh, 26px) clamp(22px, 2.0vw, 32px)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  gap: isMobile ? 6 : 10,
                  position: 'relative',
                  overflow: 'hidden',
                  boxShadow: isMobile
                    ? mobileBoxShadow
                    : '0 20px 48px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.10)',
                  willChange: 'transform, opacity',
                  opacity: isMobile ? mobileCardOpacity : 0,
                  transform: isMobile ? mobileCardTransform : 'translate3d(34px, 20px, 0)',
                  visibility: isMobile ? (mobileCardVisibility as any) : 'hidden',
                  pointerEvents: isMobile ? (mobileCardPointerEvents as any) : 'none',
                  contain: 'layout style paint',
                  transition: isMobile
                    ? 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.4s ease'
                    : undefined,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                  }}
                >
                  <span
                    style={{
                      fontFamily: 'Arial Narrow, Arial, sans-serif',
                      fontSize: isMobile ? '24px' : 'clamp(22px, 2.2vw, 28px)',
                      fontWeight: 900,
                      color: '#e10600',
                      lineHeight: 1,
                      letterSpacing: '0.04em',
                    }}
                  >
                    {step.num}
                  </span>
                  <span
                    style={{
                      width: isMobile ? 48 : 42,
                      height: 1.5,
                      background: 'rgba(225, 6, 0, 0.65)',
                    }}
                  />
                </div>

                <h3
                  style={{
                    margin: 0,
                    fontFamily: 'Arial Narrow, Arial, sans-serif',
                    fontSize: isMobile
                      ? 'clamp(15px, 4.4vw, 19px)'
                      : 'clamp(16px, 1.3vw, 20px)',
                    fontWeight: 900,
                    letterSpacing: '0.09em',
                    color: '#ffffff',
                    textTransform: 'uppercase',
                  }}
                >
                  {step.title}
                </h3>

                <p
                  style={{
                    margin: 0,
                    fontFamily: 'Arial, sans-serif',
                    fontSize: isMobile
                      ? 'clamp(12px, 3.4vw, 14px)'
                      : 'clamp(13px, 1.0vw, 15px)',
                    lineHeight: isMobile ? 1.45 : 1.6,
                    color: '#b8b8b8',
                  }}
                >
                  {step.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Sub-narrative scroll indicator leading into Scene 05 */}
      <div
        ref={indicatorRef}
        style={{
          position: 'absolute',
          bottom: 'var(--mobile-scene-nav-bottom, clamp(16px, 3vh, 32px))',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          opacity: isMobile ? (scene04Step === 3 ? 1 : 0) : 0,
          visibility: isMobile ? (scene04Step === 3 ? 'visible' : 'hidden') : 'hidden',
          pointerEvents: 'none',
          zIndex: 30,
          transition: isMobile ? 'opacity 0.4s ease' : undefined,
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            padding: '8px 18px',
            borderRadius: 9999,
            background: 'rgba(10, 10, 10, 0.88)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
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
            SCROLL DOWN // 05: DARES / CHALLENGES
          </span>
        </div>
      </div>
    </div>
  );
}
