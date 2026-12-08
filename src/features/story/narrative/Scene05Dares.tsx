import { useEffect, useMemo, useCallback, useRef, useState } from 'react';
import { useExperienceStore } from '../../../store/useExperienceStore';
import { useUIStore } from '../../../store/useUIStore';
import { useDeviceClass } from '../../../hooks/useDeviceClass';
import { soundManager } from '../../../lib/soundManager';
import { MOBILE_TARGETS } from '../story.types';

/* ==============================================================
 * SCENE 05 — DARES / CHALLENGES (DOM NARRATIVE LAYER)
 * ==============================================================
 *
 * Cinematic horizontal reel controlled by vertical page scroll.
 * Rotates / advances physical chapters of the PREGAME competition:
 *
 * 
 * ROUND 01 — THE 100 DARES
 * ROUND 02 — THE CHAOS AUDITION
 * ROUND 03 — THE PREGAME FINALE
 *
 * Typography & Readability Pass:
 * - High-impact editorial hierarchy with increased body text (17-19px desktop)
 * - Clear vertical rhythm with professional bullet points (•)
 * - Increased Round 03 container height to eliminate internal scrollbars
 * - Locked motion, reel choreography, and frosted-glass visual systems
 */

const smoothstep = (min: number, max: number, value: number) => {
  const x = Math.max(0, Math.min(1, (value - min) / (max - min)));
  return x * x * (3 - 2 * x);
};

interface RoundCardData {
  roundBadge: string;
  roundTitle: string;
  hook: string;
  hookHighlight?: string;
  points: Array<{
    text: string;
    highlights?: string[];
  }>;
  impactLines: string[];
}

const ROUNDS_DATA: readonly RoundCardData[] = [
  {
    roundBadge: 'ROUND 01 ⚡',
    roundTitle: 'THE 100 DARES',
    hook: '₹10 LAKHS STARTS HERE. 💰',
    hookHighlight: '₹10 LAKHS',
    points: [
      {
        text: '100 dares. Pick ANY 10.',
        highlights: ['ANY 10'],
      },
      {
        text: 'Do them. Film them. Go absolutely feral. 💀',
        highlights: ['Go absolutely feral.'],
      },
      {
        text: 'Make strangers stare. Make your friends lose it. Show us why YOU belong in PREGAME.',
        highlights: ['YOU belong in PREGAME.'],
      },
      {
        text: '10 dares. One shot. One step closer to ₹10 LAKHS.',
        highlights: ['One shot.', '₹10 LAKHS.'],
      },
    ],
    impactLines: ['Think you’re crazy enough? Prove it. 🔥'],
  },
  {
    roundBadge: 'ROUND 02 ⚡',
    roundTitle: 'THE CHAOS AUDITION',
    hook: 'Made it through the dares? Now shit gets real. ',
    hookHighlight: 'Now shit gets real.',
    points: [
      {
        text: 'Come face the PREGAME crew IRL.',
        highlights: ['PREGAME crew IRL.'],
      },
      {
        text: 'Wild challenges. Random twists. Surprise attacks. Zero time to prepare. 💀',
        highlights: ['Surprise attacks.', 'Zero time to prepare.'],
      },
      {
        text: 'We’re not looking for the most normal person in the room.',
      },
      {
        text: 'We’re looking for the one who can OWN the chaos.',
        highlights: ['OWN the chaos.'],
      },
    ],
    impactLines: ['Make it through Round 2 and the Villa Party is waiting. '],
  },
  {
    roundBadge: 'ROUND 03 ⚡',
    roundTitle: 'THE PREGAME FINALE',
    hook: 'THIS IS WHAT YOU CAME FOR. 💰',
    hookHighlight: 'THIS IS WHAT YOU CAME FOR.',
    points: [
      {
        text: 'You made it through the dares.',
      },
      {
        text: 'You survived the chaos audition.',
      },
      {
        text: 'Now it’s time for the BIG ONE.',
        highlights: ['the BIG ONE.', 'BIG ONE.'],
      },
      {
        text: 'Welcome to the PREGAME VILLA PARTY. 🎉',
        highlights: ['PREGAME VILLA PARTY.'],
      },
      {
        text: 'Music. Games. Insane challenges. Plot twists. Party madness.',
      },
      {
        text: 'Everyone wants the same thing: ₹10 LAKHS.',
        highlights: ['₹10 LAKHS.'],
      },
      {
        text: 'But only ONE contestant walks away with it.',
        highlights: ['only ONE contestant', 'ONE contestant'],
      },
      {
        text: 'No retries. No second chances.',
        highlights: ['No retries. No second chances.'],
      },
      {
        text: 'Bring your A-game. Bring your personality. Bring the chaos.',
        highlights: ['Bring the chaos.'],
      },
    ],
    impactLines: ['₹10,00,000. ONE WINNER.', 'LET THE FINAL PARTY BEGIN. ⚡'],
  },
] as const;

const MOBILE_SWIPE_INSTRUCTIONS = [
  'SWIPE LEFT // ROUND 02: THE AUDITION',
  'SWIPE LEFT // ROUND 03: THE FINALE',
  'SWIPE LEFT // 06: ENTER PREGAME',
] as const;

export function Scene05Dares() {
  const deviceClass = useDeviceClass();
  const isMobile = deviceClass === 'mobile';

  const activeSceneIndex = useExperienceStore((state) => state.activeSceneIndex);
  const p = useExperienceStore((state) => state.sceneProgresses[4] ?? 0);
  const pNext = useExperienceStore((state) => state.sceneProgresses[5] ?? 0);
  const scene05MobileIndex = useExperienceStore((state) => state.scene05MobileIndex);

  const rootRef = useRef<HTMLDivElement>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const lastTriggerTimeRef = useRef<number>(0);
  const [isPressed, setIsPressed] = useState(false);

  // Initial mobile transition progress from Scene 04
  const currentStoryProgress = isMobile ? useExperienceStore.getState().storyProgress : 0;
  const initialMobileHandoff = isMobile
    ? Math.min(1, Math.max(0, (currentStoryProgress - MOBILE_TARGETS[6]) / (MOBILE_TARGETS[7] - MOBILE_TARGETS[6])))
    : 0;
  const initialMobileEaseT = initialMobileHandoff * initialMobileHandoff * (3 - 2 * initialMobileHandoff);
  const initialMobileGlideY = (1 - initialMobileEaseT) * 70;
  const initialMobileOpacity = initialMobileHandoff < 0.005 ? 0 : Math.min(1, initialMobileEaseT * 1.25);

  const handleOpenDaresList = useCallback((e?: React.SyntheticEvent | Event) => {
    if (e) {
      e.stopPropagation();
    }
    soundManager.playButtonClick();
    useExperienceStore.getState().setScene05MobileIndex(0);
    useUIStore.getState().setMenuOpen(false);
    useUIStore.getState().setActiveModal('dares');
  }, []);

  const handleTriggerOpen = useCallback((e?: React.SyntheticEvent | Event) => {
    const now = Date.now();
    if (now - lastTriggerTimeRef.current < 350) {
      return;
    }
    lastTriggerTimeRef.current = now;
    handleOpenDaresList(e);
  }, [handleOpenDaresList]);

  const handleCtaTouchStart = useCallback((e: React.TouchEvent) => {
    e.stopPropagation();
    setIsPressed(true);
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  }, []);

  const handleCtaTouchMove = useCallback((e: React.TouchEvent) => {
    e.stopPropagation();
  }, []);

  const handleCtaTouchEnd = useCallback((e: React.TouchEvent) => {
    e.stopPropagation();
    setTimeout(() => setIsPressed(false), 120);
    if (!touchStartRef.current) return;
    const touch = e.changedTouches[0];
    const dx = Math.abs(touch.clientX - touchStartRef.current.x);
    const dy = Math.abs(touch.clientY - touchStartRef.current.y);
    touchStartRef.current = null;
    // Movement under 12px indicates an intentional tap rather than a swipe
    if (dx < 12 && dy < 12) {
      if (e.cancelable) {
        e.preventDefault();
      }
      handleTriggerOpen(e);
    }
  }, [handleTriggerOpen]);

  const handleCtaTouchCancel = useCallback((e: React.TouchEvent) => {
    e.stopPropagation();
    setIsPressed(false);
    touchStartRef.current = null;
  }, []);

  /* ============================================================
   * UNIFIED SCENE 05 -> SCENE 06 CONTINUOUS HANDOFF PROGRESS
   * ============================================================
   * Seamless mathematical bridge across the scene index boundary:
   * Scene 05 departure: p in [0.88, 1.00] -> handoffT in [0.0, 0.5]
   * Scene 06 arrival:   pNext in [0.00, 0.24] -> handoffT in [0.5, 1.0]
   */
  let handoffT = 0;
  if (activeSceneIndex === 4) {
    if (p >= 0.88) {
      handoffT = 0.5 * ((p - 0.88) / 0.12);
    }
  } else if (activeSceneIndex === 5) {
    if (pNext <= 0.24) {
      handoffT = 0.5 + 0.5 * (pNext / 0.24);
    } else {
      handoffT = 1.0;
    }
  } else if (activeSceneIndex > 5) {
    handoffT = 1.0;
  }
  const easeHandoff = handoffT * handoffT * (3 - 2 * handoffT);

  // Master fade envelope
  const masterOpacity = useMemo(() => {
    if (activeSceneIndex === 4) {
      if (isMobile) {
        if (handoffT > 0) return Math.max(0, 1 - smoothstep(0.0, 0.80, easeHandoff));
        return 1;
      }
      if (p < 0.12) return smoothstep(0.0, 0.12, p);
      if (handoffT > 0) return Math.max(0, 1 - smoothstep(0.0, 0.80, easeHandoff));
      return 1;
    }
    if (activeSceneIndex === 5) {
      if (easeHandoff < 0.80) {
        return Math.max(0, 1 - smoothstep(0.0, 0.80, easeHandoff));
      }
      return 0;
    }
    return 0;
  }, [activeSceneIndex, isMobile, p, handoffT, easeHandoff]);

  // Synchronized mobile entrance/exit subscription
  useEffect(() => {
    if (!isMobile) return;
    const el = rootRef.current;
    if (!el) return;

    let prevHandoff = -1;

    const updateMobileState = () => {
      const state = useExperienceStore.getState();
      const activeIdx = state.activeSceneIndex;
      const sp = state.storyProgress;

      if (activeIdx < 3 || activeIdx > 5) {
        el.style.opacity = '0';
        el.style.visibility = 'hidden';
        el.style.pointerEvents = 'none';
        return;
      }

      // If user is at or before Scene 04 Card 3 transition
      if (sp <= MOBILE_TARGETS[6]) {
        if (prevHandoff !== 0) {
          el.style.opacity = '0';
          el.style.visibility = 'hidden';
          el.style.pointerEvents = 'none';
          el.style.transform = 'translate3d(0, 70vh, 0)';
          prevHandoff = 0;
        }
        return;
      }

      // Transition from Scene 04 to Scene 05: sp between MOBILE_TARGETS[6] and MOBILE_TARGETS[7]
      if (sp > MOBILE_TARGETS[6] && sp <= MOBILE_TARGETS[7]) {
        const t = Math.min(
          1,
          Math.max(0, (sp - MOBILE_TARGETS[6]) / (MOBILE_TARGETS[7] - MOBILE_TARGETS[6]))
        );
        const easeT = t * t * (3 - 2 * t);
        const currentOpacity = Math.min(1, easeT * 1.25);
        const mobileGlideY = (1 - easeT) * 70;

        prevHandoff = t;
        if (currentOpacity <= 0.005) {
          el.style.opacity = '0';
          el.style.visibility = 'hidden';
          el.style.pointerEvents = 'none';
          el.style.transform = `translate3d(0, ${mobileGlideY.toFixed(1)}vh, 0)`;
          return;
        }

        el.style.visibility = 'visible';
        el.style.display = 'flex';
        el.style.opacity = currentOpacity.toFixed(3);
        el.style.transform = `translate3d(0, ${mobileGlideY.toFixed(1)}vh, 0)`;
        el.style.pointerEvents = 'none';
        return;
      }

      // Settled in Scene 05 (sp > MOBILE_TARGETS[7])
      if (activeIdx === 4 && handoffT === 0) {
        if (prevHandoff !== 1) {
          el.style.visibility = 'visible';
          el.style.display = 'flex';
          el.style.opacity = '1';
          el.style.transform = 'translate3d(0, 0vh, 0)';
          el.style.pointerEvents = 'none';
          prevHandoff = 1;
        }
        return;
      }

      if (handoffT > 0) {
        el.style.transform = 'translate3d(0, 0vh, 0)';
        el.style.opacity = masterOpacity.toFixed(3);
        el.style.visibility = masterOpacity > 0.005 ? 'visible' : 'hidden';
        el.style.pointerEvents = 'none';
      }
    };

    updateMobileState();
    const unsubscribe = useExperienceStore.subscribe(updateMobileState);
    return () => unsubscribe();
  }, [isMobile, handoffT, masterOpacity]);

  if (!isMobile && masterOpacity <= 0.005) {
    return null; // Skip expensive layout math if entirely hidden on desktop
  }

  /* ============================================================
   * PHYSICAL SCENE TRAVEL (ENTRANCE FROM BOTTOM-LEFT)
   * ============================================================ */
  const entryRemaining = activeSceneIndex === 4
    ? (1 - smoothstep(0, 0.14, p))
    : 0;

  // Enters smoothly from bottom-left (starts down + left, glides continuously to 0, 0)
  const entryTravelX = -entryRemaining * (isMobile ? 35 : 70); // in px (negative X = left)
  const entryTravelY = entryRemaining * (isMobile ? 55 : 95);  // in px (positive Y = bottom)

  // Cinematic exit drift during handoff: gentle, physically continuous motion
  const exitTravelX = -smoothstep(0.0, 0.80, easeHandoff) * 6;  // subtle 6vw leftward drift
  const exitTravelY = -smoothstep(0.0, 0.80, easeHandoff) * 16; // subtle 16px upward drift

  const compositionTranslateY = entryTravelY + exitTravelY;

  /* ============================================================
   * SCENE TITLE ENTRY & EXIT CHOREOGRAPHY
   * ============================================================ */
  const titleEntryP = smoothstep(0.0, 0.12, p);
  const titleExitP = smoothstep(0.0, 0.35, easeHandoff);
  const titleTranslateY = (1 - titleEntryP) * 35 - titleExitP * 24;
  const titleOpacity = titleEntryP * (1 - titleExitP);

  /* ============================================================
   * CONTINUOUS REEL PROGRESS
   * ============================================================ */
  let reelProgress = 0;
  if (isMobile) {
    reelProgress = scene05MobileIndex;
    if (activeSceneIndex === 4 && handoffT > 0) {
      reelProgress += smoothstep(0.0, 0.85, easeHandoff) * 0.90;
    } else if (activeSceneIndex === 5) {
      reelProgress += smoothstep(0.0, 0.85, easeHandoff) * 0.90;
    }
  } else {
    if (activeSceneIndex === 4) {
      if (p < 0.24) {
        // Card 01 centered/active, Card 02 waiting ~25% visible on right
        reelProgress = 0;
      } else if (p < 0.42) {
        // Smooth continuous glide to Card 02
        reelProgress = smoothstep(0.24, 0.42, p);
      } else if (p < 0.60) {
        // Card 02 centered/active, Card 01 ~25% on left, Card 03 ~25% on right
        reelProgress = 1.0;
      } else if (p < 0.78) {
        // Smooth continuous glide to Card 03
        reelProgress = 1.0 + smoothstep(0.60, 0.78, p);
      } else if (p < 0.88) {
        // Card 03 centered/active, Card 02 ~25% on left (holding reading window)
        reelProgress = 2.0;
      } else {
        // Handoff Part 1: Round 03 glides smoothly off to the LEFT with natural momentum
        reelProgress = 2.0 + smoothstep(0.0, 0.85, easeHandoff) * 0.90;
      }
    } else {
      // Handoff Part 2: Round 03 continues glide off to the LEFT seamlessly
      reelProgress = 2.0 + smoothstep(0.0, 0.85, easeHandoff) * 0.90;
    }
  }

  const indicatorOpacity =
    activeSceneIndex === 4
      ? smoothstep(0.74, 0.80, p) * (1 - smoothstep(0.84, 0.88, p))
      : 0;

  return (
    <div
      ref={rootRef}
      className="scene-layer scene-layer--05"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: isMobile ? 'flex-start' : 'center',
        alignItems: 'center',
        padding: isMobile ? '80px 10px 12px' : 'clamp(16px, 2.5vh, 28px) clamp(20px, 3.5vw, 48px)',
        opacity: isMobile ? initialMobileOpacity : masterOpacity,
        visibility: isMobile ? (initialMobileOpacity <= 0.005 ? 'hidden' : 'visible') : undefined,
        overflow: 'hidden',
        zIndex: 35,
        transform: isMobile
          ? `translate3d(0, ${initialMobileGlideY.toFixed(1)}vh, 0)`
          : `translate3d(calc(${exitTravelX.toFixed(2)}vw + ${entryTravelX.toFixed(1)}px), 0, 0)`,
        willChange: 'transform, opacity',
      }}
    >
      {/* Master Composition Wrapper with vertical entrance/exit travel */}
      <div
        style={{
          width: '100%',
          maxWidth: 1400,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: isMobile ? '10px' : 'clamp(14px, 2vh, 24px)',
          transform: isMobile
            ? (handoffT > 0 ? `translate3d(0, ${exitTravelY.toFixed(1)}px, 0)` : undefined)
            : `translate3d(0, ${compositionTranslateY.toFixed(1)}px, 0)`,
          willChange: 'transform',
        }}
      >
        {/* ========================================================
            SCENE 05 CHAPTER HEADER (ENTERS QUICKLY & SETTLES)
            ======================================================== */}
        <div
          style={{
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: isMobile ? 4 : 6,
            transform: isMobile
              ? (handoffT > 0 ? `translate3d(0, ${(-titleExitP * 24).toFixed(1)}px, 0)` : undefined)
              : `translate3d(0, ${titleTranslateY.toFixed(1)}px, 0)`,
            opacity: isMobile
              ? (handoffT > 0 ? Math.max(0, 1 - titleExitP) : 1)
              : titleOpacity,
            willChange: 'transform, opacity',
            zIndex: 40,
          }}
        >
          {/* Chapter Pill Badge */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: isMobile ? '4px 10px' : '5px 12px',
              borderRadius: 9999,
              background: 'rgba(225, 6, 0, 0.12)',
              border: '1px solid rgba(225, 6, 0, 0.35)',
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
                fontWeight: 800,
                letterSpacing: '0.22em',
                textTransform: 'uppercase',
                color: '#e10600',
              }}
            >
              05 // THE CHALLENGES
            </span>
          </div>

          {/* Chapter Editorial Headline */}
          <h2
            style={{
              margin: 0,
              fontFamily: 'Arial Black, Arial, sans-serif',
              fontSize: 'clamp(24px, 3.4vw, 44px)',
              fontWeight: 900,
              letterSpacing: '-0.04em',
              lineHeight: 0.95,
              color: '#ffffff',
              textTransform: 'uppercase',
              textShadow: '0 4px 24px rgba(0, 0, 0, 0.95)',
            }}
          >
            THE CHALLENGES
          </h2>

          {/* Chapter Subtitle */}
          <p
            style={{
              margin: 0,
              fontFamily: 'Arial Narrow, Arial, sans-serif',
              fontSize: 'clamp(10px, 0.85vw, 13px)',
              fontWeight: 700,
              letterSpacing: '0.12em',
              color: '#888888',
              textTransform: 'uppercase',
            }}
          >
            THREE ROUNDS. ESCALATING CHAOS. ONE ₹10,00,000 CHAMPION.
          </p>
        </div>

        {/* ========================================================
            CONTINUOUS HORIZONTAL REEL STAGE
            ========================================================
            Hosts all 3 challenge panels in a physical film-strip layout.
            Sized to comfortably accommodate Round 03 without clipping.
            ======================================================== */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: isMobile ? 'clamp(425px, 57vh, 455px)' : 'clamp(610px, 71vh, 700px)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            perspective: isMobile ? 'none' : 1200,
            ['--card-width' as string]: isMobile ? 'min(86vw, 360px)' : 'clamp(460px, 62vw, 840px)',
            ['--card-stride' as string]: isMobile ? 'calc(50vw + 0.35 * var(--card-width))' : 'calc(50vw + 0.25 * var(--card-width))',
          }}
        >
          {ROUNDS_DATA.map((card, index) => {
            const d = index - reelProgress;
            const absD = Math.abs(d);
            const isRound03 = index === 2;

            // Subtle spatial depth falloff without shrinking or fading cards
            const scale = 1 - Math.min(0.06, absD * 0.04);
            // Seamlessly dissolve Card 03 as it departs during handoff
            const cardOpacity = isRound03
              ? Math.max(0, 1 - smoothstep(0.12, 0.75, easeHandoff))
              : 1;

            // Z-index depth sorting (active center card is always highest)
            const zIndex = Math.round(30 - absD * 10);

            // Active card state
            const isCenterActive = absD < 0.45;

            // Subtle rotation skew simulating physical wheel rotation
            const rotateY = (d * -2.5);
            const rotateX = 0;
            const translateZ = -Math.min(80, absD * 40);

            // Card height calibrated so Round 03 eliminates excessive empty space and never collides with swipe navigation
            const cardHeight = isRound03
              ? isMobile
                ? 'clamp(415px, 56vh, 445px)'
                : 'clamp(600px, 70vh, 690px)'
              : isMobile
                ? 'clamp(385px, 53vh, 435px)'
                : 'clamp(480px, 56vh, 540px)';

            return (
              <div
                key={card.roundTitle}
                style={{
                  position: 'absolute',
                  width: 'var(--card-width)',
                  height: cardHeight,
                  boxSizing: 'border-box',
                  // Original translucent frosted-glass card container
                  background: isCenterActive
                    ? 'rgba(10, 10, 10, 0.85)'
                    : 'rgba(8, 8, 8, 0.72)',
                  border: isCenterActive
                    ? '1px solid rgba(255, 255, 255, 0.16)'
                    : '1px solid rgba(255, 255, 255, 0.08)',
                  borderLeft: isCenterActive
                    ? '3px solid #e10600'
                    : '2px solid rgba(225, 6, 0, 0.45)',
                  borderRadius: 12,
                  padding: isMobile
                    ? '14px 14px'
                    : 'clamp(20px, 2.5vh, 28px) clamp(24px, 3.0vw, 36px)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: isMobile ? 6 : 'clamp(10px, 1.8vh, 16px)',
                  transform: isMobile
                    ? `translate3d(calc(${d.toFixed(3)} * var(--card-stride)), 0, 0px) scale(${scale.toFixed(3)})`
                    : `translate3d(calc(${d.toFixed(3)} * var(--card-stride)), 0, ${translateZ.toFixed(1)}px) scale(${scale.toFixed(3)}) rotateY(${rotateY.toFixed(2)}deg)`,
                  opacity: cardOpacity,
                  zIndex,
                  backdropFilter: isMobile ? 'none' : 'blur(20px)',
                  WebkitBackdropFilter: isMobile ? 'none' : 'blur(20px)',
                  pointerEvents: isCenterActive && cardOpacity > 0.4 ? 'auto' : 'none',
                  userSelect: 'none',
                  WebkitUserSelect: 'none',
                  WebkitTouchCallout: 'none',
                  boxShadow: isCenterActive
                    ? '0 20px 48px rgba(0, 0, 0, 0.75), inset 0 1px 0 rgba(255, 255, 255, 0.10)'
                    : '0 8px 24px rgba(0, 0, 0, 0.85)',
                  willChange: 'transform, opacity, z-index',
                  transition: isMobile && handoffT === 0 ? 'transform 0.45s cubic-bezier(0.25, 1, 0.5, 1), box-shadow 0.45s cubic-bezier(0.25, 1, 0.5, 1), border-color 0.45s ease' : 'none',
                }}
              >
                {/* Internal Layout */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    paddingBottom: isMobile ? 6 : 10,
                    borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                  }}
                >
                  <span
                    style={{
                      fontFamily: 'Arial Narrow, Arial, sans-serif',
                      fontSize: isMobile
                        ? 'clamp(12px, 3.2vw, 14px)'
                        : 'clamp(13px, 1.1vw, 16px)',
                      fontWeight: 800,
                      color: '#e10600',
                      letterSpacing: '0.12em',
                      textTransform: 'uppercase',
                    }}
                  >
                    {card.roundBadge}
                  </span>
                </div>

                <h3
                  style={{
                    margin: 0,
                    fontFamily: 'Arial Black, Arial, sans-serif',
                    fontSize: isMobile
                      ? 'clamp(22px, 5.8vw, 26px)'
                      : 'clamp(28px, 2.5vw, 38px)',
                    fontWeight: 900,
                    letterSpacing: '-0.02em',
                    lineHeight: 1.05,
                    color: '#ffffff',
                    textTransform: 'uppercase',
                    marginTop: isMobile ? 2 : 4,
                    textShadow: '0 2px 8px rgba(0, 0, 0, 0.8)',
                  }}
                >
                  {card.roundTitle}
                </h3>

                <p
                  style={{
                    margin: 0,
                    fontFamily: 'Arial, sans-serif',
                    fontSize: isMobile
                      ? 'clamp(12px, 3.2vw, 14px)'
                      : 'clamp(16px, 1.25vw, 20px)',
                    fontWeight: 700,
                    color: '#f0f0f0',
                    lineHeight: 1.4,
                  }}
                >
                  {card.hookHighlight ? (
                    <>
                      {card.hook
                        .split(card.hookHighlight)
                        .map((part, i, arr) => (
                          <span key={i}>
                            {part}
                            {i < arr.length - 1 && (
                              <span style={{ color: '#e10600' }}>
                                {card.hookHighlight}
                              </span>
                            )}
                          </span>
                        ))}
                    </>
                  ) : (
                    card.hook
                  )}
                </p>

                <ul
                  style={{
                    margin: 0,
                    padding: 0,
                    listStyle: 'none',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: isMobile ? 5 : 'clamp(6px, 1vh, 12px)',
                    marginTop: isMobile ? 4 : 8,
                    flex: isMobile ? '0 1 auto' : 1,
                  }}
                >
                  {card.points.map((pt, i) => (
                    <li
                      key={i}
                      style={{
                        fontFamily: 'Arial, sans-serif',
                        fontSize: isMobile
                          ? 'clamp(12.5px, 3.4vw, 14.5px)'
                          : 'clamp(13px, 1vw, 16px)',
                        lineHeight: 1.35,
                        color: '#a0a0a0',
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 8,
                      }}
                    >
                      <span
                        style={{
                          color: '#e10600',
                          fontSize: isMobile ? '13px' : '16px',
                          lineHeight: 1.3,
                          marginTop: isMobile ? 1 : 2,
                        }}
                      >
                        •
                      </span>
                      <span>
                        {pt.highlights
                          ? (() => {
                            let text = pt.text;
                            const elements: React.ReactNode[] = [];
                            pt.highlights.forEach((hl) => {
                              const parts = text.split(hl);
                              elements.push(parts[0]);
                              elements.push(
                                <strong
                                  key={hl}
                                  style={{
                                    color: '#ffffff',
                                    fontWeight: 700,
                                  }}
                                >
                                  {hl}
                                </strong>,
                              );
                              text = parts.slice(1).join(hl);
                            });
                            elements.push(text);
                            return elements;
                          })()
                          : pt.text}
                      </span>
                    </li>
                  ))}
                </ul>

                {card.impactLines.length > 0 && (
                  <div
                    style={{
                      marginTop: 'auto',
                      paddingTop: isMobile ? 8 : 16,
                      borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    {card.impactLines.map((line, i) => (
                      <p
                        key={i}
                        style={{
                          margin: 0,
                          fontFamily: 'Arial Narrow, Arial, sans-serif',
                          fontSize: isMobile
                            ? 'clamp(12px, 3.2vw, 14px)'
                            : 'clamp(14px, 1.15vw, 18px)',
                          fontWeight: 900,
                          color: '#ffffff',
                          textTransform: 'uppercase',
                          letterSpacing: '0.04em',
                        }}
                      >
                        {line}
                      </p>
                    ))}

                    {!isMobile && index === 0 && (
                      <button
                        type="button"
                        className="dares-list-trigger"
                        onClick={handleTriggerOpen}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                        style={{
                          marginTop: 8,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6,
                          minHeight: 38,
                          boxSizing: 'border-box',
                          padding: '10px 18px',
                          background: 'rgba(225, 6, 0, 0.16)',
                          border: '1px solid rgba(225, 6, 0, 0.45)',
                          borderRadius: 8,
                          color: '#ffffff',
                          fontFamily: 'Arial Black, Arial, sans-serif',
                          fontSize: '12px',
                          letterSpacing: '0.1em',
                          textTransform: 'uppercase',
                          cursor: 'pointer',
                          transition: 'all 0.18s ease',
                          touchAction: 'manipulation',
                          pointerEvents: 'auto',
                          position: 'relative',
                          zIndex: 10,
                          WebkitTapHighlightColor: 'transparent',
                          userSelect: 'none',
                          WebkitUserSelect: 'none',
                          WebkitTouchCallout: 'none',
                        }}
                        data-cursor-hover
                        data-interactive="true"
                        aria-label="View all 100 dares list"
                      >
                        <span
                          style={{
                            userSelect: 'none',
                            WebkitUserSelect: 'none',
                          }}
                        >
                          VIEW ALL 100 DARES
                        </span>
                      </button>
                    )}

                    {isMobile && index === 0 && (
                      <div
                        aria-hidden="true"
                        style={{
                          marginTop: 8,
                          height: 48,
                          minHeight: 48,
                          visibility: 'hidden',
                          pointerEvents: 'none',
                        }}
                      />
                    )}
                  </div>
                )}

              </div>
            );
          })}

          {/* ========================================================
              MOBILE CARD 1 "VIEW ALL 100 DARES" NATIVE CTA
              ========================================================
              Rendered as a single native button with its own reliable
              touch hit area (48px height, exact Card 1 inner width),
              positioned visibly above Card 1 (zIndex: 42) and outside
              the swipe/gesture-capturing layer.
              Synchronized 1:1 with Card 1's horizontal glide, scale,
              and motion origin via lightweight 2D transform values.
              ======================================================== */}
          {isMobile && (
            <button
              type="button"
              className="dares-list-trigger"
              onClick={handleTriggerOpen}
              onTouchStart={handleCtaTouchStart}
              onTouchMove={handleCtaTouchMove}
              onTouchEnd={handleCtaTouchEnd}
              onTouchCancel={handleCtaTouchCancel}
              onMouseDown={() => setIsPressed(true)}
              onMouseUp={() => setTimeout(() => setIsPressed(false), 120)}
              onMouseLeave={() => setIsPressed(false)}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              style={{
                position: 'absolute',
                width: 'calc(var(--card-width) - 28px)',
                height: 48,
                minHeight: 48,
                top: 'calc(50% + clamp(385px, 53vh, 435px) / 2 - 62px)',
                left: 'calc(50% - (var(--card-width) - 28px) / 2)',
                boxSizing: 'border-box',
                padding: '0 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                background: isPressed ? 'rgba(225, 6, 0, 0.32)' : 'rgba(225, 6, 0, 0.18)',
                border: isPressed ? '1px solid rgba(255, 60, 60, 0.85)' : '1px solid rgba(225, 6, 0, 0.50)',
                borderRadius: 8,
                boxShadow: isPressed
                  ? '0 0 20px rgba(225, 6, 0, 0.38), 0 4px 12px rgba(0, 0, 0, 0.6)'
                  : '0 0 14px rgba(225, 6, 0, 0.16)',
                color: '#ffffff',
                fontFamily: 'Arial Black, Arial, sans-serif',
                fontSize: 'clamp(12px, 3.4vw, 13px)',
                fontWeight: 900,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                cursor: 'pointer',
                transform: `translate3d(calc(${(0 - reelProgress).toFixed(3)} * var(--card-stride)), 0, 0px) scale(${((1 - Math.min(0.06, Math.abs(0 - reelProgress) * 0.04)) * (isPressed ? 0.96 : 1.0)).toFixed(3)})`,
                transformOrigin: '50% calc(62px - clamp(385px, 53vh, 435px) / 2)',
                transition:
                  handoffT === 0
                    ? `${isPressed ? 'transform 0.08s ease-out' : 'transform 0.45s cubic-bezier(0.25, 1, 0.5, 1)'}, background 0.12s ease, border-color 0.12s ease, box-shadow 0.12s ease`
                    : 'none',
                touchAction: 'manipulation',
                pointerEvents: (scene05MobileIndex === 0 && Math.abs(0 - reelProgress) < 0.45) ? 'auto' : 'none',
                zIndex: 50,
                WebkitTapHighlightColor: 'transparent',
                userSelect: 'none',
                WebkitUserSelect: 'none',
                WebkitTouchCallout: 'none',
              }}
              data-cursor-hover
              data-interactive="true"
              aria-label="View all 100 dares list"
            >
              <span
                style={{
                  userSelect: 'none',
                  WebkitUserSelect: 'none',
                  pointerEvents: 'none',
                }}
              >
                VIEW ALL 100 DARES
              </span>
              <span
                style={{
                  color: '#ffb703',
                  fontSize: '15px',
                  marginLeft: 2,
                  userSelect: 'none',
                  WebkitUserSelect: 'none',
                  pointerEvents: 'none',
                }}
              >
                ⚡
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Bottom Sub-Narrative Indicator / Mobile Fixed Swipe Guidance */}
      {((isMobile && activeSceneIndex === 4 && masterOpacity > 0.5) || (!isMobile && indicatorOpacity > 0.01)) && (
        <div
          style={{
            position: 'absolute',
            bottom: 'var(--mobile-scene-nav-bottom, clamp(16px, 3vh, 32px))',
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            opacity: isMobile ? 1 : indicatorOpacity,
            pointerEvents: 'none',
            zIndex: 40,
            transition: 'opacity 0.25s ease-out',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              padding: '8px 18px',
              borderRadius: 9999,
              background: 'rgba(10, 10, 10, 0.94)',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              backdropFilter: isMobile ? 'none' : 'blur(8px)',
              WebkitBackdropFilter: isMobile ? 'none' : 'blur(8px)',
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: '#e10600',
                boxShadow: '0 0 8px #e10600',
                flexShrink: 0,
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
              {isMobile
                ? (MOBILE_SWIPE_INSTRUCTIONS[scene05MobileIndex] ?? 'SWIPE LEFT // NEXT DARE')
                : 'SCROLL DOWN // 06: ENTER PREGAME'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
