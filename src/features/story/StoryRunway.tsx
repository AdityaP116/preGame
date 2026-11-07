import { useRef, useEffect, useCallback, useState, lazy, Suspense } from 'react';
import { useStoryRunwayScroll } from '../../hooks/useStoryRunwayScroll';
import { Navigation } from '../../components/layout/Navigation';
import { NarrativeLayers } from './narrative/NarrativeLayers';
import { Scene04AuroraBackground } from './narrative/Scene04AuroraBackground';
import { useUIStore } from '../../store/useUIStore';
import { useExperienceStore } from '../../store/useExperienceStore';
import { STORY_SCENES } from './story.types';

// Lazy-load HeroScene so Three.js / R3F code splits into its own async chunk.
// The <Suspense fallback={null}> wrapper below is already in place.
// This keeps the main bundle free of ~600 KiB Three.js parse cost on first load.
const HeroScene = lazy(() =>
  import('../hero/HeroScene').then((m) => ({ default: m.HeroScene }))
);

const CinematicTrailerWindow = lazy(() => import('../trailer/CinematicTrailerWindow').then(m => ({ default: m.CinematicTrailerWindow })));
const AboutPregameOverlay = lazy(() => import('../about/AboutPregameOverlay').then(m => ({ default: m.AboutPregameOverlay })));
const ApplicationForm = lazy(() => import('../application/ApplicationForm').then(m => ({ default: m.ApplicationForm })));
const DaresListOverlay = lazy(() => import('../dares/DaresListOverlay').then(m => ({ default: m.DaresListOverlay })));

export function StoryRunway() {
  const runwayRef = useRef<HTMLElement>(null);
  const [heroCopyReady, setHeroCopyReady] = useState(
    () => typeof window !== 'undefined' && Boolean((window as any).__PREGAME_HERO_COPY_READY),
  );
  useStoryRunwayScroll(runwayRef);

  useEffect(() => {
    if (heroCopyReady) return;

    const handleHeroCopyReady = () => setHeroCopyReady(true);
    window.addEventListener('pregame:hero-copy-ready', handleHeroCopyReady, { once: true });
    return () => window.removeEventListener('pregame:hero-copy-ready', handleHeroCopyReady);
  }, [heroCopyReady]);

  const activeModal = useUIStore((state) => state.activeModal);
  const setActiveModal = useUIStore((state) => state.setActiveModal);

  // Restore scene scroll position on reload / hash navigation when not in a modal
  useEffect(() => {
    const scrollToSceneHash = (hash: string) => {
      if (!hash || useUIStore.getState().activeModal) return;

      const sceneProgressMap: Record<string, number> = {
        '#scene-01': 0,
        '#hero': 0,
        '#enter': 0,
        '#scene-02': 1 / 15 + 0.88 * (1 / 15),
        '#prize': 1 / 15 + 0.88 * (1 / 15),
        '#grand-prize': 1 / 15 + 0.88 * (1 / 15),
        '#scene-03': 2 / 15 + 0.31 * (4 / 15),
        '#manifesto': 2 / 15 + 0.31 * (4 / 15),
        '#what-is-pregame': 2 / 15 + 0.31 * (4 / 15),
        '#the-world': 2 / 15 + 0.31 * (4 / 15),
        '#scene-04': 6 / 15 + 0.85 * (3 / 15),
        '#how-it-works': 6 / 15 + 0.85 * (3 / 15),
        '#mechanics': 6 / 15 + 0.85 * (3 / 15),
        '#scene-05': 9 / 15 + 0.18 * (4 / 15),
        '#challenges': 9 / 15 + 0.18 * (4 / 15),
        '#dares': 9 / 15 + 0.18 * (4 / 15),
        '#scene-06': 13 / 15,
        '#enter-pregame': 13 / 15,
      };

      const targetProgress = sceneProgressMap[hash.toLowerCase()];
      if (targetProgress !== undefined) {
        const runway = runwayRef.current;
        if (runway) {
          const viewportHeight = window.innerHeight;
          const scrollableDistance = Math.max(
            runway.offsetHeight - viewportHeight,
            viewportHeight * 2
          );
          const targetScroll = scrollableDistance * targetProgress;
          
          window.dispatchEvent(
            new CustomEvent('pregame-navigate', {
              detail: { anchorId: hash, targetProgress },
            })
          );
          
          const lenis = useExperienceStore.getState().lenis;
          if (lenis) {
            lenis.scrollTo(targetScroll, { duration: 1.2, lock: false });
          } else {
            window.scrollTo({ top: targetScroll, behavior: 'instant' });
          }
        }
      }
    };

    // On mount restoration after layout computes
    const timer = setTimeout(() => {
      scrollToSceneHash(window.location.hash);
    }, 60);

    const handleHashChange = () => {
      scrollToSceneHash(window.location.hash);
    };

    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('popstate', handleHashChange);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('popstate', handleHashChange);
    };
  }, []);

  const handleCloseModal = useCallback(() => {
    const activeSceneIndex = useExperienceStore.getState().activeSceneIndex;
    if (activeSceneIndex === 4) {
      useExperienceStore.getState().setScene05MobileIndex(0);
      const isMobile = typeof window !== 'undefined' && window.innerWidth <= 768;
      if (isMobile) {
        window.dispatchEvent(
          new CustomEvent('pregame-navigate', {
            detail: { anchorId: '#scene-05', targetProgress: 9 / 15 + 0.18 * (4 / 15) },
          })
        );
      }
    }
    setActiveModal(null);
  }, [setActiveModal]);

  return (
    <section
      ref={runwayRef}
      className="story-runway"
      style={{
        position: 'relative',
        width: '100%',
        minHeight: '1500vh',
        overflow: 'visible',
      }}
    >
      <div
        className="story-runway__stage"
        style={{
          position: 'sticky',
          top: 0,
          width: '100%',
          height: '100vh',
          minHeight: '100vh',
          overflow: 'hidden',
          zIndex: 10,
        }}
      >
        <Scene04AuroraBackground />
        <Suspense fallback={null}>
          {heroCopyReady && <HeroScene />}
        </Suspense>
        <Navigation />
        <NarrativeLayers />
      </div>

      <Suspense fallback={null}>
        {(activeModal === 'apply' || activeModal === 'video-guide') && (
          <ApplicationForm
            isOpen={true}
            initialShowGuide={activeModal === 'video-guide'}
            onClose={handleCloseModal}
          />
        )}

        {activeModal === 'trailer' && (
          <CinematicTrailerWindow
            isOpen={true}
            onClose={handleCloseModal}
          />
        )}

        {activeModal === 'about' && (
          <AboutPregameOverlay
            isOpen={true}
            onClose={handleCloseModal}
          />
        )}

        {activeModal === 'dares' && (
          <DaresListOverlay
            isOpen={true}
            onClose={handleCloseModal}
          />
        )}
      </Suspense>

      <div
        className="story-runway__anchors"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: '100vh',
          pointerEvents: 'none',
        }}
      >
        {STORY_SCENES.map((scene) => (
          <div
            key={scene.id}
            id={scene.id}
            style={{
              position: 'absolute',
              top: `${scene.startProgress * 100}%`,
              width: '100%',
              height: 1,
            }}
          >
            {scene.aliases
              .filter((alias) => alias !== 'dares' && alias !== 'apply')
              .map((alias) => (
                <div
                  key={alias}
                  id={alias}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: 1,
                    height: 1,
                  }}
                />
              ))}
          </div>
        ))}
      </div>
    </section>
  );
}

