import { useEffect, type RefObject, useRef } from 'react';
import { useExperienceStore } from '../store/useExperienceStore';
import { useUIStore } from '../store/useUIStore';
import { useDeviceClass } from './useDeviceClass';
import { SCENE_COUNT, STORY_SCENES, MOBILE_TARGETS, DESKTOP_TARGETS } from '../features/story/story.types';

/* ==============================================================
 * SIX-SCENE STORY RUNWAY SCROLL ORCHESTRATOR
 * ==============================================================
 *
 * Drives continuous scroll across the entire 6-scene story:
 * 01 — ENTER PREGAME
 * 02 — ₹10,00,000 PRIZE REVEAL
 * 03 — WHAT IS PREGAME?
 * 04 — HOW IT WORKS
 * 05 — DARES / CHALLENGES
 * 06 — ENTER / APPLY
 *
 * Maintains:
 * - storyProgress: 0.0 -> 1.0 across full runway
 * - activeSceneIndex: 0 -> 5
 * - activeSceneId: 'scene-01' -> 'scene-06'
 * - sceneLocalProgress: 0.0 -> 1.0 within current active scene
 * - sceneProgresses: [p0, p1, p2, p3, p4, p5]
 * - scrollProgress: backward-compatible 0.0 -> 1.0 mapping for Scene 01 -> 02
 *   spatial descent, settling at Scene 02 and clamped at 1.0 thereafter.
 */

const SCENE_SPANS = STORY_SCENES.map((scene) => scene.endProgress - scene.startProgress);
const SCENE_01_02_SPAN = STORY_SCENES[1].endProgress;

const isTargetInModal = (target: EventTarget | null): boolean => {
  if (!target) return false;
  const element = target instanceof Element ? target : (target as Node | null)?.parentElement;
  if (!element || !(element instanceof Element)) return false;
  return Boolean(
    element.closest(
      '.application-page-wrapper, .legal-modal-backdrop, .dares-overlay-backdrop, .about-overlay-backdrop, .trailer-backdrop, [role="dialog"]',
    ),
  );
};

const isInteractiveTarget = (target: EventTarget | null): boolean => {
  if (!target) return false;
  const element = target instanceof Element ? target : (target as Node | null)?.parentElement;
  if (!element || !(element instanceof Element)) return false;
  return Boolean(
    element.closest(
      'button, a, input, select, textarea, [role="button"], [data-interactive]',
    ),
  );
};

const isTargetInInput = (target: EventTarget | null): boolean => {
  if (!target) return false;
  const element = target instanceof Element ? target : (target as Node | null)?.parentElement;
  if (!element || !(element instanceof Element)) return false;
  return Boolean(element.closest('input, textarea, select, [contenteditable="true"]'));
};



export function useStoryRunwayScroll(
  ref: RefObject<HTMLElement | null>,
) {
  const deviceClass = useDeviceClass();
  const isMobile = deviceClass === 'mobile';
  const setStoryMetrics = useExperienceStore(
    (state) => state.setStoryMetrics,
  );

  const lenis = useExperienceStore(
    (state) => state.lenis,
  );

  useEffect(() => {
    let offsetTop = 0;
    let scrollableDistance = 0;
    let isLayoutValid = false;
    let lastSceneProgresses = [0, 0, 0, 0, 0, 0];
    const tempSceneProgresses = [0, 0, 0, 0, 0, 0];
    let lastMetrics = {
      storyProgress: -1,
      scrollProgress: -1,
      activeSceneIndex: -1,
      sceneLocalProgress: -1,
      scrollVelocity: -1,
    };

    // Mobile state
    let mobileSceneIndex = 0;
    let mobileCurrentProgress = 0;
    let mobileRafId: number | null = null;
    let mobileTouchStartY = 0;
    let mobileTouchStartX = 0;
    let isTargetingModal = false;

    // Desktop step-by-step glide state
    let desktopTargetIndex = 0;
    let desktopCurrentProgress = 0;
    let desktopRafId: number | null = null;
    let desktopAnimStartTime = 0;
    let desktopAnimStartProgress = 0;
    let desktopAnimTargetProgress = 0;
    let isDesktopAnimating = false;
    let isDesktopGestureActive = false;
    let wheelAccumulatorY = 0;
    let programmaticScrollUntil = 0;
    let desktopGestureTimer: ReturnType<typeof setTimeout> | null = null;
    let scrollSnapTimer: ReturnType<typeof setTimeout> | null = null;

    // Dedicated lightweight touchpad gesture gate state
    let touchpadGateLocked = false;
    let touchpadAccumulatorY = 0;
    let touchpadLockedDirection = 0;
    let touchpadReverseAccumulatorY = 0;
    let touchpadStreamActive = false;
    let touchpadSilenceTimer: ReturnType<typeof setTimeout> | null = null;

    const updateLayout = () => {
      const element = ref.current;
      if (!element) return;
      const rect = element.getBoundingClientRect();
      offsetTop = rect.top + window.scrollY;
      const viewportHeight = window.innerHeight;
      const elementDistance = element.offsetHeight - viewportHeight;
      scrollableDistance = Math.max(elementDistance, viewportHeight * 2);
      isLayoutValid = true;
    };

    const handleResize = () => {
      isLayoutValid = false;
      update();
    };

    const update = (e?: any) => {
      if (!isLayoutValid) {
        updateLayout();
      }

      if (!isMobile && scrollableDistance <= 0) {
        setStoryMetrics({
          storyProgress: 0,
          scrollProgress: 0,
          activeSceneIndex: 0,
          activeSceneId: 'scene-01',
          activeSection: 'hero',
          sceneLocalProgress: 0,
          sceneProgresses: [0, 0, 0, 0, 0, 0],
          scrollVelocity: 0,
        });
        return;
      }

      /* Raw normalized distance through runway */
      let storyProgress = 0;
      
      if (isMobile) {
        storyProgress = mobileCurrentProgress;
      } else {
        storyProgress = desktopCurrentProgress;
      }

      /* Active scene index calculation (with subpixel landing tolerance) */
      let activeSceneIndex = 0;
      for (let i = 0; i < SCENE_COUNT; i++) {
        const isLast = i === SCENE_COUNT - 1;
        const end = STORY_SCENES[i].endProgress;
        if (isLast ? storyProgress <= end : storyProgress < end - 0.0005) {
          activeSceneIndex = i;
          break;
        }
      }

      const activeScene = STORY_SCENES[activeSceneIndex];
      const activeSceneId = activeScene.id;
      const activeSection = activeScene.aliases[0] ?? activeSceneId;

      /* Allocation-free per-scene local progress [0..1] */
      let arrayChanged = false;
      for (let i = 0; i < SCENE_COUNT; i++) {
        const span = SCENE_SPANS[i];
        const start = STORY_SCENES[i].startProgress;
        const val = span <= 0 ? 0 : Math.min(1, Math.max(0, (storyProgress - start) / span));
        if (Math.abs(lastSceneProgresses[i] - val) > 0.00001) {
          arrayChanged = true;
        }
        tempSceneProgresses[i] = val;
      }

      if (arrayChanged) {
        lastSceneProgresses = [
          tempSceneProgresses[0],
          tempSceneProgresses[1],
          tempSceneProgresses[2],
          tempSceneProgresses[3],
          tempSceneProgresses[4],
          tempSceneProgresses[5],
        ];
      }

      const sceneLocalProgress = lastSceneProgresses[activeSceneIndex] ?? 0;

      /*
       * Backward compatibility:
       * In Chunk 1, Scene 01 -> Scene 02 transition completes as Scene 02 settles.
       * The end of Scene 02 in runway space is the endProgress of Scene 02.
       * We map storyProgress / scene01_02_span -> [0..1], settling at Scene 02 and
       * holding at 1.0 for Scenes 03, 04, 05, 06.
       */
      const scrollProgress = Math.min(
        1,
        Math.max(0, storyProgress / SCENE_01_02_SPAN),
      );

      /* Extract and normalize scroll velocity */
      let targetVelocity = 0;
      if (e && typeof e.normalizedVelocity === 'number') {
        targetVelocity = Math.min(1, Math.max(0, e.normalizedVelocity));
      } else if (e && typeof e.velocity === 'number') {
        const pixelsPerSecond = Math.abs(e.velocity) * 60;
        targetVelocity = Math.min(1, pixelsPerSecond / 2800);
      }

      const metricsChanged =
        Math.abs(lastMetrics.storyProgress - storyProgress) > 0.00005 ||
        Math.abs(lastMetrics.scrollProgress - scrollProgress) > 0.00005 ||
        lastMetrics.activeSceneIndex !== activeSceneIndex ||
        Math.abs(lastMetrics.sceneLocalProgress - sceneLocalProgress) > 0.00005 ||
        Math.abs(lastMetrics.scrollVelocity - targetVelocity) > 0.005 ||
        arrayChanged;

      if (metricsChanged) {
        lastMetrics = {
          storyProgress,
          scrollProgress,
          activeSceneIndex,
          sceneLocalProgress,
          scrollVelocity: targetVelocity,
        };

        setStoryMetrics({
          storyProgress,
          scrollProgress,
          activeSceneIndex,
          activeSceneId,
          activeSection,
          sceneLocalProgress,
          sceneProgresses: lastSceneProgresses,
          scrollVelocity: targetVelocity,
        });
      }
    };

    update();

    if (isMobile) {
      document.body.style.overflow = 'hidden';

      let targetProgress = mobileCurrentProgress;
      let lastTouchY = 0;
      let lastTouchX = 0;
      let isHorizontalSwipe = false;
      let swipeAccumulatorX = 0;
      let swipeAccumulatorY = 0;
      let mobileGestureLocked = false;
      let swipeStartSceneIndex = 0;
      let isScene03CardTouch = false;
      let isInteractiveTouch = false;
      let isCTATouch = false;
      let isSwipeBusy = false;

      let lastStepTime = 0;

      const syncSceneIndex = () => {
        let closestIndex = 0;
        let minDiff = Infinity;
        for (let i = 0; i < MOBILE_TARGETS.length; i++) {
          const diff = Math.abs(MOBILE_TARGETS[i] - targetProgress);
          if (diff < minDiff) {
            minDiff = diff;
            closestIndex = i;
          }
        }

        if (closestIndex !== mobileSceneIndex) {
          const clampedIndex = swipeStartSceneIndex <= 1
            ? Math.max(0, Math.min(swipeStartSceneIndex + 1, closestIndex))
            : closestIndex;
          if (clampedIndex !== mobileSceneIndex) {
            mobileSceneIndex = clampedIndex;
            const targetStep = mobileSceneIndex >= 3 && mobileSceneIndex <= 6
              ? mobileSceneIndex - 3
              : mobileSceneIndex < 3 ? 0 : 3;
            if (useExperienceStore.getState().scene04MobileStep !== targetStep) {
              useExperienceStore.getState().setScene04MobileStep(targetStep);
            }
          }
        }
      };

      const step = (now: number) => {
        const dt = lastStepTime ? Math.min(now - lastStepTime, 50) : 16.667;
        lastStepTime = now;
        const k = 1 - Math.pow(1 - 0.12, dt / 16.667);

        const diff = targetProgress - mobileCurrentProgress;
        if (Math.abs(diff) > 0.0001) {
          mobileCurrentProgress += diff * k;
          syncSceneIndex();
          update();
          mobileRafId = requestAnimationFrame(step);
        } else {
          mobileCurrentProgress = targetProgress;
          syncSceneIndex();
          update();
          lastStepTime = 0;
          mobileRafId = null;
        }
      };

      const startRaf = () => {
        if (mobileRafId === null) {
          lastStepTime = performance.now();
          mobileRafId = requestAnimationFrame(step);
        }
      };

      const handleTouchStart = (e: TouchEvent) => {
        const target = e.target as HTMLElement | null;
        if (
          useExperienceStore.getState().formOpen ||
          useUIStore.getState().activeModal !== null ||
          isTargetInModal(target)
        ) {
          isTargetingModal = true;
          isInteractiveTouch = false;
          isCTATouch = false;
          return;
        }
        
        isTargetingModal = false;
        const targetEl = target instanceof Element ? target : (target as Node | null)?.parentElement;
        isCTATouch = Boolean(targetEl?.closest('.dares-list-trigger'));
        isInteractiveTouch = isInteractiveTarget(target);

        // Prevent duplicate advances while Scene 01 <-> Scene 02 <-> Scene 03 transition is settling
        const isSettling = mobileRafId !== null && Math.abs(targetProgress - mobileCurrentProgress) > 0.002;
        if (isSettling && mobileSceneIndex <= 2) {
          isSwipeBusy = true;
          return;
        }
        isSwipeBusy = false;

        mobileTouchStartY = e.touches[0].clientY;
        mobileTouchStartX = e.touches[0].clientX;
        lastTouchY = e.touches[0].clientY;
        lastTouchX = e.touches[0].clientX;
        swipeAccumulatorX = 0;
        swipeAccumulatorY = 0;
        isHorizontalSwipe = false;
        mobileGestureLocked = false;
        swipeStartSceneIndex = mobileSceneIndex;
        isScene03CardTouch = mobileSceneIndex === 2 && Boolean(
          targetEl?.closest('.scene-03-cards-container, [data-scene03-cards], .scene-layer--03')
        );
      };

      const handleTouchMove = (e: TouchEvent) => {
        if (isTargetingModal || isSwipeBusy) return;

        const target = e.target as HTMLElement | null;
        if (
          useExperienceStore.getState().formOpen ||
          useUIStore.getState().activeModal !== null ||
          isTargetInModal(target)
        ) {
          isTargetingModal = true;
          isInteractiveTouch = false;
          isCTATouch = false;
          return;
        }

        const currentY = e.touches[0].clientY;
        const currentX = e.touches[0].clientX;
        const dy = currentY - lastTouchY;
        const dx = currentX - lastTouchX;
        
        swipeAccumulatorX += Math.abs(dx);
        swipeAccumulatorY += Math.abs(dy);

        lastTouchY = currentY;
        lastTouchX = currentX;

        // If gesture originated on the Scene 05 Dares CTA button:
        // Return immediately without calling preventDefault so the mobile browser dispatches
        // an uncancelled native click on tap, while ensuring runway scroll and card swipe
        // never claim or intercept touches that begin on the button.
        if (isCTATouch) {
          return;
        }

        // If touch began on an interactive control (e.g. navigation buttons),
        // allow micro-movement (< 12px) without calling preventDefault or triggering runway drag.
        // This ensures the mobile browser can deliver the subsequent uncancelled tap/click event.
        if (isInteractiveTouch) {
          if (swipeAccumulatorX < 12 && swipeAccumulatorY < 12) {
            return;
          }
          // Once displacement exceeds 12px, commit to an intentional swipe
          isInteractiveTouch = false;
        }

        if (!isHorizontalSwipe) {
          if (isScene03CardTouch && mobileSceneIndex === 2) {
            // Predominantly horizontal swipe in Scene 03's card area with tolerance for diagonal swipes
            if (swipeAccumulatorX > 10 && swipeAccumulatorX >= swipeAccumulatorY * 0.75) {
              isHorizontalSwipe = true;
              targetProgress = MOBILE_TARGETS[2];
            }
          } else if (swipeAccumulatorX > 10 && swipeAccumulatorX > swipeAccumulatorY && (mobileSceneIndex === 7 || mobileSceneIndex === 8)) {
            isHorizontalSwipe = true;
          }
        }

        if (isHorizontalSwipe) {
           const totalDx = currentX - mobileTouchStartX;
           if (!mobileGestureLocked && Math.abs(totalDx) > 20) {
             mobileGestureLocked = true;
             if (mobileSceneIndex === 2) {
               const currentCardIndex = useExperienceStore.getState().scene03MobileIndex;
               if (totalDx < 0) {
                 if (currentCardIndex < 5) {
                   useExperienceStore.getState().setScene03MobileIndex(currentCardIndex + 1);
                 }
               } else if (totalDx > 0) {
                 if (currentCardIndex > 0) {
                   useExperienceStore.getState().setScene03MobileIndex(currentCardIndex - 1);
                 }
               }
             } else if (mobileSceneIndex === 8) {
               if (totalDx > 0) {
                 mobileSceneIndex = 7;
                 targetProgress = MOBILE_TARGETS[7];
                 useExperienceStore.getState().setScene05MobileIndex(2);
                 startRaf();
               }
             } else if (mobileSceneIndex === 7) {
               const currentCardIndex = useExperienceStore.getState().scene05MobileIndex;
               if (totalDx < 0) {
                  if (currentCardIndex < 2) {
                    useExperienceStore.getState().setScene05MobileIndex(currentCardIndex + 1);
                  } else {
                    mobileSceneIndex = 8;
                    targetProgress = MOBILE_TARGETS[8];
                    useExperienceStore.getState().setScene05MobileIndex(2);
                    startRaf();
                  }
               } else if (totalDx > 0) {
                  if (currentCardIndex > 0) {
                    useExperienceStore.getState().setScene05MobileIndex(currentCardIndex - 1);
                  } else {
                    mobileSceneIndex = 6;
                    targetProgress = MOBILE_TARGETS[6];
                    useExperienceStore.getState().setScene04MobileStep(3);
                    startRaf();
                  }
               }
             }
           }
           e.preventDefault();
           return;
        }

        // In Scene 03 card area, hold targetProgress during ambiguous initial movement (< 10px) to prevent vertical jitter
        if (isScene03CardTouch && mobileSceneIndex === 2 && swipeAccumulatorX < 10 && swipeAccumulatorY < 10) {
          e.preventDefault();
          return;
        }

        e.preventDefault();
        
        const minTarget = swipeStartSceneIndex > 0
          ? (swipeStartSceneIndex === 8 ? MOBILE_TARGETS[8] : MOBILE_TARGETS[swipeStartSceneIndex - 1])
          : 0;
        const maxTarget = swipeStartSceneIndex < MOBILE_TARGETS.length - 1
          ? (swipeStartSceneIndex === 7 ? MOBILE_TARGETS[7] : MOBILE_TARGETS[swipeStartSceneIndex + 1])
          : 1;

        let delta = -dy * 0.0012;

        // Normalize swipe drag sensitivity for Scene 01 <-> Scene 02 and Scene 02 <-> Scene 03:
        // The progress span for Scene 01 -> 02 is ~0.125 and Scene 02 -> 03 is ~0.091,
        // compared to normal card steps of ~0.050. Scaling delta ensures a responsive,
        // physical drag response on mobile without dead zones.
        const normalSpan = MOBILE_TARGETS[4] - MOBILE_TARGETS[3];
        if (
          (swipeStartSceneIndex === 0 && delta > 0) ||
          (swipeStartSceneIndex === 1 && delta < 0)
        ) {
          const span01To02 = MOBILE_TARGETS[1] - MOBILE_TARGETS[0];
          delta *= (span01To02 / normalSpan);
        } else if (
          (swipeStartSceneIndex === 1 && delta > 0) ||
          (swipeStartSceneIndex === 2 && delta < 0 && targetProgress <= MOBILE_TARGETS[2])
        ) {
          const span02To03 = MOBILE_TARGETS[2] - MOBILE_TARGETS[1];
          delta *= (span02To03 / normalSpan);
        } else if (
          (swipeStartSceneIndex === 3 && (delta < 0 || targetProgress <= MOBILE_TARGETS[3])) ||
          (swipeStartSceneIndex === 2 && (delta > 0 || targetProgress >= MOBILE_TARGETS[2]))
        ) {
          const span04To03 = MOBILE_TARGETS[3] - MOBILE_TARGETS[2];
          delta *= (span04To03 / normalSpan);
        }
        
        if (targetProgress >= maxTarget && delta > 0) {
            delta *= 0.15;
        } else if (targetProgress <= minTarget && delta < 0) {
            delta *= 0.15;
        }

        targetProgress += delta;
        
        const buffer = 0.015;
        targetProgress = Math.max(minTarget - buffer, Math.min(maxTarget + buffer, targetProgress));
        targetProgress = Math.max(0, Math.min(1, targetProgress));
        
        startRaf();
      };

      const handleTouchEnd = () => {
         if (isTargetingModal) {
           isTargetingModal = false;
           return;
         }

         if (isCTATouch) {
           isCTATouch = false;
           return;
         }

         if (isSwipeBusy) {
           isSwipeBusy = false;
           return;
         }

         if (isInteractiveTouch) {
           isInteractiveTouch = false;
           // Tap on interactive element completed within tolerance.
           // Do not snap or alter targetProgress; allow browser to dispatch native click.
           return;
         }

         if (isHorizontalSwipe) return;

         const minAllowedIndex = Math.max(0, swipeStartSceneIndex === 8 ? 8 : swipeStartSceneIndex - 1);
         const maxAllowedIndex = Math.min(MOBILE_TARGETS.length - 1, swipeStartSceneIndex === 7 ? 7 : swipeStartSceneIndex + 1);

         let closestIndex = swipeStartSceneIndex;

         const totalDy = lastTouchY - mobileTouchStartY;
         if (swipeStartSceneIndex === 0) {
           // Scene 01 -> Scene 02: A deliberate swipe up (even short / light: totalDy <= -16) advances exactly to Scene 02.
           // Taps (|totalDy| < 16) or downward gestures stay on Scene 01. Never skip scenes.
           if (totalDy < -16 || targetProgress > MOBILE_TARGETS[0] + 0.020) {
             closestIndex = 1;
           } else {
             closestIndex = 0;
           }
         } else if (swipeStartSceneIndex === 1) {
           // Scene 02 transitions:
           // - Deliberate swipe down (even short / light: totalDy >= 16) returns exactly to Scene 01.
           // - Deliberate swipe up (even short / light: totalDy <= -16) advances exactly to Scene 03.
           // - Taps stay on Scene 02. Single long swipe advances only 1 step, never skips scenes.
           if (totalDy > 16 || targetProgress < MOBILE_TARGETS[1] - 0.020) {
             closestIndex = 0;
           } else if (totalDy < -16 || targetProgress > MOBILE_TARGETS[1] + 0.020) {
             closestIndex = 2;
           } else {
             closestIndex = 1;
           }
         } else if (swipeStartSceneIndex === 3 && (totalDy > 18 || targetProgress < MOBILE_TARGETS[3] - 0.025)) {
           closestIndex = 2;
         } else if (swipeStartSceneIndex === 2 && (totalDy < -18 || targetProgress > MOBILE_TARGETS[2] + 0.025)) {
           closestIndex = 3;
         } else if (swipeStartSceneIndex === 6 && (totalDy < -18 || targetProgress > MOBILE_TARGETS[6] + 0.020)) {
           closestIndex = 7;
         } else if (swipeStartSceneIndex === 7 && (totalDy > 18 || targetProgress < MOBILE_TARGETS[7] - 0.020)) {
           closestIndex = 6;
         } else {
           let minDiff = Infinity;
           for (let i = minAllowedIndex; i <= maxAllowedIndex; i++) {
             const diff = Math.abs(MOBILE_TARGETS[i] - targetProgress);
             if (diff < minDiff) {
               minDiff = diff;
               closestIndex = i;
             }
           }
         }
         
         targetProgress = MOBILE_TARGETS[closestIndex];
         mobileSceneIndex = closestIndex;
         const targetStep = mobileSceneIndex >= 3 && mobileSceneIndex <= 6
           ? mobileSceneIndex - 3
           : mobileSceneIndex < 3 ? 0 : 3;
         if (useExperienceStore.getState().scene04MobileStep !== targetStep) {
           useExperienceStore.getState().setScene04MobileStep(targetStep);
         }
         if (closestIndex === 7 && swipeStartSceneIndex === 6) {
           useExperienceStore.getState().setScene05MobileIndex(0);
         } else if (closestIndex === 6 && swipeStartSceneIndex === 7) {
           useExperienceStore.getState().setScene04MobileStep(3);
         }
         startRaf();
      };

      const handlePregameNavigate = (e: Event) => {
        const customEvent = e as CustomEvent;
        const detail = customEvent.detail;
        if (!detail) return;

        let newProgress = detail.targetProgress;
        
        if (newProgress === undefined && detail.anchorId) {
          const hash = detail.anchorId.toLowerCase();
          if (hash === '#scene-01' || hash === '#hero') {
            newProgress = 0;
          } else if (hash === '#scene-05' || hash === '#dares' || hash === '#challenges') {
            newProgress = MOBILE_TARGETS[7];
          }
        }

        if (newProgress !== undefined) {
          targetProgress = newProgress;
          let closestIndex = 0;
          let minDiff = Infinity;
          for (let i = 0; i < MOBILE_TARGETS.length; i++) {
            const diff = Math.abs(MOBILE_TARGETS[i] - targetProgress);
            if (diff < minDiff) {
              minDiff = diff;
              closestIndex = i;
            }
          }
          mobileSceneIndex = closestIndex;
          
          if (mobileSceneIndex >= 3 && mobileSceneIndex <= 6) {
            useExperienceStore.getState().setScene04MobileStep(mobileSceneIndex - 3);
          } else if (mobileSceneIndex < 3) {
            useExperienceStore.getState().setScene04MobileStep(0);
          } else {
            useExperienceStore.getState().setScene04MobileStep(3);
          }
          
          startRaf();
        }
      };

      window.addEventListener('touchstart', handleTouchStart, { passive: true });
      window.addEventListener('touchmove', handleTouchMove, { passive: false });
      window.addEventListener('touchend', handleTouchEnd, { passive: true });
      window.addEventListener('touchcancel', handleTouchEnd, { passive: true });
      window.addEventListener('resize', handleResize);
      window.addEventListener('pregame-navigate', handlePregameNavigate);

      // Force initial layout update
      update();

      return () => {
        document.body.style.overflow = '';
        if (mobileRafId !== null) cancelAnimationFrame(mobileRafId);
        window.removeEventListener('touchstart', handleTouchStart);
        window.removeEventListener('touchmove', handleTouchMove);
        window.removeEventListener('touchend', handleTouchEnd);
        window.removeEventListener('touchcancel', handleTouchEnd);
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('pregame-navigate', handlePregameNavigate);
      };
    } else {
      const DESKTOP_ANIMATION_DURATION = 480; // ms

      const stepDesktop = (now: number) => {
        const elapsed = now - desktopAnimStartTime;
        const t = Math.min(1, elapsed / DESKTOP_ANIMATION_DURATION);
        // Cubic ease-out: immediate, fluid response with soft, graceful deceleration
        const ease = 1 - Math.pow(1 - t, 3);

        const prevProgress = desktopCurrentProgress;
        desktopCurrentProgress =
          desktopAnimStartProgress +
          (desktopAnimTargetProgress - desktopAnimStartProgress) * ease;

        const currentVelocity = Math.min(1, Math.abs(desktopCurrentProgress - prevProgress) * 80);
        update({ normalizedVelocity: currentVelocity });

        if (scrollableDistance > 0) {
          programmaticScrollUntil = performance.now() + 150;
          window.scrollTo(0, desktopCurrentProgress * scrollableDistance);
        }

        if (t < 1) {
          desktopRafId = requestAnimationFrame(stepDesktop);
        } else {
          desktopCurrentProgress = desktopAnimTargetProgress;
          update({ normalizedVelocity: 0 });
          if (scrollableDistance > 0) {
            programmaticScrollUntil = performance.now() + 150;
            window.scrollTo(0, desktopCurrentProgress * scrollableDistance);
          }
          desktopRafId = null;
          isDesktopAnimating = false;
          // Re-arm touchpad gate promptly if the event stream has already silenced
          if (!touchpadStreamActive) {
            touchpadGateLocked = false;
            touchpadAccumulatorY = 0;
            touchpadReverseAccumulatorY = 0;
            touchpadLockedDirection = 0;
          }
        }
      };

      const animateDesktopTo = (nextIndex: number, immediate = false) => {
        const clampedIndex = Math.max(0, Math.min(DESKTOP_TARGETS.length - 1, nextIndex));
        desktopTargetIndex = clampedIndex;
        const targetP = DESKTOP_TARGETS[clampedIndex];

        if (desktopRafId !== null) {
          cancelAnimationFrame(desktopRafId);
          desktopRafId = null;
        }

        if (immediate || Math.abs(targetP - desktopCurrentProgress) < 0.0001) {
          desktopCurrentProgress = targetP;
          isDesktopAnimating = false;
          update({ normalizedVelocity: 0 });
          if (scrollableDistance > 0) {
            programmaticScrollUntil = performance.now() + 150;
            window.scrollTo(0, targetP * scrollableDistance);
          }
          if (!touchpadStreamActive) {
            touchpadGateLocked = false;
            touchpadAccumulatorY = 0;
            touchpadReverseAccumulatorY = 0;
            touchpadLockedDirection = 0;
          }
          return;
        }

        desktopAnimStartTime = performance.now();
        desktopAnimStartProgress = desktopCurrentProgress;
        desktopAnimTargetProgress = targetP;
        isDesktopAnimating = true;
        desktopRafId = requestAnimationFrame(stepDesktop);
      };

      const handleDesktopWheel = (e: WheelEvent) => {
        if (
          useExperienceStore.getState().formOpen ||
          useUIStore.getState().activeModal !== null ||
          isTargetInModal(e.target)
        ) {
          return;
        }

        e.preventDefault();

        // Ignore pure horizontal trackpad swiping
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
          return;
        }

        // Distinguish mouse wheel vs laptop touchpad:
        // A physical mouse wheel on desktop reports deltaMode !== 0 (lines/pages) or discrete 100/120 notches
        // while NOT in an active high-frequency touchpad gesture stream.
        // Touchpads emit dense streams of pixel deltas (deltaMode === 0).
        const isMouseWheel =
          !touchpadStreamActive &&
          !touchpadGateLocked &&
          (e.deltaMode !== 0 ||
            (Math.abs(e.deltaY) >= 100 &&
              Number.isInteger(e.deltaY) &&
              e.deltaX === 0 &&
              Math.abs(e.deltaY) % 50 === 0));

        if (isMouseWheel) {
          // Preserve established mouse-wheel handling exactly
          if (desktopGestureTimer) {
            clearTimeout(desktopGestureTimer);
          }
          desktopGestureTimer = setTimeout(() => {
            isDesktopGestureActive = false;
            wheelAccumulatorY = 0;
          }, 90);

          if (isDesktopAnimating || isDesktopGestureActive) {
            wheelAccumulatorY = 0;
            return;
          }

          wheelAccumulatorY += e.deltaY;

          const DELIBERATE_THRESHOLD = 24;
          if (Math.abs(wheelAccumulatorY) >= DELIBERATE_THRESHOLD) {
            const direction = wheelAccumulatorY > 0 ? 1 : -1;
            wheelAccumulatorY = 0;
            isDesktopGestureActive = true;
            const nextTarget = desktopTargetIndex + direction;
            if (nextTarget >= 0 && nextTarget < DESKTOP_TARGETS.length) {
              animateDesktopTo(nextTarget);
            }
          }
          return;
        }

        // Laptop touchpad gesture gate processing
        const currentDir = e.deltaY > 0 ? 1 : -1;

        // Reset stream silence timer on every event in the stream.
        // A silence gap (80ms of no wheel events) marks the physical end of the gesture and its momentum tail.
        if (touchpadSilenceTimer) {
          clearTimeout(touchpadSilenceTimer);
        }
        touchpadStreamActive = true;
        touchpadSilenceTimer = setTimeout(() => {
          touchpadStreamActive = false;
          // When the event stream silences, re-arm the gate only if animation is settled.
          // If animation is still gliding, the gate re-arms immediately upon animation completion.
          if (!isDesktopAnimating) {
            touchpadGateLocked = false;
            touchpadAccumulatorY = 0;
            touchpadReverseAccumulatorY = 0;
            touchpadLockedDirection = 0;
          }
        }, 80);

        const TOUCHPAD_THRESHOLD = 12;

        // If the gate is locked for an active gesture, absorb all momentum/burst events.
        // Only an intentional reverse swipe exceeding the deliberate threshold can trigger a step.
        if (touchpadGateLocked) {
          if (touchpadLockedDirection !== 0 && currentDir !== touchpadLockedDirection) {
            touchpadReverseAccumulatorY += e.deltaY;
            // Only trigger reversal if the opposite movement deliberately crosses the threshold.
            // This prevents tiny liftoff recoil (e.g. -1px) from falsely resetting or triggering.
            if (Math.abs(touchpadReverseAccumulatorY) >= TOUCHPAD_THRESHOLD) {
              const reverseDir = touchpadReverseAccumulatorY > 0 ? 1 : -1;
              touchpadAccumulatorY = 0;
              touchpadReverseAccumulatorY = 0;
              touchpadLockedDirection = reverseDir;
              touchpadGateLocked = true;

              const nextTarget = desktopTargetIndex + reverseDir;
              if (nextTarget >= 0 && nextTarget < DESKTOP_TARGETS.length) {
                animateDesktopTo(nextTarget);
              }
            }
          } else {
            // Movement continues in the primary direction; clear any reverse accumulation
            touchpadReverseAccumulatorY = 0;
          }

          // In all cases, while gate is locked, absorb momentum and inertia bursts
          return;
        }

        // If animation is actively gliding, absorb events until animation settles
        if (isDesktopAnimating) {
          return;
        }

        touchpadAccumulatorY += e.deltaY;

        // Deliberate threshold for touchpad: sensitive enough for slow gentle swipes,
        // yet resilient against micro-jitter (1-2px)
        if (Math.abs(touchpadAccumulatorY) >= TOUCHPAD_THRESHOLD) {
          const direction = touchpadAccumulatorY > 0 ? 1 : -1;
          touchpadAccumulatorY = 0;
          touchpadReverseAccumulatorY = 0;
          touchpadGateLocked = true;
          touchpadLockedDirection = direction;

          const nextTarget = desktopTargetIndex + direction;
          if (nextTarget >= 0 && nextTarget < DESKTOP_TARGETS.length) {
            animateDesktopTo(nextTarget);
          }
        }
      };

      const handleDesktopKeyDown = (e: KeyboardEvent) => {
        if (
          isTargetInInput(e.target) ||
          useExperienceStore.getState().formOpen ||
          useUIStore.getState().activeModal !== null ||
          isTargetInModal(e.target)
        ) {
          return;
        }

        if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) {
          e.preventDefault();
          if (!isDesktopAnimating && desktopRafId === null) {
            animateDesktopTo(desktopTargetIndex + 1);
          }
        } else if (e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) {
          e.preventDefault();
          if (!isDesktopAnimating && desktopRafId === null) {
            animateDesktopTo(desktopTargetIndex - 1);
          }
        } else if (e.key === 'Home') {
          e.preventDefault();
          animateDesktopTo(0);
        } else if (e.key === 'End') {
          e.preventDefault();
          animateDesktopTo(DESKTOP_TARGETS.length - 1);
        }
      };


      const handleDesktopPregameNavigate = (e: Event) => {
        const customEvent = e as CustomEvent;
        const detail = customEvent.detail;
        if (!detail) return;

        let newProgress = detail.targetProgress;
        if (newProgress === undefined && detail.anchorId) {
          const hash = detail.anchorId.toLowerCase();
          if (hash === '#scene-01' || hash === '#hero' || hash === '#enter') {
            newProgress = 0;
          } else if (hash === '#scene-02' || hash === '#prize' || hash === '#grand-prize') {
            newProgress = DESKTOP_TARGETS[1];
          } else if (hash === '#scene-03' || hash === '#what-is-pregame' || hash === '#the-world' || hash === '#manifesto') {
            newProgress = DESKTOP_TARGETS[3]; // Card 1
          } else if (hash === '#scene-04' || hash === '#how-it-works' || hash === '#mechanics') {
            newProgress = DESKTOP_TARGETS[10]; // Card 1
          } else if (hash === '#scene-05' || hash === '#dares' || hash === '#challenges') {
            newProgress = DESKTOP_TARGETS[13]; // Card 1
          } else if (hash === '#scene-06' || hash === '#apply' || hash === '#enter-pregame') {
            newProgress = DESKTOP_TARGETS[16]; // Portal settled
          }
        }

        if (newProgress !== undefined) {
          let closestIndex = 0;
          let minDiff = Infinity;
          for (let i = 0; i < DESKTOP_TARGETS.length; i++) {
            const diff = Math.abs(DESKTOP_TARGETS[i] - newProgress);
            if (diff < minDiff) {
              minDiff = diff;
              closestIndex = i;
            }
          }
          animateDesktopTo(closestIndex);
        }
      };

      const handleDesktopScroll = () => {
        if (
          touchpadStreamActive ||
          touchpadGateLocked ||
          performance.now() < programmaticScrollUntil ||
          isDesktopAnimating ||
          desktopRafId !== null
        ) {
          return;
        }

        // If user manually dragged the browser scrollbar thumb
        if (scrollableDistance > 0) {
          const currentScroll = window.scrollY;
          const rectTop = offsetTop - currentScroll;
          const rawProgress = Math.min(1, Math.max(0, -rectTop / scrollableDistance));

          let closestIndex = 0;
          let minDiff = Infinity;
          for (let i = 0; i < DESKTOP_TARGETS.length; i++) {
            const diff = Math.abs(DESKTOP_TARGETS[i] - rawProgress);
            if (diff < minDiff) {
              minDiff = diff;
              closestIndex = i;
            }
          }

          desktopCurrentProgress = rawProgress;
          desktopTargetIndex = closestIndex;
          update();

          // Smoothly glide to the nearest target once dragging ceases
          if (scrollSnapTimer) clearTimeout(scrollSnapTimer);
          scrollSnapTimer = setTimeout(() => {
            animateDesktopTo(closestIndex);
          }, 150);
        }
      };

      // Initialize desktop progress if starting with an existing scroll position or hash
      updateLayout();
      const currentScroll = window.scrollY;
      if (currentScroll > 0 && scrollableDistance > 0) {
        const rawProgress = Math.min(1, Math.max(0, currentScroll / scrollableDistance));
        let closestIndex = 0;
        let minDiff = Infinity;
        for (let i = 0; i < DESKTOP_TARGETS.length; i++) {
          const diff = Math.abs(DESKTOP_TARGETS[i] - rawProgress);
          if (diff < minDiff) {
            minDiff = diff;
            closestIndex = i;
          }
        }
        desktopTargetIndex = closestIndex;
        desktopCurrentProgress = DESKTOP_TARGETS[closestIndex];
      } else {
        desktopTargetIndex = 0;
        desktopCurrentProgress = 0;
      }
      update();

      window.addEventListener('wheel', handleDesktopWheel, { passive: false });
      window.addEventListener('keydown', handleDesktopKeyDown);
      window.addEventListener('scroll', handleDesktopScroll, { passive: true });
      window.addEventListener('resize', handleResize);
      window.addEventListener('pregame-navigate', handleDesktopPregameNavigate);

      return () => {
        if (desktopRafId !== null) cancelAnimationFrame(desktopRafId);
        if (desktopGestureTimer) clearTimeout(desktopGestureTimer);
        if (touchpadSilenceTimer) clearTimeout(touchpadSilenceTimer);
        if (scrollSnapTimer) clearTimeout(scrollSnapTimer);
        window.removeEventListener('wheel', handleDesktopWheel);
        window.removeEventListener('keydown', handleDesktopKeyDown);
        window.removeEventListener('scroll', handleDesktopScroll);
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('pregame-navigate', handleDesktopPregameNavigate);
      };
    }
  }, [ref, lenis, setStoryMetrics, isMobile]);
}

