import { useEffect, useRef, useCallback, Fragment } from 'react';
import { createPortal } from 'react-dom';
import { useExperienceStore } from '../../store/useExperienceStore';
import { useUIStore } from '../../store/useUIStore';
import { soundManager } from '../../lib/soundManager';
import { useDaresData } from './useDaresData';
import { DareCard } from './DareCard';
import './daresOverlay.css';

export interface DaresListOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

export function DaresListOverlay({ isOpen, onClose }: DaresListOverlayProps) {
  const lenis = useExperienceStore((state) => state.lenis);
  const setFormOpen = useExperienceStore((state) => state.setFormOpen);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const { dares, totalCount, isLoading, error, refetch } = useDaresData(isOpen);


  // Lock body scroll, pause Lenis, and freeze background 3D canvas frameloop while open
  useEffect(() => {
    if (isOpen) {
      lenis?.stop();
      setFormOpen(true);
      document.body.style.overflow = 'hidden';
      // Reset scroll to top on open
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
    } else {
      lenis?.start();
      setFormOpen(false);
      const isMobile = typeof window !== 'undefined' && window.innerWidth <= 768;
      document.body.style.overflow = isMobile ? 'hidden' : '';
    }

    return () => {
      lenis?.start();
      setFormOpen(false);
      const isMobile = typeof window !== 'undefined' && window.innerWidth <= 768;
      document.body.style.overflow = isMobile ? 'hidden' : '';
    };
  }, [isOpen, lenis, setFormOpen]);

  // Handle ESC key to dismiss
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        soundManager.playButtonClick();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Close handlers
  const handleClose = useCallback(() => {
    soundManager.playButtonClick();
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
    onClose();
  }, [onClose]);

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (e.target === e.currentTarget) {
        handleClose();
      }
    },
    [handleClose]
  );

  // Transition to the existing application flow
  const handleApplyClick = useCallback(() => {
    soundManager.playButtonClick();
    onClose();

    // Small timeout to allow overlay exit transition before opening existing application flow
    setTimeout(() => {
      useUIStore.getState().setActiveModal('apply');
      try {
        window.history.replaceState(null, '', '#apply');
      } catch {
        // Safe fallback in restricted environments
      }
    }, 60);
  }, [onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className={`dares-overlay-backdrop ${isOpen ? 'dares-overlay-backdrop--open' : ''}`}
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="dares-overlay-title"
      aria-hidden={!isOpen}
    >
      <div className="dares-editorial-window" onClick={(e) => e.stopPropagation()}>
        {/* ========================================================
            FIXED TOP BAR
            Left: PREGAME • DARES
            Right: × CLOSE
            ======================================================== */}
        <header className="dares-top-bar">
          <div className="dares-brand">
            <span>PREGAME</span>
            <span className="dares-brand-dot" aria-hidden="true" />
            <span className="dares-brand-tag">DARES</span>
          </div>

          <button
            type="button"
            className="dares-close-btn"
            onClick={handleClose}
            aria-label="Close Dares List"
            data-cursor-hover
          >
            <span>× CLOSE</span>
          </button>
        </header>

        {/* ========================================================
            SCROLLABLE EDITORIAL CONTENT AREA
            One single continuous vertically scrollable column.
            ======================================================== */}
        <div ref={scrollContainerRef} className="dares-editorial-scroll">
          <div className="dares-editorial-content">
            {/* --------------------------------------------------
                01. HEADER & BRIEFING
                -------------------------------------------------- */}
            <section className="dares-header-section">
              <div className="dares-badge-label">
                <span className="dares-badge-dot" aria-hidden="true" />
                <span>ROUND 01 ⚡ AUDITIONS</span>
              </div>

              <h1 id="dares-overlay-title" className="dares-section-title">
                <span>THE 100+ DARES</span>
                <span className="dares-lightning" aria-hidden="true">⚡</span>
              </h1>

              <div className="dares-statement-highlight">
                ₹10 LAKHS STARTS HERE.
              </div>

              <p className="dares-body-text">
                You get 100+ dares. Pick <strong>ANY 10</strong>.
              </p>

              <p className="dares-body-text">
                Do them. Film them. Go absolutely feral.
              </p>

              <p className="dares-body-text">
                Perform your chosen dares in public spaces. Assemble all 10 video clips inside a single Google Drive folder and submit the link with your application.
              </p>

              <p className="dares-body-text dares-body-text--emphasis">
                Safety first: do not damage property, break laws, or put anyone at risk. Show us your personality, creativity, and chaos.
              </p>
            </section>

            <hr className="dares-divider" />

            {/* --------------------------------------------------
                02. SCANNABILITY INDICATOR
                -------------------------------------------------- */}
            <div className="dares-meta-bar" aria-hidden="true">
              <span className="dares-meta-count">
                {isLoading && dares.length === 0
                  ? 'SYNCING PREGAME CHALLENGES...'
                  : `COMPLETE CHALLENGE LIST // ${totalCount} DARES`}
              </span>
              <span className="dares-meta-tip">
                PICK ANY 10
              </span>
            </div>

            {/* --------------------------------------------------
                03. THE CONTINUOUS VERTICAL LIST
                No category filters, tabs, grids, or separate sections.
                -------------------------------------------------- */}
            <div className="dares-list" role="list">
              {isLoading && dares.length === 0 ? (
                <>
                  <div className="dare-row dare-row--skeleton" aria-hidden="true">
                    <div className="dare-skeleton-lead" />
                    <div className="dare-skeleton-text" />
                  </div>
                  <div className="dare-row dare-row--skeleton" aria-hidden="true">
                    <div className="dare-skeleton-lead" />
                    <div className="dare-skeleton-text" />
                  </div>
                  <div className="dare-row dare-row--skeleton" aria-hidden="true">
                    <div className="dare-skeleton-lead" />
                    <div className="dare-skeleton-text" />
                  </div>
                </>
              ) : error && dares.length === 0 ? (
                <div className="dares-status-banner" role="alert">
                  <div className="dares-status-message">
                    <span className="dares-status-icon" aria-hidden="true">⚠</span>
                    <span>Unable to load live dares. {error}</span>
                  </div>
                  <button
                    type="button"
                    className="dares-retry-button"
                    onClick={() => {
                      soundManager.playButtonClick();
                      refetch();
                    }}
                    data-cursor-hover
                  >
                    RETRY ⚡
                  </button>
                </div>
              ) : dares.length === 0 ? (
                <div className="dares-status-banner">
                  <span>No dares currently available. Please check back shortly.</span>
                </div>
              ) : (
                dares.map((dare, index) => {
                  const isFirstFinalBoss = dare.isFinalBoss && (index === 0 || !dares[index - 1].isFinalBoss);

                  return (
                    <Fragment key={dare.id}>
                      {isFirstFinalBoss && (
                        <div className="dares-final-boss-partition">
                          <hr className="dares-divider" />
                          <h2 className="dares-section-title">
                            <span>FINAL BOSS</span>
                            <span className="dares-lightning" aria-hidden="true">⚡</span>
                          </h2>
                        </div>
                      )}
                      <DareCard dare={dare} />
                    </Fragment>
                  );
                })
              )}
            </div>

            <hr className="dares-divider" />

            {/* --------------------------------------------------
                04. FINAL CTA & MANIFESTO
                -------------------------------------------------- */}
            <section className="dares-cta-section">
              <h2 className="dares-section-title" style={{ justifyContent: 'center' }}>
                PICKED YOUR 10 DARES?
              </h2>

              <p className="dares-body-text">
                Film them. Pack them into a Drive folder. Take your shot at the Villa.
              </p>

              <button
                type="button"
                className="dares-cta-button"
                onClick={handleApplyClick}
                data-cursor-hover
              >
                <span>APPLY FOR PREGAME</span>
                <span aria-hidden="true">⚡</span>
              </button>

              <div className="dares-footer-manifesto">
                <span className="dares-footer-line">100 DARES.</span>
                <span className="dares-footer-line">ONE VILLA.</span>
                <span className="dares-footer-line">₹10 LAKHS.</span>
                <span className="dares-footer-line">ONE WINNER.</span>
              </div>

              <div className="dares-footer-welcome">
                WELCOME TO PREGAME.
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
